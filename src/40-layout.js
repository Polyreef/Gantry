/* ------------------------------------------------------------------ layout boxes
   Small box model used by all builders. Leaves carry ready-made display nodes;
   rows and columns measure, then place. Sizes are millimetres. */
const put = (nodes, x, y, out) => { const t = M.t(x, y); for (const n of nodes) out.push({ ...n, m: n.m ? M.mul(t, n.m) : t }); };
const nDL = (nodes, w, hh, o) => ({ t: 'dl', nodes, w, h: hh, ...o });
const nText = (str, o) => { const q = textDL(str, { ...o, x: 0, y: 0 }); return { t: 'dl', nodes: q.nodes, w: q.w, h: o.H, base: true, str }; };
const _symInk = new Map();
function symInk(id) { let b = _symInk.get(id); if (!b) { b = dlBounds(symDL(id, { size: 100 })); _symInk.set(id, b); } return b; }
const nSym = (id, size, o = {}) => {
  if (!SYM[id]) return nDL([], 0, size);
  const b = symInk(id), k = size / 100, x0 = o.flip ? 100 - b[2] : b[0], w = (b[2] - b[0]) * k;
  return nDL(symDL(id, { size, fg: o.fg, bg: o.bg, flip: o.flip, x: -x0 * k, y: 0 }), w, size);
};
const nArrow = (kind, size, o) => { const a = arrowDL(kind, size, o); return nDL(a.nodes, a.w, a.h); };
const nShield = (kind, text, hh, o) => { const a = shieldDL(kind, text, hh, o); return nDL(a.nodes, a.w, a.h); };
const nFlex = (w = 0) => ({ t: 'flex', w, h: 0 });
const nRule = (th, color) => ({ t: 'rule', w: 0, h: th, color });
const nVRule = (th, color) => ({ t: 'rule', w: th, h: 0, color });
function nRow(kids, o = {}) {
  kids = kids.filter(Boolean); let w = 0, hh = o.h || 0, first = true;
  for (const k of kids) { if (!first) w += k.gb != null ? k.gb : (o.gap || 0); first = false; w += k.w; hh = Math.max(hh, k.over ? k.h - k.over : k.h); }
  return { t: 'row', kids, w, gap: 0, align: 'middle', ...o, h: hh };
}
function nCol(kids, o = {}) {
  kids = kids.filter(Boolean); let w = 0, hh = 0, first = true;
  for (const k of kids) { if (!first) hh += k.gb != null ? k.gb : (o.gap || 0); first = false; hh += k.h; w = Math.max(w, k.w); }
  return { t: 'col', kids, w, h: hh, gap: 0, align: 'left', ...o };
}
function nBox(child, o = {}) {
  const p = o.pad || [0, 0, 0, 0];
  return { t: 'box', child, pad: p, ax: 'stretch', ay: 'middle', ...o, w: Math.max(o.minW || 0, child.w + p[1] + p[3]), h: Math.max(o.minH || 0, child.h + p[0] + p[2]) };
}
function place(n, x, y, w, hh, out) {
  if (n.t === 'clip') { const c = []; place(n.child, x, y, w, hh, c); out.push({ k: 'g', c, clip: rectD(x, y, w, hh, n.r) }); return; }
  let tgt = out;
  if (n.ref) { tgt = []; out.push({ k: 'g', c: tgt, ref: n.ref, hit: [x, y, w, hh] }); }
  if (n.t === 'dl') { if (n.ref2) { const q = []; put(n.nodes, x, y + (hh - n.h) / 2, q); tgt.push({ k: 'g', c: q, ref: n.ref2, hit: [x, y, n.w, hh] }); } else put(n.nodes, x, y + (hh - n.h) / 2, tgt); }
  else if (n.t === 'rule') { if (n.color) tgt.push(P(rectD(x, y, w, hh), n.color)); }
  else if (n.t === 'row') {
    const fl = n.kids.filter(k => k.t === 'flex').length; let extra = Math.max(0, w - n.w), cx = x, add = 0;
    if (!fl && extra) { if (n.justify === 'center') cx += extra / 2; else if (n.justify === 'right') cx += extra; else if (n.justify === 'around') { add = extra / n.kids.length; cx += add / 2; } else if (n.justify === 'fill') add = 0; }
    let first = true; const share = n.justify === 'fill' && !fl && n.kids.length ? extra / n.kids.filter(k => k.t !== 'rule').length : 0;
    for (const k of n.kids) {
      if (!first) cx += (k.gb != null ? k.gb : n.gap) + add; first = false;
      const kw = k.w + (k.t === 'flex' ? extra / fl : 0) + (k.t !== 'rule' ? share : 0);
      const kh = n.align === 'stretch' || k.t === 'rule' ? hh : k.h;
      let ky = y;
      if (n.align === 'middle' && k.t !== 'rule') ky = k.base && n.baseH ? y + hh / 2 + n.baseH / 2 - k.h : y + (hh - kh) / 2;
      else if (n.align === 'bottom') ky = y + hh - kh;
      place(k, cx, ky, kw, kh, tgt); cx += kw;
    }
  } else if (n.t === 'col') {
    let cy = y, first = true; const grow = n.kids.filter(k => k.grow).length, extra = Math.max(0, hh - n.h);
    if (!grow && extra && n.ay === 'middle') cy += extra / 2;
    for (const k of n.kids) {
      if (!first) cy += k.gb != null ? k.gb : n.gap; first = false;
      const kh = k.h + (k.grow ? extra / grow : 0), al = k.al || n.align;
      const full = al === 'stretch' || k.t === 'rule' || k.full;
      const kw = full ? w : k.w, kx = full || al === 'left' ? x : al === 'right' ? x + w - kw : x + (w - kw) / 2;
      place(k, kx, cy, kw, kh, tgt); cy += kh;
    }
  } else if (n.t === 'box') {
    const [a, b, c, d] = n.pad; if (n.draw) n.draw(x, y, w, hh, tgt);
    const iw = w - b - d, ih = hh - a - c, ch = n.child;
    const cw = n.ax === 'stretch' ? iw : ch.w, cx = n.ax === 'center' ? x + d + (iw - cw) / 2 : n.ax === 'right' ? x + d + iw - cw : x + d;
    const chh = n.ay === 'stretch' ? ih : ch.h, cy = n.ay === 'middle' ? y + a + (ih - chh) / 2 : n.ay === 'bottom' ? y + a + ih - chh : y + a;
    place(ch, cx, cy, cw, chh, tgt); if (n.over_) n.over_(x, y, w, hh, tgt);
  }
}
const layout = n => { const out = []; place(n, 0, 0, n.w, n.h, out); return { w: n.w, h: n.h, nodes: out }; };

/* plate outline with rim and border; r may be number or [tl,tr,br,bl] */
function plateNodes(x, y, w, hh, o) {
  const out = [], bw = o.bw || 0, i = o.inset || 0, R = k => Array.isArray(o.r) ? o.r.map(v => Math.max(0, v ? v - k : 0)) : Math.max(0, (o.r || 0) - k);
  if (bw && !i) { out.push(P(rectD(x, y, w, hh, R(0)), o.bc)); out.push(P(rectD(x + bw, y + bw, w - 2 * bw, hh - 2 * bw, R(bw)), o.bg)); }
  else { out.push(P(rectD(x, y, w, hh, R(0)), o.bg)); if (bw) out.push(P(rectD(x + i, y + i, w - 2 * i, hh - 2 * i, R(i)) + rectD(x + i + bw, y + i + bw, w - 2 * (i + bw), hh - 2 * (i + bw), R(i + bw)), o.bc, { er: 1 })); }
  return out;
}

/* ------------------------------------------------------------------ line markup
   [A3] route shield   {airport} pictogram   {airport!} boxed   {up} arrow   {sign:id} sign
   <motorway: text> colour patch   |  push right   ~small~   *heavy*   _italic_   \ escape */
const FRAC = { '1/2': '½', '1/4': '¼', '3/4': '¾', '1/3': '⅓', '2/3': '⅔', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞' };
const ARROW_TOK = { '^': 'up', 'v': 'down', '>': 'right', '<': 'left', ...Object.fromEntries(ARROWS.map(a => [a[0], a[0]])) };
function tokenize(s) {
  const out = []; let buf = '', i = 0, st = { small: 0, heavy: 0, it: 0 };
  const flush = () => { if (buf) { out.push({ k: 'text', t: buf, ...st }); buf = ''; } };
  while (i < s.length) {
    const c = s[i];
    if (c === '\\' && i + 1 < s.length) { buf += s[i + 1]; i += 2; continue; }
    if (c === '[') { const j = s.indexOf(']', i); if (j > 0) { flush(); out.push({ k: 'shield', t: s.slice(i + 1, j) }); i = j + 1; continue; } }
    if (c === '{' && s[i + 1] === '{') { const j = s.indexOf('}}', i); if (j > 0) { buf += s.slice(i, j + 2); i = j + 2; continue; } }
    if (c === '{') { const j = s.indexOf('}', i); if (j > 0) { flush(); out.push({ k: 'sym', t: s.slice(i + 1, j).trim() }); i = j + 1; continue; } }
    if (c === '<') {
      const m = s.slice(i).match(/^<([\w#]+)\s*:/);
      if (m) { let d = 1, j = i + 1; while (j < s.length && d) { if (s[j] === '<' && /^<[\w#]+\s*:/.test(s.slice(j))) d++; else if (s[j] === '>') d--; j++; } flush(); out.push({ k: 'patch', cls: m[1], t: s.slice(i + m[0].length, d ? j : j - 1).trim() }); i = j; continue; }
    }
    if (c === '|') { flush(); out.push({ k: 'tab' }); i++; continue; }
    if (c === '~' || c === '*' || c === '_') { flush(); const key = c === '~' ? 'small' : c === '*' ? 'heavy' : 'it'; st = { ...st, [key]: st[key] ? 0 : 1 }; i++; continue; }
    buf += c; i++;
  }
  flush(); return out;
}
/* plain text of a markup line (for names, checks, word counts) */
const plainLine = s => tokenize(s).map(t => t.k === 'text' ? t.t : t.k === 'patch' ? plainLine(t.t) : t.k === 'shield' ? t.t.replace(/^[a-z][\w-]*:/, '').replace(/\s+/g, '') : ' ').join(' ').replace(/\s+/g, ' ').trim();
/* capitals, but leave units after a number alone */
const upperKeep = s => s.split(/(\d[\d.,]*\s*(?:km|m|t|h|min)\b)/).map((x, i) => i % 2 ? x : x.toLocaleUpperCase()).join('');
function lineNode(str, c) {
  const H = c.H, kids = []; let sp = false;
  const gapFor = () => kids.length ? (sp ? H * .5 : H * .2) : 0;
  const push = n => { n.gb = kids.length ? (n.t === 'flex' ? H * .3 : kids[kids.length - 1].t === 'flex' ? H * .9 : gapFor()) : 0; kids.push(n); sp = false; };
  for (const q of tokenize(str)) {
    if (q.k === 'text') {
      let t = q.t; if (c.frac) t = t.replace(/(^|[\s])(\d\/\d)(?=\s|$)/g, (m, a, f) => FRAC[f] ? (a && /\d\s$/.test(t.slice(0, t.indexOf(m)) + a) ? ' ' : a) + FRAC[f] : m);
      if (/^\s/.test(t)) sp = true;
      const core = t.trim(); const tail = /\s$/.test(t);
      if (core) push(nText(c.upper && !q.it ? upperKeep(core) : core, { font: q.heavy ? c.heavy : c.font, H: q.small ? H * .7 : H, color: c.fg, it: !!q.it || c.it, track: c.track || 0, sx: c.sx || 1 }));
      if (tail) sp = true;
    } else if (q.k === 'shield') {
      const [kind, t] = guessShield(c.pack, q.t.trim()); const s = SHIELDS[kind], n = nShield(kind, t, H * s.k * (c.shk || 1), { font: c.num, fg: c.fg, bg: c.bg }); n.over = Math.min(Math.max(0, n.h - H) * .55, H * .3); push(n);
    } else if (q.k === 'sym') {
      let id = q.t, boxed = false, flip = false, mul = 1; const mm = id.match(/^(.*?)\*([\d.]+)$/); if (mm) { id = mm[1]; mul = +mm[2] || 1; }
      if (id.endsWith('!')) { boxed = true; id = id.slice(0, -1); } if (id.endsWith('~')) { flip = true; id = id.slice(0, -1); }
      if (ARROW_TOK[id]) { const n = nArrow(ARROW_TOK[id], H * 1.3 * mul, { color: c.fg, style: c.arrow }); n.over = Math.min(Math.max(0, n.h - H) * .5, H * .25); push(n); }
      else if (id.startsWith('sign:')) { const d = catalogDL(id.slice(5), c.pack.id, H * 1.7 * mul); if (d) { const n = nDL(d.nodes, d.w, d.h); n.over = Math.max(0, n.h - H) * .5; push(n); } }
      else if (SYM[id]) {
        const size = H * 1.36 * mul; let n;
        if (boxed) { const b = H * 1.62 * mul, pad = b * .13; n = nDL([P(rectD(0, 0, b, b, b * .1), c.fg), ...symDL(id, { x: pad, y: pad, size: b - 2 * pad, fg: c.boxFg || c.bg, bg: c.fg, flip })], b, b); }
        else n = nSym(id, size, { fg: c.fg, bg: c.bg, flip });
        n.over = Math.min(Math.max(0, n.h - H) * .55, H * .28); push(n);
      }
    } else if (q.k === 'patch') {
      const cl = q.cls[0] === '#' ? { bg: q.cls, fg: lum(q.cls) > .35 ? K : W, bc: lum(q.cls) > .35 ? K : W } : c.pack.cls[q.cls] ? clsOf(c.pack, q.cls) : { bg: c.fg, fg: c.bg, bc: c.bg };
      const inner = lineNode(q.t, { ...c, fg: cl.fg, bg: cl.bg, boxFg: null, H: H * .94 }), px = H * .36, py = H * .24;
      const bw = H * .07, n = nBox(inner, { pad: [py + bw, px + bw, py + bw, px + bw], draw: (x, y, w, hh, out) => out.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw, r: H * .2 })) });
      n.over = Math.min(Math.max(0, n.h - H) * .5, H * .3); push(n);
    } else if (q.k === 'tab') push(nFlex(0));
  }
  return nRow(kids, { baseH: H, h: H, align: 'middle' });
}
function lineCtx(p, cl, H, o = {}) {
  return { pack: p, H, fg: cl.fg, bg: cl.bg, font: o.font || p.f.main, heavy: p.f.heavy, num: p.f.num, upper: o.upper != null ? o.upper : p.dir.upper, frac: p.dist === 'mi', arrow: o.arrow || p.dir.arrow, it: o.it, track: o.track, sx: o.sx };
}
