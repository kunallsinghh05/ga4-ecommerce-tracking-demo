// page-checkout.js
// Two steps: 1. choose shipping, 2. choose a pretend payment type, then Place order.
// There are no card, name, email, phone or address fields.

(function () {
  const lines = getCartLines();

  if (lines.length === 0) {
    document.getElementById('checkout-empty').hidden = false;
    return;
  }
  document.getElementById('checkout-area').hidden = false;

  // Tracking: checkout started, with the cart as it is right now.
  trackBeginCheckout(lines);

  const shippingForm = document.getElementById('shipping-form');
  const paymentForm = document.getElementById('payment-form');
  const placeButton = document.getElementById('place-order');
  const productTotalCents = getCartTotalCents();
  let chosenShipping = null;

  // --- Order summary (items and totals) ---
  const itemList = document.getElementById('summary-items');
  lines.forEach(function (line) {
    itemList.appendChild(el('li', { class: 'summary-row', 'data-testid': 'summary-item-' + line.product.id }, [
      el('span', {}, line.product.name + ' × ' + line.quantity),
      el('span', {}, formatCents(line.lineTotalCents))
    ]));
  });
  document.getElementById('summary-product-total').textContent = formatCents(productTotalCents);

  function showTotals(shipping) {
    document.getElementById('summary-shipping').textContent = shipping ? formatCents(shipping.priceCents) : 'Not chosen yet';
    document.getElementById('summary-grand-total').textContent =
      shipping ? formatCents(productTotalCents + shipping.priceCents) : '–';
  }
  showTotals(null);

  // --- Radio buttons for shipping and payment, built from orders.js ---
  function radio(name, option, label) {
    return el('label', { class: 'choice' }, [
      el('input', { type: 'radio', name: name, value: option.id, 'data-testid': name + '-' + option.id }),
      el('span', {}, label)
    ]);
  }
  const shippingBox = document.getElementById('shipping-options');
  SHIPPING_OPTIONS.forEach(function (o) {
    shippingBox.appendChild(radio('shipping', o, o.name + ' – ' + formatCents(o.priceCents)));
  });
  const paymentBox = document.getElementById('payment-options');
  PAYMENT_TYPES.forEach(function (p) { paymentBox.appendChild(radio('payment', p, p.name)); });

  // Show the shipping price in the summary as soon as an option is picked.
  shippingForm.addEventListener('change', function () {
    const picked = shippingForm.querySelector('input[name="shipping"]:checked');
    showTotals(picked ? getShippingOption(picked.value) : null);
  });

  function showError(id, text) {
    const box = document.getElementById(id);
    box.textContent = text;
    box.hidden = !text;
  }

  // --- Step 1: shipping ---
  shippingForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const picked = shippingForm.querySelector('input[name="shipping"]:checked');
    if (!picked) {
      showError('shipping-error', 'Choose a shipping option.');
      return;
    }
    showError('shipping-error', '');
    chosenShipping = getShippingOption(picked.value);
    trackAddShippingInfo(getCartLines(), chosenShipping.name); // Tracking: valid shipping choice
    showTotals(chosenShipping);
    document.getElementById('chosen-shipping').textContent =
      chosenShipping.name + ' (' + formatCents(chosenShipping.priceCents) + ')';
    document.getElementById('step-shipping').hidden = true;
    document.getElementById('step-payment').hidden = false;
    document.getElementById('payment-heading').focus();
  });

  // Go back to change the shipping option.
  document.getElementById('change-shipping').addEventListener('click', function () {
    document.getElementById('step-payment').hidden = true;
    document.getElementById('step-shipping').hidden = false;
    document.getElementById('shipping-heading').focus();
  });

  // --- Step 2: payment, then Place order ---
  // "placing" stops a double-click from creating two orders.
  let placing = false;
  paymentForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (placing) return;
    const picked = paymentForm.querySelector('input[name="payment"]:checked');
    if (!picked) {
      showError('payment-error', 'Choose a payment type.');
      return;
    }
    showError('payment-error', '');

    placing = true;
    placeButton.disabled = true;
    placeButton.textContent = 'Placing order…';

    // Tracking: valid payment type and Place order pressed. The "placing" guard
    // above means a double-click still sends this only once.
    trackAddPaymentInfo(getCartLines(), getPaymentType(picked.value).name);

    const order = placeOrder(chosenShipping.id, picked.value);
    if (!order) {
      placing = false;
      placeButton.disabled = false;
      placeButton.textContent = 'Place order';
      showError('payment-error', 'Sorry, the order could not be saved. Your browser may be blocking storage.');
      return;
    }
    // replace() means the Back button won't return to this checkout.
    window.location.replace('thank-you.html?order=' + encodeURIComponent(order.orderNumber));
  });
})();
