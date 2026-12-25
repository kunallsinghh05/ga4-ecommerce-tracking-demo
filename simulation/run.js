// run.js
// Shopper simulation against the live demo shop. See PLAN.md.
//
//   node simulation/run.js --trial   the 2 trial visits (utm_campaign=sim_trial), results in simulation/trial/
//   node simulation/run.js --main    the 28 planned visits (utm_campaign=sim_20261225)
//
// Every visit runs in a fresh browser context in a visible Chromium window, one at a time.
// GA4 is NOT blocked: these visits are meant to reach the real GA4 property.
// If a visit fails, the run stops. Nothing is retried, because a retry would change the totals.

const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

const SHOP = 'https://kunallsinghh05.github.io/ga4-ecommerce-tracking-demo/shop/';
const RUN_DATE = '2026-12-25';           // Melbourne date the main run must happen on
const MAIN_CAMPAIGN = 'sim_20261225';
const TRIAL_CAMPAIGN = 'sim_trial';
const FINAL_WAIT_MS = 8000;              // after the last action, before closing the context

// Prices in cents, written out here rather than read from the shop.
const PRICE = {
  'NN-001': 450, 'NN-002': 895, 'NN-003': 3400, 'NN-004': 1495, 'NN-005': 1695, 'NN-006': 995,
  'NN-007': 1950, 'NN-008': 2200, 'NN-009': 1295, 'NN-010': 650, 'NN-011': 2795, 'NN-012': 5900
};
const CATEGORY = {
  'NN-001': 'pens', 'NN-002': 'pens', 'NN-003': 'pens', 'NN-004': 'pens',
  'NN-005': 'notebooks', 'NN-006': 'notebooks', 'NN-007': 'notebooks', 'NN-008': 'notebooks',
  'NN-009': 'desk_items', 'NN-010': 'desk_items', 'NN-011': 'desk_items', 'NN-012': 'desk_items'
};
const SHIPPING = { standard: 695, express: 1295 };

// ---------- The visits (must match PLAN.md) ----------
// stop: 'view' | 'cart' | 'checkout' | 'shipping' | 'purchase'

const g1 = (n) => ({ group: 1, id: 'G1-' + n, view: 'NN-011', stop: 'view' });
const g2 = (n, product, stop, shipping) => ({ group: 2, id: 'G2-' + n, items: [[product, 1]], stop, shipping });
const buy = (group, n, items, shipping, payment) => ({ group, id: `G${group}-${n}`, items, stop: 'purchase', shipping, payment });

const MAIN_VISITS = [
  g1(1), g1(2), g1(3), g1(4), g1(5), g1(6), g1(7),
  g2(1, 'NN-001', 'cart'), g2(2, 'NN-005', 'cart'), g2(3, 'NN-009', 'cart'),
  g2(4, 'NN-002', 'checkout'), g2(5, 'NN-007', 'checkout'),
  g2(6, 'NN-010', 'shipping', 'standard'), g2(7, 'NN-012', 'shipping', 'express'),
  buy(3, 1, [['NN-003', 1]], 'standard', 'demo_wallet'),
  buy(3, 2, [['NN-006', 1]], 'standard', 'demo_invoice'),
  buy(3, 3, [['NN-008', 1]], 'standard', 'demo_wallet'),
  buy(3, 4, [['NN-004', 1]], 'standard', 'demo_invoice'),
  buy(3, 5, [['NN-010', 1]], 'standard', 'demo_wallet'),
  buy(3, 6, [['NN-012', 1]], 'express', 'demo_invoice'),
  buy(3, 7, [['NN-005', 1]], 'express', 'demo_wallet'),
  buy(4, 1, [['NN-001', 3], ['NN-006', 1]], 'standard', 'demo_invoice'),
  buy(4, 2, [['NN-002', 2], ['NN-009', 1]], 'express', 'demo_wallet'),
  buy(4, 3, [['NN-004', 1], ['NN-007', 2], ['NN-010', 4]], 'standard', 'demo_wallet'),
  buy(4, 4, [['NN-003', 1], ['NN-008', 1]], 'express', 'demo_invoice'),
  buy(4, 5, [['NN-005', 2]], 'standard', 'demo_invoice'),
  buy(4, 6, [['NN-012', 1], ['NN-010', 2]], 'express', 'demo_wallet'),
  buy(4, 7, [['NN-006', 3], ['NN-001', 2], ['NN-002', 1]], 'standard', 'demo_wallet')
];

const TRIAL_VISITS = [
  { group: 'trial', id: 'T-1', view: 'NN-011', stop: 'view' },
  { group: 'trial', id: 'T-2', items: [['NN-004', 2], ['NN-009', 1]], stop: 'purchase', shipping: 'express', payment: 'demo_invoice' }
];

// ---------- Checks on the plan itself, before anything runs ----------

function checkPlan(visits) {
  const count = (fn) => visits.filter(fn).length;
  const reaches = (stops) => count((v) => stops.includes(v.stop));
  const totals = {
    nn011Views: count((v) => v.view === 'NN-011'),
    nn011Bought: count((v) => (v.items || []).some(([id]) => id === 'NN-011')),
    viewCart: reaches(['cart', 'checkout', 'shipping', 'purchase']),
    beginCheckout: reaches(['checkout', 'shipping', 'purchase']),
    addShipping: reaches(['shipping', 'purchase']),
    addPayment: reaches(['purchase']),
    purchase: reaches(['purchase']),
    standard: count((v) => ['shipping', 'purchase'].includes(v.stop) && v.shipping === 'standard'),
    express: count((v) => ['shipping', 'purchase'].includes(v.stop) && v.shipping === 'express')
  };
  const expected = { nn011Views: 7, nn011Bought: 0, viewCart: 21, beginCheckout: 18, addShipping: 16,
    addPayment: 14, purchase: 14, standard: 10, express: 6 };
  for (const key of Object.keys(expected)) {
    if (totals[key] !== expected[key]) throw new Error(`Plan check failed: ${key} is ${totals[key]}, expected ${expected[key]}`);
  }
  if (visits.some((v) => v.group !== 1 && v.view === 'NN-011')) throw new Error('Plan check failed: NN-011 outside group 1');
}

// ---------- Helpers ----------

const melbourne = (date = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Australia/Melbourne', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(date);

const cents = (c) => '$' + (c / 100).toFixed(2);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// A human-ish pause between actions.
const pause = (min = 1500, max = 3500) => sleep(min + Math.random() * (max - min));

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function appendCsv(file, header, row) {
  if (!fs.existsSync(file)) fs.writeFileSync(file, header.join(',') + '\n');
  fs.appendFileSync(file, row.map(csvCell).join(',') + '\n');
}

// ---------- Shopper actions ----------

async function openProductFromHome(page, productId, useCategoryTab) {
  if (useCategoryTab) {
    await page.getByTestId('list-tab-' + CATEGORY[productId]).click();
    await page.waitForURL('**/index.html?list=' + CATEGORY[productId]);
    await pause();
  }
  await page.getByTestId('product-link-' + productId).click();
  await page.waitForURL('**/product.html?id=' + productId + '*');
  await page.getByTestId('product-detail').waitFor({ state: 'visible' });
}

async function addProduct(page, productId, quantity) {
  await pause(2000, 4500);   // reading the product page
  for (let i = 1; i < quantity; i++) {
    await page.getByTestId('qty-increase').click();
    await pause(500, 1200);
  }
  await page.getByTestId('add-to-cart').click();
  const message = await page.getByTestId('add-message');
  await message.waitFor({ state: 'visible' });
  const text = await message.textContent();
  if (!text.includes('Added ' + quantity)) throw new Error(`Add message for ${productId} was "${text}", expected "Added ${quantity}"`);
}

async function readOrderRow(page, expectedNumber) {
  await page.getByTestId('nav-orders').click();
  await page.waitForURL('**/orders.html');
  const rows = page.locator('tr[data-testid^="order-row-NN-"]');
  await rows.first().waitFor({ state: 'visible' });
  const n = await rows.count();
  if (n !== 1) throw new Error(`Order list has ${n} rows, expected 1 (fresh context)`);
  const cells = (await rows.first().locator('td').allTextContents()).map((s) => s.trim());
  const [orderNumber, time, items, productTotal, shippingOption, shippingCharge, paymentType, grandTotal] = cells;
  if (orderNumber !== expectedNumber) throw new Error(`Order list shows ${orderNumber}, thank-you page showed ${expectedNumber}`);
  return { orderNumber, time, items, productTotal, shippingOption, shippingCharge, paymentType, grandTotal };
}

// One whole visit. Returns { outcome, order }.
async function runVisit(page, visit, campaign) {
  await page.goto(`${SHOP}index.html?utm_source=simulation&utm_medium=test&utm_campaign=${campaign}`);
  await page.getByTestId('product-grid').waitFor({ state: 'visible' });
  await pause(2500, 5000);   // looking at the home page

  if (visit.stop === 'view') {
    await openProductFromHome(page, visit.view, false);
    await pause(3000, 6000);
    return { outcome: `viewed ${visit.view}, left` };
  }

  // Add each product, reaching it from the home page (first directly, later through a category tab).
  for (let i = 0; i < visit.items.length; i++) {
    const [productId, quantity] = visit.items[i];
    if (i > 0) {
      await page.getByTestId('nav-shop').click();
      await page.waitForURL('**/index.html');
      await pause();
    }
    await openProductFromHome(page, productId, i > 0);
    await addProduct(page, productId, quantity);
    await pause();
  }
  const itemText = visit.items.map(([id, q]) => `${id}x${q}`).join(' ');

  await page.getByTestId('nav-cart').click();
  await page.waitForURL('**/cart.html');
  await page.getByTestId('cart-items').waitFor({ state: 'visible' });
  const expectedProductCents = visit.items.reduce((sum, [id, q]) => sum + PRICE[id] * q, 0);
  const cartTotal = (await page.getByTestId('cart-product-total').textContent()).trim();
  if (cartTotal !== cents(expectedProductCents)) throw new Error(`Cart total ${cartTotal}, expected ${cents(expectedProductCents)}`);
  await pause(2500, 5000);
  if (visit.stop === 'cart') return { outcome: `added ${itemText}, left at cart` };

  await page.getByTestId('checkout-button').click();
  await page.waitForURL('**/checkout.html');
  await page.getByTestId('shipping-continue').waitFor({ state: 'visible' });
  await pause(2500, 5000);
  if (visit.stop === 'checkout') return { outcome: `added ${itemText}, left after checkout opened` };

  await page.getByTestId('shipping-' + visit.shipping).check();
  await pause(1000, 2500);
  await page.getByTestId('shipping-continue').click();
  await page.getByTestId('place-order').waitFor({ state: 'visible' });
  await pause(2500, 5000);
  if (visit.stop === 'shipping') return { outcome: `added ${itemText}, left after shipping (${visit.shipping})` };

  await page.getByTestId('payment-' + visit.payment).check();
  await pause(1000, 2500);
  await page.getByTestId('place-order').click();
  await page.waitForURL('**/thank-you.html?order=*');
  await page.getByTestId('order-number').waitFor({ state: 'visible' });

  const orderNumber = (await page.getByTestId('order-number').textContent()).trim();
  const productTotal = (await page.getByTestId('order-product-total').textContent()).trim();
  const shipping = (await page.getByTestId('order-shipping').textContent()).trim();
  if (productTotal !== cents(expectedProductCents)) throw new Error(`Order product total ${productTotal}, expected ${cents(expectedProductCents)}`);
  if (shipping !== cents(SHIPPING[visit.shipping])) throw new Error(`Order shipping ${shipping}, expected ${cents(SHIPPING[visit.shipping])}`);
  await pause(3000, 5000);   // reading the thank-you page (purchase is sent here)

  const order = await readOrderRow(page, orderNumber);
  await pause(1500, 3000);
  return { outcome: `ordered ${itemText}, ${visit.shipping}, ${visit.payment}`, order };
}

// ---------- Main ----------

async function main() {
  const mode = process.argv[2];
  if (mode !== '--trial' && mode !== '--main') {
    console.error('Usage: node simulation/run.js --trial | --main');
    process.exit(2);
  }
  const trial = mode === '--trial';
  const campaign = trial ? TRIAL_CAMPAIGN : MAIN_CAMPAIGN;
  const visits = trial ? TRIAL_VISITS : MAIN_VISITS;
  const outDir = trial ? path.join(__dirname, 'trial') : __dirname;
  const visitsFile = path.join(outDir, 'visits.csv');
  const ordersFile = path.join(outDir, 'orders.csv');

  checkPlan(MAIN_VISITS);
  fs.mkdirSync(outDir, { recursive: true });
  if (!trial) {
    if (!melbourne().startsWith(RUN_DATE)) throw new Error(`It is ${melbourne()} in Melbourne, not ${RUN_DATE}. Not running.`);
    if (fs.existsSync(visitsFile)) throw new Error(`${visitsFile} already exists. The main run has started before; not rerunning.`);
  }

  const visitHeader = ['campaign', 'group', 'visit', 'outcome', 'order_number', 'start_melbourne', 'end_melbourne', 'status'];
  const orderHeader = ['visit', 'order_number', 'time', 'items', 'product_total', 'shipping_option', 'shipping_charge', 'payment_type', 'grand_total'];

  const browser = await chromium.launch({ headless: false });
  try {
    for (const visit of visits) {
      const start = melbourne();
      console.log(`${start}  ${visit.id} starting`);
      const context = await browser.newContext({ locale: 'en-AU', timezoneId: 'Australia/Melbourne', viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      let result;
      try {
        result = await runVisit(page, visit, campaign);
        await sleep(FINAL_WAIT_MS);   // let GA4 send its events
      } catch (error) {
        const shot = path.join(outDir, `failed-${visit.id}.png`);
        await page.screenshot({ path: shot }).catch(() => {});
        await context.close();
        appendCsv(visitsFile, visitHeader, [campaign, visit.group, visit.id, 'FAILED: ' + error.message, '', start, melbourne(), 'failed']);
        console.error(`${visit.id} FAILED: ${error.message}\nScreenshot: ${shot}\nStopping. No visit is rerun.`);
        process.exitCode = 1;
        return;
      }
      if (result.order) {
        const o = result.order;
        appendCsv(ordersFile, orderHeader, [visit.id, o.orderNumber, o.time, o.items, o.productTotal, o.shippingOption, o.shippingCharge, o.paymentType, o.grandTotal]);
      }
      await context.close();
      const end = melbourne();
      appendCsv(visitsFile, visitHeader, [campaign, visit.group, visit.id, result.outcome, result.order ? result.order.orderNumber : '', start, end, 'ok']);
      console.log(`${end}  ${visit.id} ok: ${result.outcome}`);
      await pause(2000, 4000);   // gap before the next visitor
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
