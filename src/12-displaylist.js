/* ------------------------------------------------------------------ display list
   Everything the app draws is first turned into a small list of nodes:
   {k:'p', d, f:fill, s:stroke, sw, lc, lj, da, er:evenodd, o:opacity, m:matrix}
   {k:'t', t:text, x, y, fs, w, f, m}        system-font fallback run
   {k:'i', href, w, h, m}                    bitmap
   {k:'g', c:[…], m, clip:d, clipEr, o, ref} group */
const attr = (n, v) => v == null ? '' : ` ${n}="${typeof v === 'string' && /["<>&]/.test(v) ? escX(v) : v}"`;
const safeD = d => /[^-0-9a-zA-Z.,+\s]/.test(d) ? String(d).replace(/[^-0-9a-zA-Z.,+\s]/g, '') : d;
/* edit=true adds invisible hit areas for parts that carry a reference */
function dlSvg(nodes, ids, edit) {
  ids = ids || { n: 0, pre: 'c' + Math.random().toString(36).slice(2, 7) };
  let s = '';
  for (const n of nodes) {
    const tr = n.m ? attr('transform', M.css(n.m)) : '';
    const op = n.o != null && n.o < 1 ? attr('opacity', n.o) : '';
    if (n.k === 'p') s += `<path d="${safeD(n.d)}"` + attr('fill', n.f || 'none') + (n.er ? ' fill-rule="evenodd"' : '') + (n.s ? attr('stroke', n.s) + attr('stroke-width', n.sw) + (n.lc && n.lc !== 'butt' ? attr('stroke-linecap', n.lc) : '') + (n.lj && n.lj !== 'miter' ? attr('stroke-linejoin', n.lj) : attr('stroke-miterlimit', 10)) + (n.da ? attr('stroke-dasharray', n.da.join(' ')) : '') : '') + tr + op + '/>';
    else if (n.k === 't') s += `<text x="${fx(n.x)}" y="${fx(n.y)}" font-size="${fx(n.fs)}" font-family='${SYS_FONT.replace(/"/g, '')}' font-weight="700" textLength="${fx(n.w)}" lengthAdjust="spacingAndGlyphs"` + attr('fill', n.f) + tr + op + ` xml:space="preserve">${escX(n.t)}</text>`;
    else if (n.k === 'i') s += `<image href="${escX(n.href)}" width="${fx(n.w)}" height="${fx(n.h)}" preserveAspectRatio="none"` + tr + op + '/>';
    else if (n.k === 'g') {
      let clip = '';
      if (n.clip) { const id = ids.pre + (++ids.n); s += `<clipPath id="${id}"><path d="${safeD(n.clip)}"${n.clipEr ? ' clip-rule="evenodd"' : ''}/></clipPath>`; clip = ` clip-path="url(#${id})"`; }
      const inner = (edit && n.ref && n.hit ? `<rect class="hit" data-ref="${escX(n.ref)}" x="${fx(n.hit[0])}" y="${fx(n.hit[1])}" width="${fx(n.hit[2])}" height="${fx(n.hit[3])}"/>` : '') + dlSvg(n.c, ids, edit);
      s += clip ? `<g${tr}${op}${edit && n.ref ? attr('data-ref', escX(n.ref)) : ''}><g${clip}>${inner}</g></g>` : `<g${tr}${op}${edit && n.ref ? attr('data-ref', escX(n.ref)) : ''}>${inner}</g>`;
    }
  }
  return s;
}
function dlBounds(nodes, m = M.I, b = emptyB()) {
  for (const n of nodes) {
    const mm = n.m ? M.mul(m, n.m) : m;
    if (n.k === 'p') {
      if (!n.d || (!n.f && !n.s)) continue;
      const q = pathBounds(n.d, mm); if (q[0] === Infinity) continue;
      const e = n.s ? n.sw * M.scale(mm) / 2 : 0;
      growB(b, q[0] - e, q[1] - e); growB(b, q[2] + e, q[3] + e);
    } else if (n.k === 't') { for (const [x, y] of [[n.x, n.y - n.fs * .85], [n.x + n.w, n.y + n.fs * .12]]) growB(b, ...M.p(mm, x, y)); }
    else if (n.k === 'i') { for (const [x, y] of [[0, 0], [n.w, 0], [n.w, n.h], [0, n.h]]) growB(b, ...M.p(mm, x, y)); }
    else if (n.k === 'g') { if (n.clip) { const q = pathBounds(n.clip, mm); growB(b, q[0], q[1]); growB(b, q[2], q[3]); } else dlBounds(n.c, mm, b); }
  }
  return b;
}
/* visit leaves with resolved matrices */
function dlWalk(nodes, fn, m = M.I, ctx = { clip: null, o: 1 }) {
  for (const n of nodes) {
    const mm = n.m ? M.mul(m, n.m) : m, o = ctx.o * (n.o == null ? 1 : n.o);
    if (n.k === 'g') dlWalk(n.c, fn, mm, { clip: n.clip ? { d: n.clip, m: mm, up: ctx.clip } : ctx.clip, o, ref: n.ref || ctx.ref });
    else fn(n, mm, { ...ctx, o });
  }
}
const _imgs = new Map();
function dlImage(href) { let i = _imgs.get(href); if (!i) { i = new Image(); i.src = href; _imgs.set(href, i); } return i; }
const loadImages = nodes => Promise.all((() => { const out = []; dlWalk(nodes, n => { if (n.k === 'i') { const im = dlImage(n.href); if (!im.complete) out.push(new Promise(r => { im.addEventListener('load', r); im.addEventListener('error', r); })); } }); return out; })());
function dlCanvas(cx, nodes, remap) {
  for (const n of nodes) {
    cx.save();
    if (n.m) cx.transform(...n.m);
    if (n.o != null) cx.globalAlpha *= n.o;
    if (n.k === 'p') {
      const p = new Path2D(n.d);
      if (n.f) { cx.fillStyle = remap ? remap(n.f) : n.f; cx.fill(p, n.er ? 'evenodd' : 'nonzero'); }
      if (n.s) { cx.strokeStyle = remap ? remap(n.s) : n.s; cx.lineWidth = n.sw; cx.lineCap = n.lc || 'butt'; cx.lineJoin = n.lj || 'miter'; if (n.da) cx.setLineDash(n.da); cx.stroke(p); }
    } else if (n.k === 't') { cx.font = `700 ${n.fs}px ${SYS_FONT}`; cx.fillStyle = remap ? remap(n.f) : n.f; cx.textBaseline = 'alphabetic'; cx.fillText(n.t, n.x, n.y, n.w); }
    else if (n.k === 'i') { const im = dlImage(n.href); if (im.complete && im.naturalWidth) cx.drawImage(im, 0, 0, n.w, n.h); }
    else if (n.k === 'g') { if (n.clip) cx.clip(new Path2D(n.clip), n.clipEr ? 'evenodd' : 'nonzero'); dlCanvas(cx, n.c, remap); }
    cx.restore();
  }
}
const G = (c, m, ref, extra) => ({ k: 'g', c, m, ref, ...extra });
const P = (d, f, extra) => ({ k: 'p', d, f, ...extra });
/* ring between an outer and inner outline (border) */
const ringD = (outer, inner) => ({ d: outer + inner, er: 1 });
function svgDoc(nodes, box, o = {}) {
  const [x0, y0, x1, y1] = box, w = x1 - x0, hh = y1 - y0;
  return `<svg xmlns="http://www.w3.org/2000/svg"${o.px ? ` width="${o.px}" height="${fx(o.px * hh / w)}"` : o.mm === false ? '' : ` width="${fx(w)}mm" height="${fx(hh)}mm"`} viewBox="${fx(x0)} ${fx(y0)} ${fx(w)} ${fx(hh)}">` + (o.bg ? `<rect x="${fx(x0)}" y="${fx(y0)}" width="${fx(w)}" height="${fx(hh)}" fill="${o.bg}"/>` : '') + (o.title ? `<title>${escX(o.title)}</title>` : '') + dlSvg(nodes) + '</svg>';
}
