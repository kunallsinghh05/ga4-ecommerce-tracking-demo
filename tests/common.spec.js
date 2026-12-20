// common.spec.js
// Rules C1, C2, C4, C5 and C6 from shop/TRACKING_PLAN.md.
// (C3, page_location, comes in the next step.)

const { test, expect, allPushes, eventsFrom, fullJourney, openCart, readOrderList } = require('./helpers');

// The 12 products and their prices (AUD, GST included), written out by hand from the shop pages.
const PRICES = {
  'NN-001': 4.5, 'NN-002': 8.95, 'NN-003': 34, 'NN-004': 14.95,
  'NN-005': 16.95, 'NN-006': 9.95, 'NN-007': 19.5, 'NN-008': 22,
  'NN-009': 12.95, 'NN-010': 6.5, 'NN-011': 27.95, 'NN-012': 59
};

test('C1: every product in every event has item_id, item_name and the right price', async ({ page }) => {
  const events = await fullJourney(page);
  const items = events.flatMap((e) => e.ecommerce.items);
  expect(items.length).toBeGreaterThan(0);

  for (const item of items) {
    expect(item.item_id).toMatch(/^NN-\d{3}$/);
    expect(typeof item.item_name).toBe('string');
    expect(item.item_name.trim()).not.toBe('');
    expect(typeof item.price).toBe('number');
    expect(item.price, 'price of ' + item.item_id).toBe(PRICES[item.item_id]);
  }
  // The All products list holds all 12, so every price above was checked at least once.
  expect(new Set(items.map((i) => i.item_id)).size).toBe(12);
});

test('C2: currency is AUD on every event except select_item, which has no currency field', async ({ page }) => {
  const events = await fullJourney(page);
  for (const e of events) {
    if (e.event === 'select_item') {
      expect(e.ecommerce, 'select_item').not.toHaveProperty('currency');
    } else {
      expect(e.ecommerce.currency, e.event).toBe('AUD');
    }
  }
});

test('C4: one action sends one event', async ({ page }) => {
  // Page loads and clicks, one at a time, with exactly what each should send.
  expect((await eventsFrom(page, () => page.goto('index.html'))).map((e) => e.event)).toEqual(['view_item_list']);

  // One click on a product: select_item from the click, then view_item from the product page loading.
  expect((await eventsFrom(page, async () => {
    await page.getByTestId('product-link-NN-002').click();
    await page.waitForURL('**/product.html?id=NN-002*');
  })).map((e) => e.event)).toEqual(['select_item', 'view_item']);

  expect(await eventsFrom(page, () => page.getByTestId('qty-increase').click())).toEqual([]);
  expect((await eventsFrom(page, () => page.getByTestId('add-to-cart').click())).map((e) => e.event)).toEqual(['add_to_cart']);
  expect((await eventsFrom(page, () => openCart(page))).map((e) => e.event)).toEqual(['view_cart']);
  expect((await eventsFrom(page, () => page.getByTestId('cart-increase-NN-002').click())).map((e) => e.event)).toEqual(['add_to_cart']);
  expect((await eventsFrom(page, () => page.getByTestId('cart-decrease-NN-002').click())).map((e) => e.event)).toEqual(['remove_from_cart']);

  expect((await eventsFrom(page, async () => {
    await page.getByTestId('checkout-button').click();
    await page.waitForURL('**/checkout.html');
  })).map((e) => e.event)).toEqual(['begin_checkout']);

  expect(await eventsFrom(page, () => page.getByTestId('shipping-continue').click())).toEqual([]);   // nothing chosen yet
  expect(await eventsFrom(page, () => page.getByTestId('shipping-standard').check())).toEqual([]);
  expect((await eventsFrom(page, () => page.getByTestId('shipping-continue').click())).map((e) => e.event)).toEqual(['add_shipping_info']);
  expect(await eventsFrom(page, () => page.getByTestId('place-order').click())).toEqual([]);         // no payment type yet
  await page.getByTestId('payment-demo_wallet').check();

  // A double-click on Place order is one action: one add_payment_info, one purchase, one order.
  expect((await eventsFrom(page, async () => {
    await page.getByTestId('place-order').dblclick();
    await page.waitForURL('**/thank-you.html?order=*');
    await expect(page.getByTestId('order-number')).toBeVisible();
  })).map((e) => e.event)).toEqual(['add_payment_info', 'purchase']);
  expect(await readOrderList(page)).toHaveLength(1);
});

test('C5: product quantity is never zero or below', async ({ page }) => {
  const events = await fullJourney(page);   // includes 3 -> 2 -> 1 -> Delete in the cart
  for (const e of events) {
    for (const item of e.ecommerce.items) {
      expect(Number.isInteger(item.quantity), `${e.event} ${item.item_id} quantity is a whole number`).toBe(true);
      expect(item.quantity, `${e.event} ${item.item_id}`).toBeGreaterThanOrEqual(1);
    }
  }
});

test('C6: no event holds a customer\'s name, email or address, purchase included', async ({ page }) => {
  await fullJourney(page);
  const pushes = await allPushes(page);   // every push, GTM's own entries included

  // No email-like text anywhere.
  expect(JSON.stringify(pushes)).not.toContain('@');

  // Only the fields the plan allows, so there is no room for a name, email, address, phone or card.
  const allowed = {
    view_item_list: ['item_list_id', 'item_list_name', 'currency'],
    select_item: ['item_list_id', 'item_list_name'],
    view_item: ['currency', 'value'], add_to_cart: ['currency', 'value'], remove_from_cart: ['currency', 'value'],
    view_cart: ['currency', 'value'], begin_checkout: ['currency', 'value'],
    add_shipping_info: ['currency', 'value', 'shipping_tier'],
    add_payment_info: ['currency', 'value', 'payment_type'],
    purchase: ['transaction_id', 'currency', 'value', 'shipping']
  };
  const itemFields = ['item_id', 'item_name', 'item_category', 'price', 'quantity'];
  const planEvents = pushes.filter((p) => p && allowed[p.event]);
  expect(planEvents.length).toBeGreaterThan(0);
  for (const e of planEvents) {
    expect(Object.keys(e).sort(), e.event).toEqual(['ecommerce', 'event']);
    expect(Object.keys(e.ecommerce).sort(), e.event).toEqual([...allowed[e.event], 'items'].sort());
    for (const item of e.ecommerce.items) {
      expect(itemFields, `${e.event} item fields`).toEqual(expect.arrayContaining(Object.keys(item)));
    }
  }
});
