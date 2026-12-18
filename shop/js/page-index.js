// page-index.js
// The home page. Shows one product list at a time: all products, or one category.
// The list comes from the address, e.g. index.html?list=pens

(function () {
  const list = getListById(getQueryParam('list')) || PRODUCT_LISTS[0];
  const products = getProductsForList(list);

  // Tabs to switch between lists. The current one is marked with aria-current.
  const tabs = document.getElementById('list-tabs');
  PRODUCT_LISTS.forEach(function (l) {
    const link = el('a', {
      href: 'index.html?list=' + l.id,
      class: 'tab',
      'data-testid': 'list-tab-' + l.id,
      'aria-current': l.id === list.id ? 'page' : false
    }, l.name);
    tabs.appendChild(el('li', {}, link));
  });

  document.getElementById('list-name').textContent = list.name;
  document.getElementById('list-count').textContent =
    products.length + (products.length === 1 ? ' product' : ' products');
  if (list.category) document.title = list.name + ' | Numbat and Nib';

  // One card per product. The grid also records which list it shows.
  const grid = document.getElementById('product-grid');
  grid.setAttribute('data-list-id', list.id);
  grid.setAttribute('data-list-name', list.name);

  products.forEach(function (product, index) {
    const link = el('a', {
      href: 'product.html?id=' + encodeURIComponent(product.id) + '&list=' + list.id,
      class: 'card-link',
      'data-testid': 'product-link-' + product.id,
      'data-item-id': product.id,
      'data-index': index
    }, [productArtElement(product), el('span', { class: 'card-name' }, product.name)]);

    grid.appendChild(el('li', { class: 'card', 'data-testid': 'product-card-' + product.id, 'data-item-id': product.id }, [
      link,
      el('p', { class: 'card-meta' }, getCategoryName(product.category)),
      el('p', { class: 'price', 'data-testid': 'product-price-' + product.id }, formatCents(product.priceCents))
    ]));
  });

  // Tracking: the list was shown, with every product on the page.
  trackViewItemList(list, products);

  // Tracking: a product in the list was clicked.
  grid.addEventListener('click', function (event) {
    const link = event.target.closest('a[data-item-id]');
    if (!link) return;
    trackSelectItem(list, getProductById(link.getAttribute('data-item-id')));
  });
})();
