// tracking.js
// All of the shop's own tracking code lives here. It only writes to window.dataLayer.
// The Google Tag Manager container loaded in each page's <head> reads from it.
// There is no GA4 ID or GA4 tag in the shop's own code.
//
// Field names follow shop/TRACKING_PLAN.md. No event ever holds a name,
// email, address or any other personal detail.

window.dataLayer = window.dataLayer || [];

const CURRENCY = 'AUD';
const SENT_PURCHASES_KEY = 'nn_sent_purchases'; // order numbers already sent as purchase

// Whole cents to a dollar number, e.g. 1295 -> 12.95 (a number, never text like "$12.95").
function centsToDollars(cents) {
  return cents / 100;
}

// One product in the shape GA4 expects.
function trackingItem(id, name, categoryId, priceCents, quantity) {
  return {
    item_id: id,
    item_name: name,
    item_category: getCategoryName(categoryId),
    price: centsToDollars(priceCents),
    quantity: quantity
  };
}

// Same, starting from a product in products.js.
function itemFromProduct(product, quantity) {
  return trackingItem(product.id, product.name, product.category, product.priceCents, quantity);
}

// Items and value (in dollars) for the cart lines from cart.js.
function cartEcommerce(lines) {
  let totalCents = 0;
  const items = lines.map(function (line) {
    totalCents += line.lineTotalCents;
    return itemFromProduct(line.product, line.quantity);
  });
  return { currency: CURRENCY, value: centsToDollars(totalCents), items: items };
}

// Every ecommerce push goes through here.
// Clearing first with { ecommerce: null } stops old values carrying over.
function pushEcommerce(eventName, ecommerce) {
  window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({ event: eventName, ecommerce: ecommerce });
}

// 1. A product list was shown (home page).
function trackViewItemList(list, products) {
  pushEcommerce('view_item_list', {
    item_list_id: list.id,
    item_list_name: list.name,
    currency: CURRENCY,
    items: products.map(function (product) { return itemFromProduct(product, 1); })
  });
}

// 2. A product in a list was clicked. select_item has no currency field.
function trackSelectItem(list, product) {
  pushEcommerce('select_item', {
    item_list_id: list.id,
    item_list_name: list.name,
    items: [itemFromProduct(product, 1)]
  });
}

// 3. A product page was shown.
function trackViewItem(product) {
  pushEcommerce('view_item', {
    currency: CURRENCY,
    value: centsToDollars(product.priceCents),
    items: [itemFromProduct(product, 1)]
  });
}

// 4. Products were added: from the product page (chosen quantity) or the cart's plus button (1).
function trackAddToCart(product, quantity) {
  pushEcommerce('add_to_cart', {
    currency: CURRENCY,
    value: centsToDollars(product.priceCents * quantity),
    items: [itemFromProduct(product, quantity)]
  });
}

// 5. One item was taken away with the cart's minus or Delete button.
function trackRemoveFromCart(product) {
  pushEcommerce('remove_from_cart', {
    currency: CURRENCY,
    value: centsToDollars(product.priceCents),
    items: [itemFromProduct(product, 1)]
  });
}

// 6. The cart page was shown with items in it.
function trackViewCart(lines) {
  pushEcommerce('view_cart', cartEcommerce(lines));
}

// 7. The checkout page was shown with items in the cart.
function trackBeginCheckout(lines) {
  pushEcommerce('begin_checkout', cartEcommerce(lines));
}

// 8. A shipping option was chosen, e.g. "Standard".
function trackAddShippingInfo(lines, shippingName) {
  const ecommerce = cartEcommerce(lines);
  ecommerce.shipping_tier = shippingName;
  pushEcommerce('add_shipping_info', ecommerce);
}

// 9. A payment type was chosen and Place order pressed, e.g. "Demo wallet".
function trackAddPaymentInfo(lines, paymentName) {
  const ecommerce = cartEcommerce(lines);
  ecommerce.payment_type = paymentName;
  pushEcommerce('add_payment_info', ecommerce);
}

// 10. An order was placed. Read from the saved order, and send each order number only once,
// so refreshing or reopening the thank-you page never sends a second purchase.
function trackPurchase(order) {
  const sent = readStorage(SENT_PURCHASES_KEY, []);
  const sentList = Array.isArray(sent) ? sent : [];
  if (sentList.indexOf(order.orderNumber) !== -1) return;

  pushEcommerce('purchase', {
    transaction_id: order.orderNumber,
    currency: CURRENCY,
    // PLANTED FAULT: value wrongly includes shipping.
    value: centsToDollars(order.productTotalCents + order.shippingChargeCents),
    shipping: centsToDollars(order.shippingChargeCents),
    items: order.items.map(function (item) {
      return trackingItem(item.id, item.name, item.category, item.priceCents, item.quantity);
    })
  });

  sentList.push(order.orderNumber);
  writeStorage(SENT_PURCHASES_KEY, sentList);
}
