/* ------------------------------------------------------------------ utilities */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (v, n = 2) => { const k = 10 ** n; return Math.round(v * k) / k; };
let _uidN = 0;
const uid = () => 'x' + Date.now().toString(36).slice(-5) + (++_uidN).toString(36) + Math.random().toString(36).slice(2, 5);
const clone = o => JSON.parse(JSON.stringify(o));
const escX = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => (s || 'sign').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'sign';
const lerp = (a, b, t) => a + (b - a) * t;
const isNum = v => typeof v === 'number' && isFinite(v);

/* DOM builder: h('div.cls#id', {onclick, style, ...}, children) */
function h(sel, attrs, ...kids) {
  if (attrs && (attrs.nodeType || typeof attrs === 'string' || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  const m = sel.match(/^([a-z0-9-]*)([.#].*)?$/i);
  const e = document.createElement(m[1] || 'div');
  if (m[2]) for (const p of m[2].match(/[.#][^.#]+/g)) p[0] === '.' ? e.classList.add(p.slice(1)) : (e.id = p.slice(1));
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const p in v) p.startsWith('--') ? e.style.setProperty(p, v[p]) : (e.style[p] = v[p]);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'cls') { for (const c of String(v).split(/\s+/)) if (c) e.classList.add(c); }
    else if (k in e && !['list', 'form', 'type', 'width', 'height'].includes(k) && typeof v !== 'string') { try { e[k] = v; } catch (_) { e.setAttribute(k, v); } }
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids);
  return e;
}
function add(e, kids) {
  for (const k of kids.flat(9)) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function sv(tag, attrs, ...kids) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) if (attrs[k] != null) k.startsWith('on') ? e.addEventListener(k.slice(2), attrs[k]) : e.setAttribute(k, attrs[k]);
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
}

/* ------------------------------------------------------------------ matrices [a b c d e f] */
const M = {
  I: [1, 0, 0, 1, 0, 0],
  t: (x, y) => [1, 0, 0, 1, x, y],
  s: (x, y = x) => [x, 0, 0, y, 0, 0],
  r: (deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; },
  ra: (deg, x, y) => M.mul(M.t(x, y), M.mul(M.r(deg), M.t(-x, -y))),
  mul: (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
  inv: m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; },
  p: (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  scale: m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])),
  css: m => 'matrix(' + m.map(v => +v.toFixed(5)).join(' ') + ')',
};

/* ------------------------------------------------------------------ path parsing */
const _pcache = new Map();
function arcToCubics(x1, y1, rx, ry, phi, fa, fs, x2, y2) {
  if (rx === 0 || ry === 0) return [[x1, y1, x2, y2, x2, y2]];
  const sp = Math.sin(phi * Math.PI / 180), cp = Math.cos(phi * Math.PI / 180);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = cp * dx + sp * dy, yp = -sp * dx + cp * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  let l = xp * xp / (rx * rx) + yp * yp / (ry * ry);
  if (l > 1) { l = Math.sqrt(l); rx *= l; ry *= l; }
  let q = (rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp) / (rx * rx * yp * yp + ry * ry * xp * xp);
  q = Math.sqrt(Math.max(0, q)) * (fa === fs ? -1 : 1);
  const cxp = q * rx * yp / ry, cyp = -q * ry * xp / rx;
  const cx = cp * cxp - sp * cyp + (x1 + x2) / 2, cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => { const n = Math.hypot(ux, uy) * Math.hypot(vx, vy); let a = Math.acos(clamp((ux * vx + uy * vy) / (n || 1), -1, 1)); return ux * vy - uy * vx < 0 ? -a : a; };
  let th = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry), dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!fs && dt > 0) dt -= 2 * Math.PI; if (fs && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-6)), d = dt / n, t = 4 / 3 * Math.tan(d / 4), out = [];
  const pt = (c, s) => [cx + rx * cp * c - ry * sp * s, cy + rx * sp * c + ry * cp * s];
  for (let i = 0; i < n; i++) {
    const a = th + i * d, b = a + d, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    out.push([...pt(ca - t * sa, sa + t * ca), ...pt(cb + t * sb, sb - t * cb), ...pt(cb, sb)]);
  }
  return out;
}
/* → absolute segments: ['M',x,y] ['L',x,y] ['C',x1,y1,x2,y2,x,y] ['Z'] */
function parsePath(d) {
  const hit = _pcache.get(d); if (hit) return hit;
  const tk = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
  const out = []; let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, lx = 0, ly = 0, prev = '';
  const isC = t => /^[a-zA-Z]$/.test(t);
  // arc flags may be glued ("a5 5 0 016 0"): split on demand
  const flag = () => { let t = tk[i]; if (t.length > 1 && (t[0] === '0' || t[0] === '1')) { tk[i] = t.slice(1); if (tk[i][0] === '.' || /\d/.test(tk[i][0]) || tk[i][0] === '-') return +t[0]; } i++; return +t[0]; };
  while (i < tk.length) {
    if (isC(tk[i])) c = tk[i++];
    const r = c === c.toLowerCase(), C = c.toUpperCase(), n = () => +tk[i++];
    if (C === 'Z') { out.push(['Z']); x = sx; y = sy; prev = 'Z'; continue; }
    if (i >= tk.length) break;
    if (C === 'M') { x = n() + (r ? x : 0); y = n() + (r ? y : 0); out.push(['M', x, y]); sx = x; sy = y; c = r ? 'l' : 'L'; }
    else if (C === 'L') { x = n() + (r ? x : 0); y = n() + (r ? y : 0); out.push(['L', x, y]); }
    else if (C === 'H') { x = n() + (r ? x : 0); out.push(['L', x, y]); }
    else if (C === 'V') { y = n() + (r ? y : 0); out.push(['L', x, y]); }
    else if (C === 'C' || C === 'S') {
      let x1, y1;
      if (C === 'C') { x1 = n() + (r ? x : 0); y1 = n() + (r ? y : 0); } else if (prev === 'C') { x1 = 2 * x - lx; y1 = 2 * y - ly; } else { x1 = x; y1 = y; }
      const x2 = n() + (r ? x : 0), y2 = n() + (r ? y : 0), ex = n() + (r ? x : 0), ey = n() + (r ? y : 0);
      out.push(['C', x1, y1, x2, y2, ex, ey]); lx = x2; ly = y2; x = ex; y = ey; prev = 'C'; continue;
    } else if (C === 'Q' || C === 'T') {
      let qx, qy;
      if (C === 'Q') { qx = n() + (r ? x : 0); qy = n() + (r ? y : 0); } else if (prev === 'Q') { qx = 2 * x - lx; qy = 2 * y - ly; } else { qx = x; qy = y; }
      const ex = n() + (r ? x : 0), ey = n() + (r ? y : 0);
      out.push(['C', x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), ex + 2 / 3 * (qx - ex), ey + 2 / 3 * (qy - ey), ex, ey]); lx = qx; ly = qy; x = ex; y = ey; prev = 'Q'; continue;
    } else if (C === 'A') {
      const rx = n(), ry = n(), ph = n(), fa = flag(), fs = flag(), ex = n() + (r ? x : 0), ey = n() + (r ? y : 0);
      for (const q of arcToCubics(x, y, rx, ry, ph, fa, fs, ex, ey)) out.push(['C', ...q]); x = ex; y = ey;
    } else { i++; }
    prev = C;
  }
  if (_pcache.size > 6000) _pcache.clear();
  _pcache.set(d, out);
  return out;
}
const fx = v => { const r = Math.round(v * 1000) / 1000; return Object.is(r, -0) ? '0' : String(r); };
function segsToD(segs) {
  let s = '';
  for (const q of segs) { s += q[0]; for (let i = 1; i < q.length; i++) s += (i > 1 ? ' ' : '') + fx(q[i]); }
  return s;
}
function xfPath(d, m) {
  return segsToD(parsePath(d).map(q => { const o = [q[0]]; for (let i = 1; i < q.length; i += 2) o.push(...M.p(m, q[i], q[i + 1])); return o; }));
}
function cubicExt(a, b, c, d) {
  const r = [a, d], A = -a + 3 * b - 3 * c + d, B = 2 * (a - 2 * b + c), C = b - a;
  const ev = t => { if (t > 0 && t < 1) { const u = 1 - t; r.push(u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d); } };
  if (Math.abs(A) < 1e-9) { if (Math.abs(B) > 1e-9) ev(-C / B); }
  else { const q = B * B - 4 * A * C; if (q >= 0) { const s = Math.sqrt(q); ev((-B + s) / (2 * A)); ev((-B - s) / (2 * A)); } }
  return [Math.min(...r), Math.max(...r)];
}
function emptyB() { return [Infinity, Infinity, -Infinity, -Infinity]; }
function growB(b, x, y) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; return b; }
function uniB(a, b) { return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; }
function pathBounds(d, m) {
  const b = emptyB(); let x = 0, y = 0, sx = 0, sy = 0; const I = m || M.I;
  for (const q of parsePath(d)) {
    if (q[0] === 'Z') { x = sx; y = sy; continue; }
    if (q[0] === 'C') {
      const p1 = M.p(I, q[1], q[2]), p2 = M.p(I, q[3], q[4]), p3 = M.p(I, q[5], q[6]);
      const ex = cubicExt(x, p1[0], p2[0], p3[0]), ey = cubicExt(y, p1[1], p2[1], p3[1]);
      growB(b, ex[0], ey[0]); growB(b, ex[1], ey[1]); [x, y] = p3;
    } else { [x, y] = M.p(I, q[1], q[2]); growB(b, x, y); if (q[0] === 'M') { sx = x; sy = y; } }
  }
  return b;
}
/* flatten → [{pts:[[x,y]…], closed}] */
function flatten(d, tol = 0.25, m = M.I) {
  const out = []; let cur = null, x = 0, y = 0;
  const P = (a, b) => M.p(m, a, b);
  for (const q of parsePath(d)) {
    if (q[0] === 'M') { cur = { pts: [P(q[1], q[2])], closed: false }; out.push(cur);[x, y] = [q[1], q[2]]; }
    else if (q[0] === 'L') { if (!cur) continue; cur.pts.push(P(q[1], q[2])); x = q[1]; y = q[2]; }
    else if (q[0] === 'C') {
      if (!cur) continue;
      const a = P(x, y), b = P(q[1], q[2]), c = P(q[3], q[4]), e = P(q[5], q[6]);
      const dev = Math.max(Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1]), Math.hypot(b[0] - 2 * c[0] + e[0], b[1] - 2 * c[1] + e[1]));
      const n = clamp(Math.ceil(Math.sqrt(dev * 0.75 / tol)), 1, 64);
      for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; cur.pts.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * e[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * e[1]]); }
      x = q[5]; y = q[6];
    } else if (q[0] === 'Z') { if (cur) { cur.closed = true; const p0 = cur.pts[0], pn = cur.pts[cur.pts.length - 1]; if (cur.pts.length > 1 && Math.hypot(p0[0] - pn[0], p0[1] - pn[1]) < 1e-6) cur.pts.pop(); } cur = null; }
  }
  return out.filter(p => p.pts.length > 1);
}

/* ------------------------------------------------------------------ shape paths */
/* polygon with rounded corners; r may be number or per-corner array */
function polyD(pts, r = 0) {
  const n = pts.length; let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p = pts[i], p1 = pts[(i + 1) % n];
    const rr = Array.isArray(r) ? r[i] : r;
    const ax = p0[0] - p[0], ay = p0[1] - p[1], bx = p1[0] - p[0], by = p1[1] - p[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (!rr || la < 1e-6 || lb < 1e-6) { d += (i ? 'L' : 'M') + fx(p[0]) + ' ' + fx(p[1]); continue; }
    const cos = clamp((ax * bx + ay * by) / (la * lb), -1, 1), ang = Math.acos(cos), tn = Math.tan(ang / 2);
    let t = rr / (tn || 1e-6); t = Math.min(t, la / 2 - 1e-6, lb / 2 - 1e-6); const R = t * tn;
    const s = [p[0] + ax / la * t, p[1] + ay / la * t], e = [p[0] + bx / lb * t, p[1] + by / lb * t];
    const sweep = ax * by - ay * bx < 0 ? 1 : 0;
    d += (i ? 'L' : 'M') + fx(s[0]) + ' ' + fx(s[1]);
    d += R > 1e-6 ? 'A' + fx(R) + ' ' + fx(R) + ' 0 0 ' + sweep + ' ' + fx(e[0]) + ' ' + fx(e[1]) : 'L' + fx(e[0]) + ' ' + fx(e[1]);
  }
  return d + 'Z';
}
/* move every edge inward by d (convex or mildly concave, clockwise or not) */
function insetPoly(pts, d) {
  if (!d) return pts.map(p => p.slice());
  let area = 0; const n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area > 0 ? 1 : -1, L = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l * sg, ny = (b[0] - a[0]) / l * sg;
    L.push([a[0] + nx * d, a[1] + ny * d, b[0] + nx * d, b[1] + ny * d]);
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = L[(i + n - 1) % n], q = L[i];
    const x1 = p[0], y1 = p[1], x2 = p[2], y2 = p[3], x3 = q[0], y3 = q[1], x4 = q[2], y4 = q[3];
    const D = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(D) < 1e-9) out.push([x3, y3]);
    else { const a = x1 * y2 - y1 * x2, b = x3 * y4 - y3 * x4; out.push([(a * (x3 - x4) - (x1 - x2) * b) / D, (a * (y3 - y4) - (y1 - y2) * b) / D]); }
  }
  return out;
}
const rectD = (x, y, w, hh, r = 0) => {
  if (!r) return `M${fx(x)} ${fx(y)}h${fx(w)}v${fx(hh)}h${fx(-w)}Z`;
  return polyD([[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]], Array.isArray(r) ? r : Math.min(r, w / 2, hh / 2));
};
const circD = (cx, cy, r, ry = r) => `M${fx(cx - r)} ${fx(cy)}A${fx(r)} ${fx(ry)} 0 1 1 ${fx(cx + r)} ${fx(cy)}A${fx(r)} ${fx(ry)} 0 1 1 ${fx(cx - r)} ${fx(cy)}Z`;
const regPoly = (n, cx, cy, r, rot = 0) => Array.from({ length: n }, (_, i) => { const a = (rot + i * 360 / n) * Math.PI / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; });
const starPoly = (n, cx, cy, R, r, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; return [cx + q * Math.sin(a), cy - q * Math.cos(a)]; });

/* ------------------------------------------------------------------ colour */
function hexRgb(c) {
  if (!c || c[0] !== '#') return [0, 0, 0];
  let s = c.slice(1); if (s.length === 3) s = s.replace(/./g, '$&$&');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}
const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
function lum(c) { const f = hexRgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
const mix = (a, b, t) => { const p = hexRgb(a), q = hexRgb(b); return rgbHex(lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)); };

/* ------------------------------------------------------------------ units */
const UNITS = { mm: { k: 1, n: 0, label: 'mm' }, cm: { k: 10, n: 1, label: 'cm' }, m: { k: 1000, n: 3, label: 'm' }, in: { k: 25.4, n: 2, label: 'in' }, ft: { k: 304.8, n: 2, label: 'ft' } };
const fmtU = (mm, u = 'mm', withUnit = true) => { const q = UNITS[u] || UNITS.mm; return String(+(mm / q.k).toFixed(q.n)) + (withUnit ? ' ' + q.label : ''); };
/* accept "1200", "1.2 m", "48in", "4ft", "3'6\"" and simple sums */
function parseLen(s, u = 'mm') {
  s = String(s).trim().toLowerCase().replace(',', '.');
  let m = s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in)?)?$/);
  if (m) return +m[1] * 304.8 + (m[2] ? +m[2] * 25.4 : 0);
  m = s.match(/^(-?[\d.+\-*/() ]+)\s*(mm|cm|m|in|"|ft)?$/);
  if (!m) return NaN;
  const v = calc(m[1]); const k = m[2] === '"' ? 'in' : (m[2] || u);
  return v * (UNITS[k] || UNITS.mm).k;
}
/* tiny arithmetic evaluator (no eval) */
function calc(s) {
  const t = s.match(/\d+(?:\.\d+)?|[-+*/()]/g); if (!t) return NaN; let i = 0;
  const atom = () => { const k = t[i++]; if (k === '(') { const v = expr(); i++; return v; } if (k === '-') return -atom(); if (k === '+') return atom(); return parseFloat(k); };
  const term = () => { let v = atom(); while (t[i] === '*' || t[i] === '/') { const o = t[i++], w = atom(); v = o === '*' ? v * w : v / w; } return v; };
  const expr = () => { let v = term(); while (t[i] === '+' || t[i] === '-') { const o = t[i++], w = term(); v = o === '+' ? v + w : v - w; } return v; };
  return expr();
}
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
