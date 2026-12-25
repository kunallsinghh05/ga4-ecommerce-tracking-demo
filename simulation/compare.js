// compare.js
// Compares visits.csv and orders.csv with the tables in PLAN.md and prints any differences.
// Run from the top folder: node simulation/compare.js
const fs = require('fs');
const dir = process.argv[2] || __dirname;   // defaults to the simulation/ folder
const NAMES = {
  'Ridge Ballpoint Pen': 'NN-001', 'Wattle Gel Pens, 3-pack': 'NN-002', 'Inkwell Fountain Pen': 'NN-003',
  'Fineliner Set of 6': 'NN-004', 'Gumleaf A5 Dot Grid Notebook': 'NN-005', 'Pocket Lined Notebooks, 2-pack': 'NN-006',
  'Saltbush A4 Spiral Sketchbook': 'NN-007', 'Week-to-View Desk Planner': 'NN-008', 'Bamboo Pen Cup': 'NN-009',
  'Brass Paper Clips, Tin of 50': 'NN-010', 'Stackable Letter Tray': 'NN-011', 'Clamp Desk Lamp': 'NN-012'
};

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  const [h, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}

// ---- Expected, from PLAN.md ----
const plan = fs.readFileSync(dir + '/PLAN.md', 'utf8');
const expected = {};
for (let n = 1; n <= 7; n++) expected['G1-' + n] = { kind: 'view', product: 'NN-011' };
const cellsOf = (line) => line.split('|').slice(1, -1).map((s) => s.trim());
for (const line of plan.split('\n')) {
  const c = cellsOf(line);
  if (/^G2-\d$/.test(c[0] || '')) {
    const shipping = (c[2].match(/Standard|Express/) || [''])[0].toLowerCase();
    const stop = c[2].startsWith('Cart') ? 'cart' : c[2].startsWith('Checkout') ? 'checkout' : 'shipping';
    expected[c[0]] = { kind: stop, items: c[1].replace(/ × /g, 'x'), shipping };
  }
  if (/^G[34]-\d$/.test(c[0] || '')) {
    expected[c[0]] = { kind: 'purchase', items: c[1].replace(/ × /g, 'x').replace(/, /g, ' '),
      shipping: c[2], payment: c[3], productTotal: c[4], shippingCharge: c[5] };
  }
}

const diffs = [];
const visits = parseCsv(fs.readFileSync(dir + '/visits.csv', 'utf8'));
const orders = parseCsv(fs.readFileSync(dir + '/orders.csv', 'utf8'));

// ---- visits.csv ----
const ids = Object.keys(expected);
if (visits.length !== ids.length) diffs.push(`visits.csv has ${visits.length} rows, plan has ${ids.length}`);
visits.forEach((v, i) => {
  if (v.visit !== ids[i]) diffs.push(`row ${i + 1}: visit ${v.visit}, plan order expects ${ids[i]}`);
  const e = expected[v.visit];
  if (!e) return diffs.push(`${v.visit}: not in plan`);
  if (v.status !== 'ok') diffs.push(`${v.visit}: status ${v.status} (${v.outcome})`);
  if (v.campaign !== 'sim_20261225') diffs.push(`${v.visit}: campaign ${v.campaign}`);
  if (String(v.group) !== v.visit[1]) diffs.push(`${v.visit}: group ${v.group}`);
  if (!v.start_melbourne.startsWith('2026-12-25') || !v.end_melbourne.startsWith('2026-12-25')) diffs.push(`${v.visit}: not on 25 Dec Melbourne`);
  const want = {
    view: `viewed ${e.product}, left`,
    cart: `added ${e.items}, left at cart`,
    checkout: `added ${e.items}, left after checkout opened`,
    shipping: `added ${e.items}, left after shipping (${e.shipping})`,
    purchase: e.kind === 'purchase' && `ordered ${e.items}, ${e.shipping.toLowerCase()}, demo_${e.payment.split(' ')[1]?.toLowerCase()}`
  }[e.kind];
  if (v.outcome !== want) diffs.push(`${v.visit}: outcome "${v.outcome}", plan "${want}"`);
  if ((e.kind === 'purchase') !== !!v.order_number) diffs.push(`${v.visit}: order_number "${v.order_number}" unexpected`);
});

// ---- orders.csv ----
const buyers = ids.filter((id) => expected[id].kind === 'purchase');
if (orders.length !== buyers.length) diffs.push(`orders.csv has ${orders.length} rows, plan has ${buyers.length}`);
const seen = new Set();
for (const o of orders) {
  const e = expected[o.visit];
  if (seen.has(o.order_number)) diffs.push(`${o.order_number} appears twice`);
  seen.add(o.order_number);
  if (!e || e.kind !== 'purchase') { diffs.push(`${o.visit}: order but plan has no purchase`); continue; }
  const v = visits.find((x) => x.visit === o.visit);
  if (!v || v.order_number !== o.order_number) diffs.push(`${o.visit}: order number differs between files`);
  const items = o.items.split(/(?<=× \d+), /).map((s) => {
    const m = s.match(/^(.*) × (\d+)$/); return `${NAMES[m[1]] || '?' + m[1]}x${m[2]}`;
  });
  const sortJoin = (a) => a.slice().sort().join(' ');
  if (sortJoin(items) !== sortJoin(e.items.split(' '))) diffs.push(`${o.visit}: items ${items.join(' ')}, plan ${e.items}`);
  if (items.some((x) => x.startsWith('NN-011'))) diffs.push(`${o.visit}: contains NN-011`);
  for (const [k, col] of [['shipping', 'shipping_option'], ['payment', 'payment_type'], ['productTotal', 'product_total'], ['shippingCharge', 'shipping_charge']]) {
    if (o[col] !== e[k]) diffs.push(`${o.visit}: ${col} ${o[col]}, plan ${e[k]}`);
  }
  const toC = (s) => Math.round(parseFloat(s.slice(1)) * 100);
  if (toC(o.grand_total) !== toC(e.productTotal) + toC(e.shippingCharge)) diffs.push(`${o.visit}: grand total ${o.grand_total}`);
}

// ---- Totals ----
const ok = visits.filter((v) => v.status === 'ok');
const reach = (kinds) => ok.filter((v) => kinds.includes(expected[v.visit]?.kind)).length;
const totals = {
  'NN-011 view_item': ok.filter((v) => v.outcome.startsWith('viewed NN-011')).length,
  'NN-011 purchased': orders.filter((o) => o.items.includes('Stackable Letter Tray')).length,
  view_cart: reach(['cart', 'checkout', 'shipping', 'purchase']),
  begin_checkout: reach(['checkout', 'shipping', 'purchase']),
  add_shipping_info: reach(['shipping', 'purchase']),
  add_payment_info: reach(['purchase']),
  purchase: orders.length,
  'shipping Standard': ok.filter((v) => /left after shipping \(standard\)|, standard,/.test(v.outcome)).length,
  'shipping Express': ok.filter((v) => /left after shipping \(express\)|, express,/.test(v.outcome)).length,
  'Demo wallet': orders.filter((o) => o.payment_type === 'Demo wallet').length,
  'Demo invoice': orders.filter((o) => o.payment_type === 'Demo invoice').length,
  'product revenue': '$' + (orders.reduce((s, o) => s + Math.round(parseFloat(o.product_total.slice(1)) * 100), 0) / 100).toFixed(2),
  shipping: '$' + (orders.reduce((s, o) => s + Math.round(parseFloat(o.shipping_charge.slice(1)) * 100), 0) / 100).toFixed(2)
};
const want = { 'NN-011 view_item': 7, 'NN-011 purchased': 0, view_cart: 21, begin_checkout: 18, add_shipping_info: 16,
  add_payment_info: 14, purchase: 14, 'shipping Standard': 10, 'shipping Express': 6, 'Demo wallet': 8, 'Demo invoice': 6,
  'product revenue': '$507.30', shipping: '$127.30' };
for (const k of Object.keys(want)) {
  console.log(`${k.padEnd(20)} plan ${String(want[k]).padStart(8)}  files ${String(totals[k]).padStart(8)}  ${want[k] === totals[k] ? 'same' : 'DIFFERENT'}`);
  if (want[k] !== totals[k]) diffs.push(`total ${k}: ${totals[k]}, plan ${want[k]}`);
}
console.log(`\nFirst start ${visits[0]?.start_melbourne}, last end ${visits.at(-1)?.end_melbourne}`);
console.log(diffs.length ? `\n${diffs.length} differences:\n- ` + diffs.join('\n- ') : '\nNo differences.');
