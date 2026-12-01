/* ------------------------------------------------------------------ lettering
   Every letter on a sign is drawn as an outline from embedded font data, so layout,
   preview, print and cutting files all use exactly the same geometry. Characters an
   embedded face lacks fall back to another embedded face, then to a system font. */
const FONTS = {};
const FONT_ORDER = ['hwyEM', 'hwyE', 'hwyD', 'hwyC', 'dinM', 'dinE', 'dinB', 'trnM', 'trnH', 'hum'];
const FONT_USE = {
  hwyEM: 'US, Canada, Australia, Turkey, Spain (motorways)', hwyE: 'Netherlands, Asia, Latin America', hwyD: 'Narrow highway lettering',
  hwyC: 'Extra-narrow highway lettering', dinM: 'Germany, Czechia, Latvia, Hungary (similar)', dinE: 'Narrow DIN lettering', dinB: 'Headline weight',
  trnM: 'UK, Ireland, Portugal, Denmark, Iceland (light on dark)', trnH: 'UK, Italy (dark on light)', hum: 'Austria, Slovakia, Switzerland, Greek, Cyrillic',
};
class OutlineFont {
  constructor(id, d) { Object.assign(this, { id, name: d.name, src: d.src, cap: d.cap, xh: d.xh, asc: d.asc, desc: d.desc, stem: d.stem, track: d.track || 0 }); this._g = d.g; this._p = d.p; this._k = d.k; this._c = new Map(); }
  has(ch) { return this._g[ch] !== undefined; }
  /* contours: [x, y, "relative path tail"] */
  contours(key, depth = 0) {
    const src = this._p[key] !== undefined ? this._p[key] : this._g[key] && this._g[key][1];
    if (src === undefined) return [];
    if (Array.isArray(src)) { const out = []; if (depth < 4) for (const [k, dx, dy] of src) for (const c of this.contours(k, depth + 1)) out.push([c[0] + dx, c[1] + dy, c[2]]); return out; }
    const out = [];
    for (const part of src.split('M')) { if (!part) continue; const m = part.match(/^(-?\d+)\s*(-?\d+)(.*)$/s); if (m) out.push([+m[1], +m[2], m[3]]); }
    return out;
  }
  glyph(ch) {
    let g = this._c.get(ch); if (g) return g;
    if (!this.has(ch)) return null;
    g = { adv: this._g[ch][0], c: this.contours(ch) }; this._c.set(ch, g); return g;
  }
  kern(a, b) { const k = this._k; const x = k[baseCh(a)]; return x ? (x[baseCh(b)] || 0) : 0; }
}
const _base = new Map();
function baseCh(c) { let b = _base.get(c); if (b === undefined) { b = c.normalize('NFD')[0]; _base.set(c, b); } return b; }

/* user supplied TTF / OTF / WOFF, via opentype.js */
class ImportedFont {
  constructor(id, name, buf) {
    const f = opentype.parse(buf); this.f = f; this.id = id; this.name = name; this.src = 'imported'; this.track = 0; this._c = new Map();
    const s = this.s = 1000 / f.unitsPerEm;
    const bb = ch => { const g = f.charToGlyph(ch); return g && g.index ? g.getBoundingBox() : null; };
    const H = bb('H') || bb('A') || bb('0'), x = bb('x'), I = bb('I'), g = bb('g');
    this.cap = H ? H.y2 * s : 700; this.xh = x ? x.y2 * s : this.cap * .72; this.asc = this.cap * 1.28; this.desc = g ? -g.y1 * s : 200; this.stem = I ? (I.x2 - I.x1) * s : this.cap * .17;
  }
  has(ch) { try { const g = this.f.charToGlyph(ch); return !!(g && g.index > 0) || ch === ' '; } catch (_) { return false; } }
  glyph(ch) {
    let o = this._c.get(ch); if (o) return o;
    if (!this.has(ch)) return null;
    const g = this.f.charToGlyph(ch), s = this.s, c = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0;
    for (const q of g.getPath(0, 0, this.f.unitsPerEm).commands) {
      const X = q.x * s, Y = q.y * s, n = v => fx(v) + ' ';
      if (q.type === 'M') { cur = [X, Y, '']; c.push(cur); x = sx = X; y = sy = Y; }
      else if (!cur) continue;
      else if (q.type === 'L') { cur[2] += 'l' + n(X - x) + n(Y - y); x = X; y = Y; }
      else if (q.type === 'Q') { cur[2] += 'q' + n(q.x1 * s - x) + n(q.y1 * s - y) + n(X - x) + n(Y - y); x = X; y = Y; }
      else if (q.type === 'C') { cur[2] += 'c' + n(q.x1 * s - x) + n(q.y1 * s - y) + n(q.x2 * s - x) + n(q.y2 * s - y) + n(X - x) + n(Y - y); x = X; y = Y; }
      else if (q.type === 'Z') { cur[2] += 'z'; x = sx; y = sy; }
    }
    o = { adv: (g.advanceWidth || 500) * s, c }; this._c.set(ch, o); return o;
  }
  kern(a, b) { try { return this.f.getKerningValue(this.f.charToGlyph(a), this.f.charToGlyph(b)) * this.s || 0; } catch (_) { return 0; } }
}
for (const id in FONT_DATA) FONTS[id] = new OutlineFont(id, FONT_DATA[id]);
const fontOf = id => FONTS[id] || FONTS.dinM;
const fontFallback = ['hum', 'hwyEM', 'dinM', 'trnM'];

let _mctx = null;
function sysWidth(t, fs) {
  if (typeof document === 'undefined') return t.length * fs * .9;
  if (!_mctx) _mctx = document.createElement('canvas').getContext('2d');
  _mctx.font = `700 100px ${SYS_FONT}`; return _mctx.measureText(t).width * fs / 100;
}
const SYS_FONT = '"Noto Sans","Noto Sans CJK JP","Hiragino Sans","Yu Gothic","Microsoft YaHei","PingFang SC","Segoe UI","Arial Unicode MS",sans-serif';
const isCJK = c => /[⺀-鿿가-힯豈-﫿＀-￯　-ヿ]/.test(c);
const isRTL = c => /[֐-ࣿיִ-﷿ﹰ-﻿]/.test(c);

/* shape a string in 1000-unit space: {w, d, sys:[…], ink:[x0,y0,x1,y1], missing} */
const _tcache = new Map();
function shapeText(str, fontId, track = 0) {
  const key = fontId + '\u0001' + track + '\u0001' + str;
  let r = _tcache.get(key); if (r) return r;
  const F = fontOf(fontId), tr = (F.track || 0) + track;
  let x = 0, d = '', sys = [], prev = null, missing = '';
  const ink = emptyB();
  const chars = [...str.normalize('NFC')];
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i], G = F, k = 1;
    if (ch === ' ') ch = ' ';
    if (!F.has(ch)) {
      const fb = fontFallback.find(f => f !== fontId && FONTS[f].has(ch));
      if (fb) { G = FONTS[fb]; k = F.cap / G.cap; }
      else {
        // collect a run for the system font (keep inner spaces inside right-to-left runs)
        let run = ch, j = i + 1; const inSys = c => !F.has(c) && !fontFallback.some(f => FONTS[f].has(c));
        while (j < chars.length) { if (inSys(chars[j])) run += chars[j++]; else if (chars[j] === ' ' && isRTL(ch) && j + 1 < chars.length && inSys(chars[j + 1])) run += chars[j++]; else break; }
        const cjk = isCJK(ch), fs = cjk ? F.cap * 1.28 : F.cap / .73, w = sysWidth(run, fs), by = cjk ? .375 * fs - F.cap / 2 : 0;
        sys.push({ t: run, x, y: by, fs, w }); growB(ink, x, -F.cap); growB(ink, x + w, 0); missing += run;
        x += w + tr; i = j - 1; prev = null; continue;
      }
    }
    const g = G.glyph(ch); if (!g) continue;
    if (prev !== null && G === F) x += F.kern(prev, ch);
    for (const c of g.c) d += k === 1 ? 'M' + fx(c[0] + x) + ' ' + fx(c[1]) + c[2] : xfPath('M' + c[0] + ' ' + c[1] + c[2], [k, 0, 0, k, x, 0]);
    x += g.adv * k + tr; prev = G === F ? ch : null;
  }
  if (d) { const b = pathBounds(d); growB(ink, b[0], b[1]); growB(ink, b[2], b[3]); }
  if (ink[0] === Infinity) { ink[0] = 0; ink[1] = -F.cap; ink[2] = Math.max(0, x - tr); ink[3] = 0; }
  r = { w: Math.max(0, x - tr), d, sys, ink, missing };
  if (_tcache.size > 4000) _tcache.clear();
  _tcache.set(key, r); return r;
}
/* place a run with cap top at (x,y); H = cap height. trim → ink starts exactly at x */
const SKEW = .2126;
function textDL(str, o) {
  const F = fontOf(o.font), s = o.H / F.cap, sx = o.sx || 1, sh = shapeText(str, o.font, o.track || 0);
  const x0 = o.trim === false ? 0 : sh.ink[0], w = (o.trim === false ? sh.w : sh.ink[2] - sh.ink[0]) * s * sx;
  const m = [s * sx, 0, o.it ? -SKEW * s : 0, s, (o.x || 0) - x0 * s * sx, (o.y || 0) + o.H], nodes = [];
  if (sh.d) nodes.push({ k: 'p', d: sh.d, f: o.color || '#000', m });
  for (const q of sh.sys) nodes.push({ k: 't', t: q.t, x: q.x, y: q.y, fs: q.fs, w: q.w, f: o.color || '#000', m });
  return { w, h: o.H, nodes, ink: [sh.ink[0] * s * sx, o.H + sh.ink[1] * s, sh.ink[2] * s * sx, o.H + sh.ink[3] * s], missing: sh.missing };
}
const textW = (str, o) => textDL(str, { ...o, x: 0, y: 0 }).w;
/* largest cap height ≤ H at which the run fits width W */
function fitH(str, o, W) { const w = textW(str, o); return w > W ? o.H * W / w : o.H; }
