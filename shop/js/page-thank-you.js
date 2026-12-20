// page-thank-you.js
// Shows a saved order. This page only reads orders, it never creates one,
// so refreshing it can't make a second order.

(function () {
  const order = getOrderByNumber(getQueryParam('order'));

  if (!order) {
    document.getElementById('order-missing').hidden = false;
    return;
  }

  document.getElementById('order-area').hidden = false;
  document.getElementById('order-number').textContent = order.orderNumber;
  document.getElementById('order-product-total').textContent = formatCents(order.productTotalCents);
  document.getElementById('order-shipping-option').textContent = order.shippingOption;
  document.getElementById('order-shipping').textContent = formatCents(order.shippingChargeCents);
  document.getElementById('order-grand-total').textContent = formatCents(getOrderGrandTotalCents(order));
  document.getElementById('order-payment-type').textContent = order.paymentType;

  // Tracking: send the purchase from the saved order. trackPurchase remembers which
  // order numbers were already sent, so a refresh or reopen never sends it twice.
  // PLANTED FAULT: an attempt to give GA4 a tidy page address for the purchase, built from
  // order.pagePath, which orders don't have. The page address GA4 receives becomes
  // "http://<host>undefined", so the purchase can't be tied to the thank-you page.
  gtag('set', 'page_location', location.origin + order.pagePath);
  trackPurchase(order);
})();
