// page-orders.js
// The shop's own order list, newest first, with a CSV download button.

(function () {
  const orders = getOrders();
  const button = document.getElementById('download-csv');

  if (orders.length === 0) {
    document.getElementById('orders-empty').hidden = false;
    button.disabled = true;
    return;
  }

  const body = document.getElementById('orders-body');
  orders.slice().reverse().forEach(function (order) {
    const items = order.items.map(function (item) { return item.name + ' × ' + item.quantity; }).join(', ');
    body.appendChild(el('tr', { 'data-testid': 'order-row-' + order.orderNumber }, [
      el('td', { 'data-testid': 'order-row-number' }, order.orderNumber),
      el('td', {}, new Date(order.time).toLocaleString('en-AU')),
      el('td', {}, items),
      el('td', { class: 'num', 'data-testid': 'order-row-product-total' }, formatCents(order.productTotalCents)),
      el('td', {}, order.shippingOption),
      el('td', { class: 'num', 'data-testid': 'order-row-shipping' }, formatCents(order.shippingChargeCents)),
      el('td', {}, order.paymentType),
      el('td', { class: 'num', 'data-testid': 'order-row-grand-total' }, formatCents(getOrderGrandTotalCents(order)))
    ]));
  });
  document.getElementById('orders-table-wrap').hidden = false;

  // Build the CSV in the browser and save it as a file.
  button.addEventListener('click', function () {
    const blob = new Blob([ordersToCsv(getOrders())], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = el('a', { href: url, download: 'numbat-and-nib-orders.csv' });
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });
})();
