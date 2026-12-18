// products.js
// The shop's product data, all in one place.
//
// Prices are whole cents in Australian dollars, GST included.
// So 450 means $4.50. Using whole numbers means totals are never out by a cent.

const CATEGORIES = [
  { id: 'pens', name: 'Pens' },
  { id: 'notebooks', name: 'Notebooks' },
  { id: 'desk_items', name: 'Desk items' }
];

// "art" picks a drawing from product-art.js and "colour" is its main colour.
const PRODUCTS = [
  { id: 'NN-001', name: 'Ridge Ballpoint Pen', category: 'pens', priceCents: 450,
    description: 'A smooth everyday ballpoint with a slim metal clip.', art: 'ballpoint', colour: '#2f5d8a' },
  { id: 'NN-002', name: 'Wattle Gel Pens, 3-pack', category: 'pens', priceCents: 895,
    description: 'Three bright gel pens in red, blue and green.', art: 'gelpack', colour: '#c0504d' },
  { id: 'NN-003', name: 'Inkwell Fountain Pen', category: 'pens', priceCents: 3400,
    description: 'A weighty fountain pen with a fine gold-coloured nib.', art: 'fountain', colour: '#24533f' },
  { id: 'NN-004', name: 'Fineliner Set of 6', category: 'pens', priceCents: 1495,
    description: 'Six fine-tip pens for neat notes and small drawings.', art: 'fineliners', colour: '#1e2a3a' },

  { id: 'NN-005', name: 'Gumleaf A5 Dot Grid Notebook', category: 'notebooks', priceCents: 1695,
    description: 'A hardcover A5 notebook with 160 dotted pages.', art: 'notebook', colour: '#4f7a5a' },
  { id: 'NN-006', name: 'Pocket Lined Notebooks, 2-pack', category: 'notebooks', priceCents: 995,
    description: 'Two small lined notebooks that fit in a back pocket.', art: 'pocket', colour: '#c9862b' },
  { id: 'NN-007', name: 'Saltbush A4 Spiral Sketchbook', category: 'notebooks', priceCents: 1950,
    description: 'Thick blank pages on a spiral that lies flat.', art: 'spiral', colour: '#8a9a8c' },
  { id: 'NN-008', name: 'Week-to-View Desk Planner', category: 'notebooks', priceCents: 2200,
    description: 'An undated planner with one week across each spread.', art: 'planner', colour: '#7a4e6e' },

  { id: 'NN-009', name: 'Bamboo Pen Cup', category: 'desk_items', priceCents: 1295,
    description: 'A sturdy cup to keep pens and pencils upright.', art: 'cup', colour: '#c9a46a' },
  { id: 'NN-010', name: 'Brass Paper Clips, Tin of 50', category: 'desk_items', priceCents: 650,
    description: 'Fifty brass-coloured paper clips in a small tin.', art: 'clips', colour: '#b08a2e' },
  { id: 'NN-011', name: 'Stackable Letter Tray', category: 'desk_items', priceCents: 2795,
    description: 'Three trays that stack to sort papers by the day.', art: 'tray', colour: '#5f8aa6' },
  { id: 'NN-012', name: 'Clamp Desk Lamp', category: 'desk_items', priceCents: 5900,
    description: 'An adjustable lamp that clamps to the edge of a desk.', art: 'lamp', colour: '#d0643a' }
];

// The lists shown on the home page. Each one has its own ID and name.
// "category: null" means the list shows every product.
const PRODUCT_LISTS = [
  { id: 'all_products', name: 'All products', category: null },
  { id: 'pens', name: 'Pens', category: 'pens' },
  { id: 'notebooks', name: 'Notebooks', category: 'notebooks' },
  { id: 'desk_items', name: 'Desk items', category: 'desk_items' }
];

// Find one product by its ID, e.g. getProductById('NN-001'). Returns null if not found.
function getProductById(id) {
  return PRODUCTS.find(function (product) { return product.id === id; }) || null;
}

// Find one list by its ID. Returns null if not found.
function getListById(id) {
  return PRODUCT_LISTS.find(function (list) { return list.id === id; }) || null;
}

// The products that belong in a list, in a fixed order.
function getProductsForList(list) {
  if (!list.category) return PRODUCTS.slice();
  return PRODUCTS.filter(function (product) { return product.category === list.category; });
}

// Turn a category ID into its display name, e.g. 'desk_items' -> 'Desk items'.
function getCategoryName(categoryId) {
  const category = CATEGORIES.find(function (c) { return c.id === categoryId; });
  return category ? category.name : '';
}
