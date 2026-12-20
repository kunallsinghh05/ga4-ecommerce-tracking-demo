// purchase.spec.js
// Rules P1, P2, P3, P5 and P6 from shop/TRACKING_PLAN.md.
// (P4, page_location, comes in the next step.)

const { test, expect, eventsNamed, toCents, addToCart, checkoutFromCart, readOrderList } = require('./helpers');

test('P1: purchase carries the order number shown on the thank-you page as transaction_id', async ({ page }) => {
  await addToCart(page, 'NN-001', 1);
  await checkoutFromCart(page, 'standard', 'demo_wallet');

  const shownNumber = (await page.getByTestId('order-number').textContent()).trim();
  expect(shownNumber).toMatch(/^NN-\d{8}-[A-Z0-9]{6}$/);

  const purchases = await eventsNamed(page, 'purchase');
  expect(purchases).toHaveLength(1);
  expect(purchases[0].ecommerce.transaction_id).toBe(shownNumber);
});

test('P2: purchase value and shipping match the shop\'s order list to the cent', async ({ page }) => {
  await addToCart(page, 'NN-003', 2);   // 2 x $34.00
  await addToCart(page, 'NN-010', 1);   // 1 x $6.50
  await checkoutFromCart(page, 'express', 'demo_invoice');   // Express $12.95

  const [purchase] = await eventsNamed(page, 'purchase');
  // Worked out by hand: 2 x 34.00 + 6.50 = 74.50 products, 12.95 shipping.
  expect(purchase.ecommerce.value).toBe(74.5);
  expect(purchase.ecommerce.shipping).toBe(12.95);

  const orders = await readOrderList(page);
  expect(orders).toHaveLength(1);
  expect(orders[0].orderNumber).toBe(purchase.ecommerce.transaction_id);
  expect(toCents(purchase.ecommerce.value)).toBe(orders[0].productTotalCents);
  expect(toCents(purchase.ecommerce.shipping)).toBe(orders[0].shippingCents);
});

test('P3: purchase currency is AUD', async ({ page }) => {
  await addToCart(page, 'NN-005', 1);
  await checkoutFromCart(page, 'standard', 'demo_invoice');

  const purchases = await eventsNamed(page, 'purchase');
  expect(purchases).toHaveLength(1);
  expect(purchases[0].ecommerce.currency).toBe('AUD');
});

test('P5: every order in the shop\'s order list has a matching purchase event', async ({ page }) => {
  await addToCart(page, 'NN-001', 1);                       // order A: $4.50 + Standard $6.95
  await checkoutFromCart(page, 'standard', 'demo_wallet');
  await addToCart(page, 'NN-005', 2);                       // order B: 2 x $16.95 = $33.90 + Express $12.95
  await checkoutFromCart(page, 'express', 'demo_invoice');

  const orders = await readOrderList(page);
  const purchases = await eventsNamed(page, 'purchase');
  expect(orders).toHaveLength(2);
  expect(purchases).toHaveLength(2);

  for (const order of orders) {
    const matching = purchases.filter((p) => p.ecommerce.transaction_id === order.orderNumber);
    expect(matching, 'purchase events for ' + order.orderNumber).toHaveLength(1);
    expect(toCents(matching[0].ecommerce.value)).toBe(order.productTotalCents);
    expect(toCents(matching[0].ecommerce.shipping)).toBe(order.shippingCents);
  }

  // The amounts themselves, worked out by hand (order of purchase: A then B).
  expect(purchases.map((p) => [p.ecommerce.value, p.ecommerce.shipping])).toEqual([[4.5, 6.95], [33.9, 12.95]]);
});

test('P6: refreshing or reopening the thank-you page sends no second purchase', async ({ page }) => {
  await addToCart(page, 'NN-001', 1);
  await checkoutFromCart(page, 'standard', 'demo_wallet');
  const thankYouUrl = page.url();
  expect(await eventsNamed(page, 'purchase')).toHaveLength(1);

  await page.reload();
  await expect(page.getByTestId('order-number')).toBeVisible();

  await page.goto('index.html');
  await page.goto(thankYouUrl);   // reopen the same thank-you page later
  await expect(page.getByTestId('order-number')).toBeVisible();

  const purchases = await eventsNamed(page, 'purchase');
  expect(purchases).toHaveLength(1);
  expect(new Set(purchases.map((p) => p.ecommerce.transaction_id)).size).toBe(1);
  expect(await readOrderList(page)).toHaveLength(1);
});
