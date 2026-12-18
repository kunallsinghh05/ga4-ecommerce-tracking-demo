// product-art.js
// Simple drawn pictures for each product, made from SVG shapes. No photos.
// Every drawing fits a 200 x 150 box. "c" is the product's main colour.

const INK = '#1e2a3a';
const PAPER = '#fbf7ef';

const ART_SHAPES = {
  ballpoint: function (c) {
    return '<g transform="rotate(-25 100 75)">' +
      '<rect x="35" y="66" width="115" height="18" rx="9" fill="' + c + '"/>' +
      '<path d="M150 68 L174 75 L150 82 Z" fill="#d9c9a3"/>' +
      '<rect x="48" y="59" width="48" height="5" rx="2.5" fill="#b8bec6"/></g>';
  },
  gelpack: function () {
    return ['#c0504d', '#2f5d8a', '#4f7a5a'].map(function (colour, i) {
      const x = 62 + i * 30;
      return '<rect x="' + x + '" y="20" width="16" height="86" rx="8" fill="' + colour + '"/>' +
        '<path d="M' + x + ' 102 L' + (x + 8) + ' 128 L' + (x + 16) + ' 102 Z" fill="#d9c9a3"/>' +
        '<rect x="' + (x + 4) + '" y="26" width="5" height="30" rx="2.5" fill="#fff" opacity=".4"/>';
    }).join('');
  },
  fountain: function (c) {
    return '<g transform="rotate(-25 100 75)">' +
      '<rect x="28" y="63" width="92" height="24" rx="12" fill="' + c + '"/>' +
      '<rect x="112" y="61" width="10" height="28" rx="3" fill="#c9a24a"/>' +
      '<path d="M122 65 L164 75 L122 85 Z" fill="#c9a24a"/>' +
      '<path d="M131 75 L160 75" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<circle cx="131" cy="75" r="2.5" fill="' + INK + '"/></g>';
  },
  fineliners: function () {
    return ['#1e2a3a', '#c0504d', '#2f5d8a', '#4f7a5a', '#c9862b', '#7a4e6e'].map(function (colour, i) {
      const x = 47 + i * 19;
      return '<rect x="' + x + '" y="28" width="11" height="82" rx="3" fill="#e9e4d8" stroke="#cfc6b2"/>' +
        '<rect x="' + x + '" y="28" width="11" height="24" rx="3" fill="' + colour + '"/>' +
        '<rect x="' + (x + 4) + '" y="110" width="3" height="14" fill="' + colour + '"/>';
    }).join('');
  },
  notebook: function (c) {
    return '<rect x="58" y="16" width="84" height="118" rx="6" fill="' + c + '"/>' +
      '<rect x="58" y="16" width="12" height="118" rx="4" fill="' + INK + '" opacity=".2"/>' +
      '<rect x="126" y="16" width="5" height="118" fill="' + INK + '" opacity=".6"/>' +
      '<rect x="82" y="42" width="38" height="20" rx="3" fill="' + PAPER + '"/>';
  },
  pocket: function (c) {
    return '<rect x="50" y="32" width="62" height="92" rx="5" fill="' + INK + '"/>' +
      '<rect x="88" y="24" width="62" height="92" rx="5" fill="' + c + '"/>' +
      '<rect x="100" y="40" width="38" height="4" rx="2" fill="' + PAPER + '"/>' +
      '<rect x="100" y="50" width="26" height="4" rx="2" fill="' + PAPER + '"/>';
  },
  spiral: function (c) {
    let rings = '';
    for (let i = 0; i < 10; i++) {
      rings += '<circle cx="' + (46 + i * 12) + '" cy="32" r="5" fill="none" stroke="#555" stroke-width="2.5"/>';
    }
    return '<rect x="34" y="30" width="132" height="100" rx="5" fill="' + c + '"/>' +
      '<path d="M60 105 C80 70 105 120 140 80" fill="none" stroke="' + PAPER + '" stroke-width="4" stroke-linecap="round"/>' +
      rings;
  },
  planner: function (c) {
    let lines = '';
    for (let i = 1; i < 7; i++) {
      const x = Math.round(40 + i * 120 / 7);
      lines += '<line x1="' + x + '" y1="44" x2="' + x + '" y2="126" stroke="#d6cfbf" stroke-width="2"/>';
    }
    return '<rect x="40" y="22" width="120" height="106" rx="5" fill="#fff" stroke="' + c + '" stroke-width="4"/>' +
      '<rect x="40" y="22" width="120" height="22" rx="4" fill="' + c + '"/>' + lines;
  },
  cup: function (c) {
    return '<rect x="80" y="18" width="8" height="56" rx="3" fill="#2f5d8a" transform="rotate(-10 84 46)"/>' +
      '<rect x="98" y="10" width="8" height="60" rx="3" fill="#c0504d"/>' +
      '<rect x="114" y="20" width="8" height="54" rx="3" fill="' + INK + '" transform="rotate(10 118 47)"/>' +
      '<path d="M62 60 L138 60 L130 132 L70 132 Z" fill="' + c + '"/>' +
      '<path d="M66 84 L134 84 M68 108 L132 108" stroke="' + INK + '" stroke-width="2" opacity=".25"/>';
  },
  clips: function (c) {
    const clip = 'M0 0 H34 A9 9 0 0 1 34 18 H6 A6 6 0 0 1 6 6 H30';
    return '<circle cx="100" cy="75" r="56" fill="#e4ded0" stroke="' + c + '" stroke-width="6"/>' +
      '<path d="' + clip + '" fill="none" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round" transform="translate(66 46) rotate(12)"/>' +
      '<path d="' + clip + '" fill="none" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round" transform="translate(92 74) rotate(-18)"/>' +
      '<path d="' + clip + '" fill="none" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round" transform="translate(70 96) rotate(4)"/>';
  },
  tray: function (c) {
    let tiers = '';
    for (let i = 0; i < 3; i++) {
      const y = 36 + i * 30;
      tiers += '<path d="M48 ' + y + ' L152 ' + y + ' L164 ' + (y + 20) + ' L36 ' + (y + 20) + ' Z" fill="' + c + '" opacity="' + (1 - i * 0.2) + '"/>';
    }
    return '<path d="M44 46 V122 M156 46 V122" stroke="' + INK + '" stroke-width="4"/>' + tiers;
  },
  lamp: function (c) {
    return '<path d="M128 70 L104 136 L168 136 L148 64 Z" fill="#f6e3bf" opacity=".6"/>' +
      '<ellipse cx="64" cy="130" rx="34" ry="8" fill="' + INK + '"/>' +
      '<path d="M64 126 L90 72 L130 48" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="90" cy="72" r="6" fill="' + INK + '"/>' +
      '<path d="M116 38 L156 28 L166 62 L130 72 Z" fill="' + c + '"/>';
  }
};

// Make a box holding a product's picture. The picture is decorative,
// because the product name is always shown next to it.
function productArtElement(product, className) {
  const box = document.createElement('div');
  box.className = 'art ' + (className || '');
  const draw = ART_SHAPES[product.art] || ART_SHAPES.notebook;
  box.innerHTML = '<svg viewBox="0 0 200 150" aria-hidden="true" focusable="false">' + draw(product.colour) + '</svg>';
  return box;
}
