// ga4-requests.spec.js
// Tests for the GA4 requests that the real GTM container (GTM-W57FRSBS) sends.
// See tests/fake-ga4.js for how test data is kept away from the real GA4.
//
// Only for the deliberate-break runs: setting GA4_BREAK changes what happens inside the test run.
// It never touches the shop's files or the live GTM container.
//   GA4_BREAK=no_purchase  the test browser's copy of gtm.js no longer forwards purchase
//   GA4_BREAK=no_dl        the page address (dl) is removed from the GA4 requests
//   GA4_BREAK=value        GA4 requests carry a value 1.00 higher than they should
//   GA4_BREAK=double       every add_to_cart request is sent twice

const base = require('@playwright/test');
const {
  makeCertificate, startFakeServer, closedPort, browserArgs, readNetLog, findLeaks,
  eventsFromRequest, PLAN_EVENTS, GTM_HOST
} = require('./fake-ga4');

const expect = base.expect;
const MEASUREMENT_ID = 'G-MWX6C6VXP6';
const BREAK = process.env.GA4_BREAK || '';

// Copies every dataLayer push, with the page address it happened on, into sessionStorage.
function recordDataLayer() {
  const KEY = '__ga4test_datalayer';
  const dataLayer = window.dataLayer = window.dataLayer || [];
  const originalPush = dataLayer.push.bind(dataLayer);
  dataLayer.push = function (...entries) {
    try {
      const log = JSON.parse(sessionStorage.getItem(KEY) || '[]');
      entries.forEach((entry) => log.push({ href: location.href, data: JSON.parse(JSON.stringify(entry)) }));
      sessionStorage.setItem(KEY, JSON.stringify(log));
    } catch (error) { /* ignore */ }
    return originalPush(...entries);
  };
}

// The deliberate breaks that are made by changing what the fake server records.
function breakTransform(record) {
  if (!record.url.includes('/g/collect')) return [record];
  const edit = (text) => {
    if (BREAK === 'no_dl') return text.replace(/(^|&)dl=[^&]*/g, '');
    if (BREAK === 'value') return text.replace(/(^|&)epn\.value=([^&]*)/g, (m, s, v) => `${s}epn.value=${Number(v) + 1}`);
    return text;
  };
  const changed = {
    ...record,
    url: record.url.replace(/\?(.*)$/, (m, query) => '?' + edit(query)),
    body: record.body.split(/\r?\n/).map(edit).join('\r\n')
  };
  if (BREAK === 'double' && /(^|[&?\n])en=add_to_cart(&|$|\r?\n)/m.test(record.url + '\n' + record.body)) return [changed, changed];
  return [changed];
}

// Each test gets its own fake server and its own browser with its own Chrome network log.
// When the test ends, the network log is checked for leaks, so every test proves nothing got out.
const test = base.test.extend({
  certificate: [async ({}, use) => { await use(makeCertificate()); }, { scope: 'worker' }],

  ga4: async ({ playwright, certificate, baseURL }, use, testInfo) => {
    const fake = await startFakeServer(certificate, breakTransform);
    const netLogFile = testInfo.outputPath('netlog.json');
    const browser = await playwright.chromium.launch({ headless: true, args: browserArgs(fake.port, netLogFile) });
    const context = await browser.newContext({ baseURL });
    await context.addInitScript(recordDataLayer);
    if (BREAK === 'no_purchase') {
      await context.route(`https://${GTM_HOST}/gtm.js*`, async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace('|add_payment_info|purchase)$', '|add_payment_info)$');
        await route.fulfill({ response, body });
      });
    }
    const page = await context.newPage();

    await use({ page, fake });

    await browser.close();   // also finishes writing the network log
    const leaks = findLeaks(readNetLog(netLogFile));
    await fake.close();
    expect(leaks, 'requests that may have reached a real server instead of the fake one').toEqual([]);
  }
});

test.describe.configure({ timeout: 120000 });

// ---------- Helpers for these tests ----------

async function dataLayerLog(page) {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('__ga4test_datalayer') || '[]'));
}

// The plan's events in the dataLayer, with the page each one happened on.
async function planPushes(page) {
  return (await dataLayerLog(page)).filter((e) => e.data && PLAN_EVENTS.includes(e.data.event));
}

// Every GA4 event the fake server received, in order.
function ga4Events(fake) {
  return fake.requests.filter((r) => r.url.includes('/g/collect')).flatMap(eventsFromRequest);
}
function ga4PlanEvents(fake) {
  return ga4Events(fake).filter((e) => PLAN_EVENTS.includes(e.name));
}

// GA4 holds events from clicks for about 5 seconds, then sends them (or sends them straight
// away if the page closes). Leave the page so everything is sent, wait (up to 20 seconds) until
// the number of GA4 events has reached the number of dataLayer pushes, then wait another
// 6 seconds in case anything extra (such as a duplicate) is still on its way.
// This only waits. It never fails by itself: each test's own checks decide.
async function settle(page, fake, pushes) {
  await page.goto('about:blank');
  const deadline = Date.now() + 20000;
  while (ga4PlanEvents(fake).length < pushes.length && Date.now() < deadline) await page.waitForTimeout(250);
  await page.waitForTimeout(6000);
}

// "http://127.0.0.1:4173/x?y" -> "127.0.0.1/x?y". GA4 leaves the port out of dl, and the live
// site has no port, so addresses are compared without it.
function withoutPort(address) {
  const u = new URL(address);
  return u.hostname + u.pathname + u.search;
}

function cents(value) {
  return Math.round(Number(value) * 100);
}

// A shopping trip that causes all 10 events, moving on quickly like the tests do, so several
// events are sent as a page closes.
async function fullJourney(page) {
  await page.goto('index.html?list=pens');                       // view_item_list
  await page.getByTestId('product-link-NN-003').click();         // select_item (sent as the page closes)
  await page.waitForURL('**/product.html?id=NN-003*');           // view_item
  await page.getByTestId('qty-input').fill('3');
  await page.getByTestId('add-to-cart').click();                 // add_to_cart (3)
  await page.goto('product.html?id=NN-010');                     // view_item
  await page.getByTestId('add-to-cart').click();                 // add_to_cart (1)
  await page.getByTestId('nav-cart').click();
  await page.waitForURL('**/cart.html');                         // view_cart
  await page.getByTestId('cart-increase-NN-010').click();        // add_to_cart (1)
  await page.getByTestId('cart-decrease-NN-003').click();        // remove_from_cart
  await page.getByTestId('cart-decrease-NN-003').click();        // remove_from_cart
  await page.getByTestId('cart-delete-NN-003').click();          // remove_from_cart
  await page.getByTestId('checkout-button').click();
  await page.waitForURL('**/checkout.html');                     // begin_checkout
  await page.getByTestId('shipping-express').check();
  await page.getByTestId('shipping-continue').click();           // add_shipping_info
  await page.getByTestId('payment-demo_invoice').check();
  await page.getByTestId('place-order').click();                 // add_payment_info (sent as the page closes)
  await page.waitForURL('**/thank-you.html?order=*');            // purchase
  await expect(page.getByTestId('order-number')).toBeVisible();
}

// ---------- The safety check ----------

test('NET: with nowhere to send them, GA4 requests only fail and nothing reaches a real server', async ({ playwright, baseURL }, testInfo) => {
  const netLogFile = testInfo.outputPath('netlog-fail-only.json');
  const browser = await playwright.chromium.launch({ headless: true, args: browserArgs(await closedPort(), netLogFile) });
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await fullJourney(page);
  await page.waitForTimeout(6000);
  await page.goto('about:blank');
  await page.waitForTimeout(2000);
  await browser.close();

  const requests = readNetLog(netLogFile);
  const collects = requests.filter((r) => r.url.includes('/g/collect'));
  // GA4 really tried, including the requests sent as a page closes...
  expect(collects.length, 'GA4 requests attempted').toBeGreaterThan(0);
  // select_item is sent as the product page opens (the page closing), on its own, so its name is in the address.
  expect(collects.some((r) => /[?&]en=select_item(&|$)/.test(r.url)), 'the page-close select_item request was attempted').toBe(true);
  // ...and every one of them failed without any answer.
  for (const r of collects) {
    expect(r.gotResponse, 'answer for ' + r.url.slice(0, 120)).toBe(false);
    expect(r.netErrors.length, 'error for ' + r.url.slice(0, 120)).toBeGreaterThan(0);
  }
  // Nothing other than the shop and the GTM container got any answer at all.
  const answered = requests.filter((r) => {
    try { const u = new URL(r.url); return /^https?:$/.test(u.protocol) && !['127.0.0.1', 'localhost'].includes(u.hostname) && u.hostname !== GTM_HOST && r.gotResponse; } catch (e) { return false; }
  });
  expect(answered.map((r) => r.url)).toEqual([]);
  expect(findLeaks(requests)).toEqual([]);
});

// ---------- The 8 GA4 request tests ----------

const { addToCart, checkoutFromCart, readOrderList } = require('./helpers');

// Match each dataLayer push to the GA4 event of the same name, in order.
// Fails if the numbers differ, so nothing can be silently skipped.
function pairUp(pushes, events) {
  const pairs = [];
  for (const name of PLAN_EVENTS) {
    const p = pushes.filter((x) => x.data.event === name);
    const g = events.filter((e) => e.name === name);
    expect(g.length, `GA4 events named ${name} (dataLayer has ${p.length})`).toBe(p.length);
    p.forEach((push, i) => pairs.push({ name, push, ga: g[i] }));
  }
  return pairs;
}

test('P4: the purchase request includes the page address (dl), and it is the thank-you page', async ({ ga4 }) => {
  const { page, fake } = ga4;
  await addToCart(page, 'NN-001', 1);
  await checkoutFromCart(page, 'standard', 'demo_wallet');
  const thankYouUrl = page.url();
  const pushes = await planPushes(page);
  await settle(page, fake, pushes);

  const purchases = ga4PlanEvents(fake).filter((e) => e.name === 'purchase');
  expect(purchases).toHaveLength(1);
  expect(purchases[0].params.dl, 'dl on the purchase request').toBeTruthy();
  expect(new URL(purchases[0].params.dl).pathname).toMatch(/\/shop\/thank-you\.html$/);
  expect(withoutPort(purchases[0].params.dl)).toBe(withoutPort(thankYouUrl));
});

test('C3: every one of the other nine events includes the address of the page it happened on', async ({ ga4 }) => {
  const { page, fake } = ga4;
  await fullJourney(page);
  const pushes = await planPushes(page);
  await settle(page, fake, pushes);

  const pairs = pairUp(pushes, ga4PlanEvents(fake)).filter((p) => p.name !== 'purchase');
  expect(new Set(pairs.map((p) => p.name)).size, 'all nine non-purchase events checked').toBe(9);
  for (const { name, push, ga } of pairs) {
    expect(ga.params.dl, `dl on ${name}`).toBeTruthy();
    expect(withoutPort(ga.params.dl), `dl on ${name}`).toBe(withoutPort(push.href));
  }
});

test('GA4-COUNT: each of the 10 events reaches GA4 exactly once for each dataLayer push, with the same name', async ({ ga4 }) => {
  const { page, fake } = ga4;
  await fullJourney(page);
  const pushes = await planPushes(page);
  await settle(page, fake, pushes);

  const events = ga4PlanEvents(fake);
  for (const name of PLAN_EVENTS) {
    const pushed = pushes.filter((p) => p.data.event === name).length;
    expect(pushed, `${name} pushed at least once on this journey`).toBeGreaterThan(0);
    expect(events.filter((e) => e.name === name).length, `${name}: GA4 events vs dataLayer pushes`).toBe(pushed);
  }
  expect(events.length).toBe(pushes.length);
});

test('GA4-ID: every GA4 request goes to G-MWX6C6VXP6 and nowhere else', async ({ ga4 }) => {
  const { page, fake } = ga4;
  await fullJourney(page);
  const pushes = await planPushes(page);
  await settle(page, fake, pushes);

  const collects = fake.requests.filter((r) => r.url.includes('/collect'));
  expect(collects.length).toBeGreaterThan(0);
  const ids = new Set(ga4Events(fake).map((e) => e.params.tid));
  expect([...ids]).toEqual([MEASUREMENT_ID]);
  for (const r of collects) expect(new URL(r.url, 'https://x').searchParams.get('tid'), r.url.slice(0, 80)).toBe(MEASUREMENT_ID);
});

test('P2 (GA4): the purchase request\'s order number, value, currency, shipping and products match the order list', async ({ ga4 }) => {
  const { page, fake } = ga4;
  await addToCart(page, 'NN-003', 2);   // 2 x $34.00
  await addToCart(page, 'NN-010', 1);   // 1 x $6.50
  await checkoutFromCart(page, 'express', 'demo_invoice');
  const pushes = await planPushes(page);
  await settle(page, fake, pushes);

  // The shop's own order list, read from the page like a shopper.
  await page.goto('index.html');
  const [order] = await readOrderList(page);
  const itemsText = (await page.locator('tr[data-testid^="order-row-NN-"] td').nth(2).textContent()).trim();
  const orderItems = [...itemsText.matchAll(/(.+?) × (\d+)(?:, |$)/g)].map((m) => [m[1], Number(m[2])]);

  const purchases = ga4PlanEvents(fake).filter((e) => e.name === 'purchase');
  expect(purchases).toHaveLength(1);
  const p = purchases[0];
  expect(p.params['ep.transaction_id']).toBe(order.orderNumber);
  expect(cents(p.params['epn.value'])).toBe(order.productTotalCents);
  expect(cents(p.params['epn.shipping'])).toBe(order.shippingCents);
  expect(p.params.cu).toBe('AUD');
  expect(p.products.map((x) => [x.nm, Number(x.qt)])).toEqual(orderItems);
  // Worked out by hand: products and prices, 74.50 total, 12.95 shipping.
  expect(p.products.map((x) => [x.id, Number(x.pr), Number(x.qt)])).toEqual([['NN-003', 34, 2], ['NN-010', 6.5, 1]]);
  expect(cents(p.params['epn.value'])).toBe(7450);
  expect(cents(p.params['epn.shipping'])).toBe(1295);
});

test('GA4-MATCH: currency, value and products of the other nine events match the dataLayer push', async ({ ga4 }) => {
  const { page, fake } = ga4;
  await fullJourney(page);
  const pushes = await planPushes(page);
  await settle(page, fake, pushes);

  const pairs = pairUp(pushes, ga4PlanEvents(fake)).filter((p) => p.name !== 'purchase');
  expect(new Set(pairs.map((p) => p.name)).size).toBe(9);
  for (const { name, push, ga } of pairs) {
    const e = push.data.ecommerce;
    expect(ga.params.cu, `${name} currency`).toBe(e.currency);   // undefined on both for select_item
    if (e.value === undefined) expect(ga.params['epn.value'], `${name} has no value`).toBeUndefined();
    else expect(cents(ga.params['epn.value']), `${name} value`).toBe(cents(e.value));
    expect(ga.products.map((x) => ({ id: x.id, nm: x.nm, ca: x.ca, pr: Number(x.pr), qt: Number(x.qt) })), `${name} products`)
      .toEqual(e.items.map((i) => ({ id: i.item_id, nm: i.item_name, ca: i.item_category, pr: i.price, qt: i.quantity })));
  }
});

test('P6 (GA4): refreshing the thank-you page sends no second purchase request', async ({ ga4 }) => {
  const { page, fake } = ga4;
  await addToCart(page, 'NN-001', 1);
  await checkoutFromCart(page, 'standard', 'demo_wallet');
  await expect.poll(() => ga4PlanEvents(fake).filter((e) => e.name === 'purchase').length, { timeout: 20000 }).toBe(1);

  await page.reload();
  await expect(page.getByTestId('order-number')).toBeVisible();
  await page.waitForTimeout(2000);
  await page.goto('about:blank');
  await page.waitForTimeout(6000);

  // GA4 was still working after the refresh: the thank-you page was viewed twice...
  const thankYouViews = ga4Events(fake).filter((e) => e.name === 'page_view' && /thank-you\.html/.test(e.params.dl || ''));
  expect(thankYouViews.length).toBe(2);
  // ...but there is still only one purchase.
  expect(ga4PlanEvents(fake).filter((e) => e.name === 'purchase')).toHaveLength(1);
});

test('C6 (GA4): no request contains an email address, and no form_start or form_submit event is sent', async ({ ga4 }) => {
  const { page, fake } = ga4;
  await fullJourney(page);
  const pushes = await planPushes(page);
  await settle(page, fake, pushes);

  expect(fake.requests.length).toBeGreaterThan(0);
  for (const r of fake.requests) {
    let text = r.url + '\n' + r.body;
    try { text = decodeURIComponent(text.replace(/\+/g, ' ')); } catch (e) { /* keep raw */ }
    expect(text, r.url.slice(0, 80)).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(text).not.toContain('@');
  }
  const names = ga4Events(fake).map((e) => e.name);
  expect(names).not.toContain('form_start');
  expect(names).not.toContain('form_submit');
});
