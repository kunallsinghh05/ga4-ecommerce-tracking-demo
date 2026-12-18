// cart.js
// The shopping cart, saved in the browser's localStorage.
//
// The saved cart is a list like: [{ id: 'NN-001', quantity: 2 }]
// Prices are never saved in the cart. They always come from products.js.

const CART_KEY = 'nn_cart';
const MAX_QUANTITY = 99; // most of one product allowed in the cart

// Read the cart, keeping only lines for real products with a sensible quantity.
function getCart() {
  const saved = readStorage(CART_KEY, []);
  if (!Array.isArray(saved)) return [];
  return saved.filter(function (line) {
    return line && getProductById(line.id) &&
      Number.isInteger(line.quantity) && line.quantity >= 1 && line.quantity <= MAX_QUANTITY;
  });
}

// Save the cart and refresh the number shown in the header.
function saveCart(cart) {
  writeStorage(CART_KEY, cart);
  updateCartCount();
}

// Add a quantity of one product. Returns false if it would go over MAX_QUANTITY.
function addToCart(productId, quantity) {
  if (!getProductById(productId) || !Number.isInteger(quantity) || quantity < 1) return false;
  const cart = getCart();
  const line = cart.find(function (l) { return l.id === productId; });
  const newQuantity = (line ? line.quantity : 0) + quantity;
  if (newQuantity > MAX_QUANTITY) return false;
  if (line) {
    line.quantity = newQuantity;
  } else {
    cart.push({ id: productId, quantity: quantity });
  }
  saveCart(cart);
  return true;
}

// The plus button: add exactly one.
function increaseQuantity(productId) {
  return addToCart(productId, 1);
}

// The minus button: take away exactly one.
// At quantity 1 this removes the line (the "Delete" button), so a quantity of 0 is never shown.
function decreaseQuantity(productId) {
  const cart = getCart();
  const line = cart.find(function (l) { return l.id === productId; });
  if (!line) return false;
  if (line.quantity > 1) {
    line.quantity -= 1;
    saveCart(cart);
  } else {
    saveCart(cart.filter(function (l) { return l.id !== productId; }));
  }
  return true;
}

// The cart with full product details and a line total for each line (in cents).
function getCartLines() {
  return getCart().map(function (line) {
    const product = getProductById(line.id);
    return { product: product, quantity: line.quantity, lineTotalCents: product.priceCents * line.quantity };
  });
}

// Product total for the whole cart, in cents. Shipping is not included.
function getCartTotalCents() {
  return getCartLines().reduce(function (sum, line) { return sum + line.lineTotalCents; }, 0);
}

// Total number of items, e.g. 2 pens + 1 notebook = 3.
function getCartItemCount() {
  return getCart().reduce(function (sum, line) { return sum + line.quantity; }, 0);
}

// Empty the cart (used after an order is placed).
function clearCart() {
  saveCart([]);
}

// Show the item count in the header's cart link.
function updateCartCount() {
  const badge = document.querySelector('[data-testid="cart-count"]');
  if (badge) badge.textContent = String(getCartItemCount());
}

updateCartCount();
