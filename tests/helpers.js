// helpers.js
// Shared setup and shopper actions for the dataLayer tests.
//
// Rules for these helpers:
// - They act like a shopper: open pages, click and type. They never call the shop's own functions.
// - Expected prices are written in the tests as plain numbers, never imported from the shop.

const base = require('@playwright/test');

// The 10 events in shop/TRACKING_PLAN.md.
const PLAN_EVENTS = [
  'view_item_list', 'select_item', 'view_item', 'add_to_cart', 'remove_from_cart',
  'view_cart', 'begin_checkout', 'add_shipping_info', 'add_payment_info', 'purchase'
];

// Runs in the page before any of its scripts. It copies every dataLayer push into
// sessionStorage, so the pushes survive moving from page to page in the same tab.
// The shop never uses sessionStorage, so this can't affect it.
function recordDataLayer() {
  const KEY = '__test_datalayer_log';
  const dataLayer = window.dataLayer = window.dataLayer || [];
  const originalPush = dataLayer.push.bind(dataLayer);
  dataLayer.push = function (...entries) {
    try {
      const log = JSON.parse(sessionStorage.getItem(KEY) || '[]');
      entries.forEach((entry) => log.push(JSON.parse(JSON.stringify(entry))));
      sessionStorage.setItem(KEY, JSON.stringify(log));
    } catch (error) { /* ignore */ }
    return originalPush(...entries);
  };
}

// Every test gets a fresh browser context: empty cart, no saved orders, empty dataLayer log.
// Requests to Google Tag Manager and Google Analytics are blocked, so nothing reaches real GA4.
const test = base.test.extend({
  context: async ({ context }, use) => {
    await context.route(/^https?:\/\/([^/]+\.)?(googletagmanager\.com|google-analytics\.com)\//, (route) => route.abort());
    await context.addInitScript(recordDataLayer);
    await use(context);
  }
});
const expect = base.expect;

// ---------- Reading the dataLayer ----------

// Every push recorded so far in this tab, in order (GTM's own entries included).
async function allPushes(page) {
  if (page.url() === 'about:blank') return [];   // no shop page opened yet, so nothing pushed
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('__test_datalayer_log') || '[]'));
}

// Only the plan's 10 events, in order.
async function planEvents(page) {
  return (await allPushes(page)).filter((p) => p && PLAN_EVENTS.includes(p.event));
}

async function eventsNamed(page, name) {
  return (await planEvents(page)).filter((e) => e.event === name);
}

// Run a shopper action and return the plan events it caused.
async function eventsFrom(page, action) {
  const before = (await planEvents(page)).length;
  await action();
  return (await planEvents(page)).slice(before);
}

// ---------- Money ----------

// Dollars to whole cents, for "to the cent" comparisons. 12.95 -> 1295
function toCents(dollars) {
  return Math.round(dollars * 100);
}

// Price text on the page to whole cents, without floating point. "$74.50" -> 7450
function textToCents(text) {
  const match = String(text).trim().match(/^\$(\d+)\.(\d{2})$/);
  if (!match) throw new Error('Not a price: ' + text);
  return Number(match[1]) * 100 + Number(match[2]);
}

// ---------- Shopper actions ----------

// On the home page, click a list tab, e.g. 'pens'. Returns when that list has loaded.
async function clickListTab(page, listId) {
  await page.getByTestId('list-tab-' + listId).click();
  await page.waitForURL('**/index.html?list=' + listId);
}

// Open the home page and, if needed, click a list tab.
async function openList(page, listId) {
  await page.goto('index.html');
  if (listId !== 'all_products') await clickListTab(page, listId);
}

// Open a product page, type a quantity into the picker and press Add to cart.
async function addToCart(page, productId, quantity) {
  await page.goto('product.html?id=' + productId);
  await page.getByTestId('qty-input').fill(String(quantity));
  await page.getByTestId('add-to-cart').click();
  await expect(page.getByTestId('add-message')).toContainText('Added ' + quantity);
}

// Click the Cart link in the header.
async function openCart(page) {
  await page.getByTestId('nav-cart').click();
  await page.waitForURL('**/cart.html');
}

// From the cart: go to checkout, choose shipping and payment, place the order.
async function checkoutFromCart(page, shippingId, paymentId) {
  await openCart(page);
  await page.getByTestId('checkout-button').click();
  await page.waitForURL('**/checkout.html');
  await page.getByTestId('shipping-' + shippingId).check();
  await page.getByTestId('shipping-continue').click();
  await page.getByTestId('payment-' + paymentId).check();
  await page.getByTestId('place-order').click();
  await page.waitForURL('**/thank-you.html?order=*');
}

// Open the shop's order list and read every row as the shopper sees it.
async function readOrderList(page) {
  await page.getByTestId('nav-orders').click();
  await page.waitForURL('**/orders.html');
  const rows = page.locator('tr[data-testid^="order-row-NN-"]');
  const result = [];
  for (let i = 0; i < await rows.count(); i++) {
    const row = rows.nth(i);
    result.push({
      orderNumber: (await row.getByTestId('order-row-number').textContent()).trim(),
      productTotalCents: textToCents(await row.getByTestId('order-row-product-total').textContent()),
      shippingCents: textToCents(await row.getByTestId('order-row-shipping').textContent())
    });
  }
  return result;
}

// A whole shopping trip that causes all 10 events, for the rules that check every event.
// It fails straight away if any of the 10 events is missing, so those rules can't pass on nothing.
async function fullJourney(page) {
  await openList(page, 'pens');                              // view_item_list
  await page.getByTestId('product-link-NN-003').click();     // select_item
  await page.waitForURL('**/product.html?id=NN-003*');       // view_item
  await page.getByTestId('qty-increase').click();
  await page.getByTestId('qty-increase').click();
  await page.getByTestId('add-to-cart').click();             // add_to_cart (3)
  await addToCart(page, 'NN-010', 1);                        // view_item, add_to_cart (1)
  await openCart(page);                                      // view_cart
  await page.getByTestId('cart-increase-NN-010').click();    // add_to_cart (1)
  await page.getByTestId('cart-decrease-NN-003').click();    // remove_from_cart
  await page.getByTestId('cart-decrease-NN-003').click();    // remove_from_cart
  await page.getByTestId('cart-delete-NN-003').click();      // remove_from_cart
  await page.getByTestId('checkout-button').click();
  await page.waitForURL('**/checkout.html');                 // begin_checkout
  await page.getByTestId('shipping-express').check();
  await page.getByTestId('shipping-continue').click();       // add_shipping_info
  await page.getByTestId('payment-demo_invoice').check();
  await page.getByTestId('place-order').click();             // add_payment_info
  await page.waitForURL('**/thank-you.html?order=*');        // purchase

  const events = await planEvents(page);
  expect(new Set(events.map((e) => e.event)), 'the journey should cause all 10 plan events').toEqual(new Set(PLAN_EVENTS));
  return events;
}

module.exports = {
  test, expect, PLAN_EVENTS, allPushes, planEvents, eventsNamed, eventsFrom,
  toCents, textToCents, clickListTab, openList, addToCart, openCart, checkoutFromCart, readOrderList, fullJourney
};
