// page-product.js
// One product, with a quantity picker (starts at 1) and an Add to cart button.
// The address says which product, e.g. product.html?id=NN-001&list=pens

(function () {
  const PICKER_MAX = 10;
  const product = getProductById(getQueryParam('id'));
  const list = getListById(getQueryParam('list')) || PRODUCT_LISTS[0];

  // The back link returns to the list the shopper came from.
  const back = document.getElementById('back-link');
  back.href = 'index.html?list=' + list.id;
  back.textContent = '← Back to ' + list.name;

  if (!product) {
    document.getElementById('product-missing').hidden = false;
    return;
  }

  document.title = product.name + ' | Numbat and Nib';
  const area = document.getElementById('product-area');
  area.hidden = false;
  area.setAttribute('data-item-id', product.id);
  document.getElementById('product-art').appendChild(productArtElement(product, 'art-large'));
  document.getElementById('product-name').textContent = product.name;
  document.getElementById('product-category').textContent = getCategoryName(product.category);
  document.getElementById('product-price').textContent = formatCents(product.priceCents);
  document.getElementById('product-description').textContent = product.description;

  // Tracking: a real product page was shown (never on "Product not found").
  trackViewItem(product);

  // --- Quantity picker ---
  const input = document.getElementById('qty-input');
  const minus = document.getElementById('qty-decrease');
  const plus = document.getElementById('qty-increase');
  const message = document.getElementById('add-message');

  // Keep the number between 1 and PICKER_MAX, and grey out buttons at the ends.
  function setQuantity(n) {
    const safe = Math.min(PICKER_MAX, Math.max(1, Math.round(Number(n)) || 1));
    input.value = String(safe);
    minus.disabled = safe <= 1;
    plus.disabled = safe >= PICKER_MAX;
    return safe;
  }

  minus.addEventListener('click', function () { setQuantity(Number(input.value) - 1); });
  plus.addEventListener('click', function () { setQuantity(Number(input.value) + 1); });
  input.addEventListener('change', function () { setQuantity(input.value); });
  setQuantity(1);

  // --- Add to cart ---
  document.getElementById('add-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const quantity = setQuantity(input.value);
    message.replaceChildren();
    if (addToCart(product.id, quantity)) {
      trackAddToCart(product, quantity); // only after the add worked
      message.className = 'message success';
      message.append(
        'Added ' + quantity + ' × ' + product.name + ' to your cart. ',
        el('a', { href: 'cart.html', 'data-testid': 'go-to-cart' }, 'View cart')
      );
    } else {
      message.className = 'message error';
      message.textContent = 'You can have at most ' + MAX_QUANTITY + ' of one product in your cart.';
    }
  });
})();
