// orders.js
// Placing orders, and the shop's own order list (saved in localStorage).
// Product total and shipping charge are always kept as separate numbers, in cents.

const ORDERS_KEY = 'nn_orders';

const SHIPPING_OPTIONS = [
  { id: 'standard', name: 'Standard', priceCents: 695 },
  { id: 'express', name: 'Express', priceCents: 1295 }
];

// Pretend payment types. No card or account details are ever asked for.
const PAYMENT_TYPES = [
  { id: 'demo_wallet', name: 'Demo wallet' },
  { id: 'demo_invoice', name: 'Demo invoice' }
];

function getShippingOption(id) {
  return SHIPPING_OPTIONS.find(function (o) { return o.id === id; }) || null;
}

function getPaymentType(id) {
  return PAYMENT_TYPES.find(function (p) { return p.id === id; }) || null;
}

// All saved orders, oldest first.
function getOrders() {
  const saved = readStorage(ORDERS_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

// Find one order by its number. Returns null if not found.
function getOrderByNumber(orderNumber) {
  return getOrders().find(function (o) { return o.orderNumber === orderNumber; }) || null;
}

// Product total plus shipping, in cents.
function getOrderGrandTotalCents(order) {
  return order.productTotalCents + order.shippingChargeCents;
}

// Make an order number like NN-20261219-AB2CDE.
// The letters are random, and we check that no saved order already uses the number.
function makeOrderNumber(date) {
  // 32 characters, leaving out I, O, 0 and 1 because they are easy to mix up.
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const day = String(date.getFullYear()) +
    String(date.getMonth() + 1).padStart(2, '0') +
    String(date.getDate()).padStart(2, '0');
  const taken = getOrders().map(function (o) { return o.orderNumber; });
  let orderNumber;
  do {
    const bytes = new Uint8Array(6);
    window.crypto.getRandomValues(bytes);
    let code = '';
    bytes.forEach(function (b) { code += letters[b % letters.length]; });
    orderNumber = 'NN-' + day + '-' + code;
  } while (taken.indexOf(orderNumber) !== -1);
  return orderNumber;
}

// Turn the current cart into a saved order, then empty the cart.
// Returns the new order, or null if the cart is empty, a choice is missing, or saving fails.
function placeOrder(shippingId, paymentId) {
  const lines = getCartLines();
  const shipping = getShippingOption(shippingId);
  const payment = getPaymentType(paymentId);
  if (lines.length === 0 || !shipping || !payment) return null;

  const now = new Date();
  const order = {
    orderNumber: makeOrderNumber(now),
    time: now.toISOString(),
    items: lines.map(function (line) {
      return {
        id: line.product.id,
        name: line.product.name,
        category: line.product.category,
        priceCents: line.product.priceCents,
        quantity: line.quantity,
        lineTotalCents: line.lineTotalCents
      };
    }),
    productTotalCents: getCartTotalCents(),
    shippingOption: shipping.name,
    shippingChargeCents: shipping.priceCents,
    paymentType: payment.name
  };

  const orders = getOrders();
  orders.push(order);
  if (!writeStorage(ORDERS_KEY, orders)) return null;
  clearCart();
  return order;
}

// Wrap a CSV value in quotes so commas or quotes inside it can't break the file.
function csvValue(value) {
  return '"' + String(value).replace(/"/g, '""') + '"';
}

// The order list as CSV text, one row per order. Money is in dollars, e.g. 12.95.
function ordersToCsv(orders) {
  const header = ['order_number', 'time', 'items', 'product_total', 'shipping_option',
    'shipping_charge', 'payment_type', 'grand_total', 'currency'];
  const rows = orders.map(function (order) {
    const items = order.items.map(function (item) { return item.id + ' x ' + item.quantity; }).join('; ');
    return [order.orderNumber, order.time, items, centsToDecimal(order.productTotalCents),
      order.shippingOption, centsToDecimal(order.shippingChargeCents), order.paymentType,
      centsToDecimal(getOrderGrandTotalCents(order)), 'AUD'];
  });
  return [header].concat(rows).map(function (row) { return row.map(csvValue).join(','); }).join('\r\n') + '\r\n';
}
