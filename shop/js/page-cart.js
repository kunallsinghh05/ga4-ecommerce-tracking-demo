// page-cart.js
// The cart page: items, quantities, product total, and plus and minus buttons.
// At quantity 1 the minus button becomes Delete, so a quantity of 0 is never shown.

(function () {
  const area = document.getElementById('cart-area');
  const status = document.getElementById('cart-status');
  const heading = document.getElementById('cart-heading');

  // Draw the cart. "focusOn" says which button to put keyboard focus back on afterwards.
  function render(focusOn) {
    area.replaceChildren();
    const lines = getCartLines();

    if (lines.length === 0) {
      area.append(
        el('p', { 'data-testid': 'cart-empty' }, 'Your cart is empty.'),
        el('p', {}, el('a', { href: 'index.html', class: 'button', 'data-testid': 'continue-shopping' }, 'Browse products'))
      );
      if (focusOn) heading.focus();
      return;
    }

    const list = el('ul', { class: 'cart-list', 'data-testid': 'cart-items' });
    lines.forEach(function (line) {
      const p = line.product;
      const atOne = line.quantity === 1;

      const minus = el('button', {
        type: 'button',
        class: atOne ? 'qty-btn delete' : 'qty-btn',
        'data-action': 'minus',
        'data-id': p.id,
        'data-testid': (atOne ? 'cart-delete-' : 'cart-decrease-') + p.id,
        'aria-label': atOne ? 'Delete ' + p.name : 'Decrease quantity of ' + p.name
      }, atOne ? 'Delete' : '−');

      const plus = el('button', {
        type: 'button',
        class: 'qty-btn',
        'data-action': 'plus',
        'data-id': p.id,
        'data-testid': 'cart-increase-' + p.id,
        'aria-label': 'Increase quantity of ' + p.name,
        disabled: line.quantity >= MAX_QUANTITY
      }, '+');

      const quantity = el('span', { class: 'qty-value' }, [
        el('span', { class: 'visually-hidden' }, 'Quantity: '),
        el('span', { 'data-testid': 'cart-qty-' + p.id }, String(line.quantity))
      ]);

      list.appendChild(el('li', { class: 'cart-item', 'data-testid': 'cart-item-' + p.id, 'data-item-id': p.id }, [
        productArtElement(p, 'art-small'),
        el('div', { class: 'cart-info' }, [
          el('a', { href: 'product.html?id=' + encodeURIComponent(p.id), class: 'cart-name' }, p.name),
          el('p', { class: 'card-meta' }, formatCents(p.priceCents) + ' each')
        ]),
        el('div', { class: 'qty-controls' }, [minus, quantity, plus]),
        el('p', { class: 'line-total', 'data-testid': 'cart-line-total-' + p.id }, formatCents(line.lineTotalCents))
      ]));
    });

    const summary = el('div', { class: 'summary' }, [
      el('p', { class: 'summary-row total' }, [
        el('span', {}, 'Product total'),
        el('span', { 'data-testid': 'cart-product-total' }, formatCents(getCartTotalCents()))
      ]),
      el('p', { class: 'small' }, 'Prices include GST. Shipping is chosen at checkout.'),
      el('a', { href: 'checkout.html', class: 'button primary', 'data-testid': 'checkout-button' }, 'Go to checkout')
    ]);

    area.append(list, summary);

    // Put focus back on the same button for the same product, so keyboard users don't get lost.
    if (focusOn) {
      const target = area.querySelector('[data-action="' + focusOn.action + '"][data-id="' + focusOn.id + '"]');
      (target && !target.disabled ? target : heading).focus();
    }
  }

  // One click handler for all plus, minus and Delete buttons.
  area.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const id = button.getAttribute('data-id');
    const action = button.getAttribute('data-action');
    const product = getProductById(id);

    // Tracking: one event per press, for one item, only if the cart really changed.
    if (action === 'plus') {
      if (increaseQuantity(id)) trackAddToCart(product, 1);
    } else {
      if (decreaseQuantity(id)) trackRemoveFromCart(product);
    }

    // Tell screen reader users what changed.
    const line = getCart().find(function (l) { return l.id === id; });
    status.textContent = line
      ? product.name + ': quantity ' + line.quantity + '.'
      : product.name + ' removed from your cart.';

    render({ action: action, id: id });
  });

  render(null);

  // Tracking: the cart was shown. Only once on page load, and only if it has items.
  const startLines = getCartLines();
  if (startLines.length > 0) trackViewCart(startLines);
})();
