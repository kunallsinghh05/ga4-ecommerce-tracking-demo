// events.spec.js
// Rules E1 to E12 from shop/TRACKING_PLAN.md.

const { test, expect, planEvents, eventsNamed, eventsFrom, toCents, textToCents, clickListTab, openList, addToCart, openCart } = require('./helpers');

// The four lists on the home page: ID, name and how many products each shows, written out by hand.
const LISTS = [
  { id: 'all_products', name: 'All products', count: 12 },
  { id: 'pens', name: 'Pens', count: 4 },
  { id: 'notebooks', name: 'Notebooks', count: 4 },
  { id: 'desk_items', name: 'Desk items', count: 4 }
];

test('E1: view_item_list says which list was shown', async ({ page }) => {
  await page.goto('index.html');
  for (const list of LISTS) {
    const events = await eventsFrom(page, () => clickListTab(page, list.id));
    const shown = events.filter((e) => e.event === 'view_item_list');
    expect(shown, list.id).toHaveLength(1);
    expect(shown[0].ecommerce.item_list_id).toBe(list.id);
    expect(shown[0].ecommerce.item_list_name).toBe(list.name);
    await expect(page.getByTestId('list-name')).toHaveText(list.name);   // the heading the shopper sees
  }
});

test('E2: view_item_list holds exactly as many products as the page shows', async ({ page }) => {
  await page.goto('index.html');
  for (const list of LISTS) {
    const events = await eventsFrom(page, () => clickListTab(page, list.id));
    const shownLists = events.filter((e) => e.event === 'view_item_list');
    expect(shownLists, list.id).toHaveLength(1);
    const [shown] = shownLists;
    const cardNames = await page.locator('[data-testid^="product-card-"] .card-name').allTextContents();

    expect(cardNames, list.id + ' cards on the page').toHaveLength(list.count);
    expect(shown.ecommerce.items, list.id + ' items in the event').toHaveLength(list.count);
    expect(shown.ecommerce.items.map((i) => i.item_name)).toEqual(cardNames);
  }
});

test('E3: select_item says which list was clicked, matching the list shown', async ({ page }) => {
  await openList(page, 'notebooks');
  const [shown] = (await eventsNamed(page, 'view_item_list')).slice(-1);

  const events = await eventsFrom(page, async () => {
    await page.getByTestId('product-link-NN-006').click();
    await page.waitForURL('**/product.html?id=NN-006*');
  });
  const selects = events.filter((e) => e.event === 'select_item');
  expect(selects).toHaveLength(1);
  const select = selects[0].ecommerce;

  expect(select.item_list_id).toBe('notebooks');
  expect(select.item_list_name).toBe('Notebooks');
  expect(select.item_list_id).toBe(shown.ecommerce.item_list_id);
  expect(select.item_list_name).toBe(shown.ecommerce.item_list_name);
  expect(select.items).toHaveLength(1);
  expect(select.items[0]).toMatchObject({ item_id: 'NN-006', item_name: 'Pocket Lined Notebooks, 2-pack', price: 9.95, quantity: 1 });
});

test('E4: view_item holds exactly one product, the one on the page', async ({ page }) => {
  await openList(page, 'all_products');
  const events = await eventsFrom(page, async () => {
    await page.getByTestId('product-link-NN-005').click();
    await page.waitForURL('**/product.html?id=NN-005*');
  });
  const views = events.filter((e) => e.event === 'view_item');
  expect(views).toHaveLength(1);
  const view = views[0].ecommerce;

  expect(view.items).toHaveLength(1);
  expect(view.items[0]).toMatchObject({ item_id: 'NN-005', item_name: 'Gumleaf A5 Dot Grid Notebook', price: 16.95, quantity: 1 });
  await expect(page.getByTestId('product-name')).toHaveText(view.items[0].item_name);
  expect(view.value).toBe(16.95);
});

test('E5: add_to_cart quantity matches what the shopper chose', async ({ page }) => {
  // Typed into the picker.
  await page.goto('product.html?id=NN-005');
  await page.getByTestId('qty-input').fill('4');
  const typed = await eventsFrom(page, () => page.getByTestId('add-to-cart').click());
  expect(typed.map((e) => e.event)).toEqual(['add_to_cart']);
  expect(typed[0].ecommerce.items).toHaveLength(1);
  expect(typed[0].ecommerce.items[0]).toMatchObject({ item_id: 'NN-005', quantity: 4 });

  // Chosen with the + button: 1 -> 2 -> 3.
  await page.goto('product.html?id=NN-001');
  await page.getByTestId('qty-increase').click();
  await page.getByTestId('qty-increase').click();
  const clicked = await eventsFrom(page, () => page.getByTestId('add-to-cart').click());
  expect(clicked[0].ecommerce.items[0]).toMatchObject({ item_id: 'NN-001', quantity: 3 });

  // The cart's + button adds exactly one.
  await openCart(page);
  const plus = await eventsFrom(page, () => page.getByTestId('cart-increase-NN-005').click());
  expect(plus[0].ecommerce.items[0]).toMatchObject({ item_id: 'NN-005', quantity: 1 });
});

test('E6: add_to_cart value equals quantity times price', async ({ page }) => {
  await page.goto('product.html?id=NN-005');                 // $16.95
  await page.getByTestId('qty-input').fill('4');
  const [fromPicker] = await eventsFrom(page, () => page.getByTestId('add-to-cart').click());
  expect(fromPicker.ecommerce.value).toBe(67.8);             // 4 x 16.95, worked out by hand
  const item = fromPicker.ecommerce.items[0];
  expect(toCents(fromPicker.ecommerce.value)).toBe(toCents(item.price) * item.quantity);

  await addToCart(page, 'NN-010', 1);
  await openCart(page);
  const [fromCart] = await eventsFrom(page, () => page.getByTestId('cart-increase-NN-010').click());
  expect(fromCart.ecommerce.value).toBe(6.5);                // 1 x 6.50
});

test('E7: remove_from_cart only happens after that product was added', async ({ page }) => {
  // Opening the cart with no items sends nothing.
  await page.goto('cart.html');
  expect(await planEvents(page)).toEqual([]);

  await addToCart(page, 'NN-001', 1);
  await addToCart(page, 'NN-010', 1);

  // Opening a cart with items sends no remove_from_cart.
  const onOpen = await eventsFrom(page, () => openCart(page));
  expect(onOpen.map((e) => e.event)).toEqual(['view_cart']);

  // Deleting NN-010 sends a remove for NN-010 only, after its add.
  const removed = await eventsFrom(page, () => page.getByTestId('cart-delete-NN-010').click());
  expect(removed.map((e) => e.event)).toEqual(['remove_from_cart']);
  expect(removed[0].ecommerce.items.map((i) => i.item_id)).toEqual(['NN-010']);

  const all = await planEvents(page);
  all.forEach((e, index) => {
    if (e.event !== 'remove_from_cart') return;
    for (const item of e.ecommerce.items) {
      const addedBefore = all.slice(0, index).some((a) => a.event === 'add_to_cart' && a.ecommerce.items.some((i) => i.item_id === item.item_id));
      expect(addedBefore, item.item_id + ' was added before it was removed').toBe(true);
    }
  });
});

test('E8: each step down sends one remove_from_cart for one item (3 to 2 to 1 to deleted sends three)', async ({ page }) => {
  await addToCart(page, 'NN-003', 3);
  await openCart(page);

  const events = await eventsFrom(page, async () => {
    await page.getByTestId('cart-decrease-NN-003').click();   // 3 -> 2
    await expect(page.getByTestId('cart-qty-NN-003')).toHaveText('2');
    await page.getByTestId('cart-decrease-NN-003').click();   // 2 -> 1
    await expect(page.getByTestId('cart-delete-NN-003')).toHaveText('Delete');
    await page.getByTestId('cart-delete-NN-003').click();     // 1 -> deleted
    await expect(page.getByTestId('cart-empty')).toBeVisible();
  });

  expect(events.map((e) => e.event)).toEqual(['remove_from_cart', 'remove_from_cart', 'remove_from_cart']);
  for (const e of events) {
    expect(e.ecommerce.items).toEqual([
      { item_id: 'NN-003', item_name: 'Inkwell Fountain Pen', item_category: 'Pens', price: 34, quantity: 1 }
    ]);
    expect(e.ecommerce.value).toBe(34);
  }
});

test('E9: view_cart value equals all items added up', async ({ page }) => {
  await addToCart(page, 'NN-003', 2);   // 2 x 34.00
  await addToCart(page, 'NN-010', 1);   // 1 x 6.50
  const events = await eventsFrom(page, () => openCart(page));
  const views = events.filter((e) => e.event === 'view_cart');
  expect(views).toHaveLength(1);
  const view = views[0].ecommerce;

  expect(view.value).toBe(74.5);   // worked out by hand
  const itemsTotalCents = view.items.reduce((sum, i) => sum + toCents(i.price) * i.quantity, 0);
  expect(toCents(view.value)).toBe(itemsTotalCents);
  expect(toCents(view.value)).toBe(textToCents(await page.getByTestId('cart-product-total').textContent()));

  // Changing a quantity doesn't send view_cart again.
  const afterPlus = await eventsFrom(page, () => page.getByTestId('cart-increase-NN-010').click());
  expect(afterPlus.map((e) => e.event)).toEqual(['add_to_cart']);
});

test('E10: begin_checkout products and value match the cart at that moment', async ({ page }) => {
  await addToCart(page, 'NN-003', 2);
  await addToCart(page, 'NN-010', 1);
  await openCart(page);
  await page.getByTestId('cart-increase-NN-010').click();   // the cart is now NN-003 x 2, NN-010 x 2
  const cartTotalCents = textToCents(await page.getByTestId('cart-product-total').textContent());

  const events = await eventsFrom(page, async () => {
    await page.getByTestId('checkout-button').click();
    await page.waitForURL('**/checkout.html');
  });
  const begins = events.filter((e) => e.event === 'begin_checkout');
  expect(begins).toHaveLength(1);
  const begin = begins[0].ecommerce;

  expect(begin.items.map((i) => [i.item_id, i.quantity]).sort()).toEqual([['NN-003', 2], ['NN-010', 2]]);
  expect(begin.value).toBe(81);   // 2 x 34.00 + 2 x 6.50, worked out by hand
  expect(toCents(begin.value)).toBe(cartTotalCents);
  expect(toCents(begin.value)).toBe(textToCents(await page.getByTestId('summary-product-total').textContent()));
});

test('E11: add_shipping_info says which shipping option was picked (shipping_tier)', async ({ page }) => {
  await addToCart(page, 'NN-001', 1);
  await openCart(page);
  await page.getByTestId('checkout-button').click();
  await page.waitForURL('**/checkout.html');

  await page.getByTestId('shipping-express').check();
  const express = await eventsFrom(page, () => page.getByTestId('shipping-continue').click());
  expect(express.map((e) => e.event)).toEqual(['add_shipping_info']);
  expect(express[0].ecommerce.shipping_tier).toBe('Express');

  await page.getByTestId('change-shipping').click();
  await page.getByTestId('shipping-standard').check();
  const standard = await eventsFrom(page, () => page.getByTestId('shipping-continue').click());
  expect(standard.map((e) => e.event)).toEqual(['add_shipping_info']);
  expect(standard[0].ecommerce.shipping_tier).toBe('Standard');
});

test('E12: add_payment_info says which payment type was picked and holds no card or account details', async ({ page }) => {
  await addToCart(page, 'NN-001', 1);
  await openCart(page);
  await page.getByTestId('checkout-button').click();
  await page.getByTestId('shipping-standard').check();
  await page.getByTestId('shipping-continue').click();
  await page.getByTestId('payment-demo_invoice').check();

  const events = await eventsFrom(page, async () => {
    await page.getByTestId('place-order').click();
    await page.waitForURL('**/thank-you.html?order=*');
  });
  const payments = events.filter((e) => e.event === 'add_payment_info');
  expect(payments).toHaveLength(1);
  const payment = payments[0].ecommerce;

  expect(payment.payment_type).toBe('Demo invoice');
  // Only these fields: nothing that could hold a card number, expiry, CVV or account number.
  expect(Object.keys(payment).sort()).toEqual(['currency', 'items', 'payment_type', 'value']);
  expect(JSON.stringify(payment)).not.toMatch(/card|account|cvv|cvc|expir|iban|bsb/i);
});
