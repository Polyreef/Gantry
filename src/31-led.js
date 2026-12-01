/* ------------------------------------------------------------------ dot-matrix lettering (5x7) */
const LED5 = (() => {
  const a = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~';
  const d = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000070000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0050300000 0808080808 0060600000 2010080402 3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543 007F414100 0204081020 0041417F00 0402010204 4040404040 0001020400 2054545478 7F48444438 3844444420 384444487F 3854545418 087E090102 0C5252523E 7F08040478 00447D4000 2040443D00 7F10284400 00417F4000 7C04180478 7C08040478 3844444438 7C14141408 081414187C 7C08040408 4854545420 043F444020 3C4040207C 1C2040201C 3C4030403C 4428102844 0C5050503C 4464544C44 0008364100 00007F0000 0041360800 1008081008'.split(' ');
  const m = {}; [...a].forEach((c, i) => { m[c] = d[i].match(/../g).map(h => parseInt(h, 16)); });
  Object.assign(m, { 'ı': [0, 0x44, 0x7c, 0x40, 0], 'ß': [0x7e, 0x01, 0x49, 0x4e, 0x30], 'Ł': [0x08, 0x7f, 0x44, 0x42, 0x40], 'ł': [0, 0x48, 0x7f, 0x42, 0], 'Ø': [0x5e, 0x21, 0x5d, 0x42, 0x3d], 'ø': [0x58, 0x24, 0x54, 0x48, 0x34], 'Æ': [0x7e, 0x09, 0x7f, 0x49, 0x41], 'æ': [0x24, 0x54, 0x78, 0x54, 0x58], '°': [0, 0x06, 0x09, 0x09, 0x06], '€': [0x14, 0x3e, 0x55, 0x55, 0x41], '→': [0x08, 0x08, 0x2a, 0x1c, 0x08], '←': [0x08, 0x1c, 0x2a, 0x08, 0x08], '↑': [0x04, 0x02, 0x7f, 0x02, 0x04], '↓': [0x10, 0x20, 0x7f, 0x20, 0x10], '–': [8, 8, 8, 8, 8], '’': [0, 0, 7, 0, 0] });
  return m;
})();
const LED_ACC = { '́': [[3, -2], [2, -1]], '̀': [[1, -2], [2, -1]], '̂': [[2, -2], [1, -1], [3, -1]], '̃': [[1, -2], [2, -1], [3, -2], [0, -1], [4, -2]], '̈': [[1, -2], [3, -2]], '̊': [[2, -3], [1, -2], [3, -2], [2, -1]], '̌': [[1, -2], [3, -2], [2, -1]], '̋': [[1, -2], [0, -1], [4, -2], [3, -1]], '̆': [[0, -2], [4, -2], [1, -1], [2, -1], [3, -1]], '̇': [[2, -2]], '̄': [[1, -2], [2, -2], [3, -2]], '̧': [[2, 7], [1, 8]], '̨': [[3, 7], [4, 8]] };
function ledText(s, narrow) {
  const px = []; let x = 0;
  for (const raw of s) {
    const nf = raw.normalize('NFD'), base = LED5[raw] ? raw : LED5[nf[0]] ? (nf[0] === 'i' && nf.length > 1 ? 'ı' : nf[0]) : '?', cols = LED5[base];
    let a = cols.findIndex(v => v), b = 4; if (a < 0) { x += narrow ? 2 : 3; continue; } while (b > a && !cols[b]) b--; if (/\d/.test(base)) { a = Math.min(a, 1); if (base !== '1') { a = 0; b = 4; } }
    for (let c = a; c <= b; c++) for (let r = 0; r < 7; r++) if (cols[c] >> r & 1) px.push([x + c - a, r]);
    if (!LED5[raw]) for (const m of nf.slice(1)) { const low = /[a-zı]/.test(base) && !/[bdfhklt]/.test(base) ? 2 : 0; for (const [dx, dy] of LED_ACC[m] || []) px.push([x + Math.round(dx - a + (b - a - 4) / 2 + a), dy + (dy < 0 ? low : 0)]); }
    x += b - a + 1 + 1;
  }
  return { px, w: Math.max(0, x - 1) };
}
/* sample a sign or pictogram to an n-by-m lamp grid */
const _ledPic = new Map();
function ledPicture(id, packId, n, m) {
  if (typeof document === 'undefined') return null;
  const key = [id, packId, n, m].join('|'); if (_ledPic.has(key)) return _ledPic.get(key);
  const k = 6, c = document.createElement('canvas'); c.width = n * k; c.height = m * k; const g = c.getContext('2d', { willReadFrequently: true });
  let nodes, w, hh, sign = false; const cat = catalogGet(id);
  if (cat) { const d = buildSmart(catParams(cat, packId)); nodes = d.nodes; w = d.w; hh = d.h; sign = true; } else if (SYM[id]) { nodes = symDL(id, { size: 100, fg: '#ffffff', bg: '#000000' }); w = hh = 100; } else return null;
  const s = Math.min(n * k / w, m * k / hh) * .98; g.translate((n * k - w * s) / 2, (m * k - hh * s) / 2); g.scale(s, s);
  dlCanvas(g, nodes, sign ? col => { const l = lum(col); return l > .75 ? '#000' : l < .06 ? '#fff' : col; } : null);
  const im = g.getImageData(0, 0, n * k, m * k).data, out = [];
  for (let y = 0; y < m; y++) { const row = []; for (let x = 0; x < n; x++) { let r = 0, gg = 0, b = 0, on = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const q = ((y * k + j) * n * k + x * k + i) * 4, a = im[q + 3] / 255; const R = im[q] * a, Gq = im[q + 1] * a, B = im[q + 2] * a; if (R + Gq + B > 90) { on++; r += R; gg += Gq; b += B; } } if (on > k * k * .46) { r /= on; gg /= on; b /= on; row.push(r > 110 && gg < 80 && b < 90 ? LED_COL.red : r > 170 && gg > 110 && b < 90 ? LED_COL.amber : b > r + 60 ? LED_COL.blue : gg > r + 50 ? LED_COL.green : '#ffffff'); } else row.push(null); } out.push(row); }
  _ledPic.set(key, out); return out;
}
