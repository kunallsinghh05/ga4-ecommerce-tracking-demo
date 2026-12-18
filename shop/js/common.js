// common.js
// Small helpers used on every page.

// Show whole cents as a price, e.g. 1295 -> "$12.95".
// Only whole-number maths is used, so there are no rounding surprises.
function formatCents(cents) {
  return '$' + centsToDecimal(cents);
}

// Show whole cents as a plain number, e.g. 1295 -> "12.95". Used in the CSV file.
function centsToDecimal(cents) {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(cents);
  const dollars = Math.floor(absolute / 100);
  const remainder = String(absolute % 100).padStart(2, '0');
  return sign + dollars + '.' + remainder;
}

// Read a saved value from the browser's localStorage.
// If nothing is saved, or storage is blocked (e.g. some private windows), use the fallback.
function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

// Save a value to localStorage. Returns true if it worked.
function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

// Read a value from the page address, e.g. "id" from product.html?id=NN-001.
function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// Build an HTML element without using innerHTML.
// Example: el('p', { class: 'price' }, '$4.50') makes <p class="price">$4.50</p>.
function el(tag, attributes, children) {
  const node = document.createElement(tag);
  Object.keys(attributes || {}).forEach(function (name) {
    const value = attributes[name];
    if (value === false || value === null || value === undefined) return;
    node.setAttribute(name, value === true ? '' : value);
  });
  [].concat(children === undefined ? [] : children).forEach(function (child) {
    if (child === null || child === undefined) return;
    node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  });
  return node;
}
