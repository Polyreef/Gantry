/* ------------------------------------------------------------------ drawing sheet */
const C = {};
const toW = (px, py) => [(px - A.view.x) / A.view.z, (py - A.view.y) / A.view.z];
const toS = (x, y) => [x * A.view.z + A.view.x, y * A.view.z + A.view.y];
function initCanvas() {
  const el = C.el = $('#canvas');
  C.svg = sv('svg', { class: 'world', 'aria-hidden': 'true' }); C.grid = sv('g'); C.world = sv('g'); C.ovl = sv('g', { class: 'ovl' }); C.svg.append(C.grid, C.world, C.ovl);
  C.tools = h('div.tools', { role: 'toolbar', 'aria-label': 'Drawing tools' }); el.append(C.svg, C.tools);
  el.addEventListener('pointerdown', pDown); el.addEventListener('pointermove', pMove); el.addEventListener('pointerup', pUp); el.addEventListener('pointercancel', pUp);
  el.addEventListener('wheel', e => {
    if (e.target.closest('.tools,.inline')) return; e.preventDefault(); const r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, wheelMouse = e.deltaMode === 1 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 60 && Number.isInteger(e.deltaY));
    if (e.ctrlKey || e.metaKey) zoomAt(px, py, Math.exp(-e.deltaY * (Math.abs(e.deltaY) > 40 ? .0022 : .012))); else if (wheelMouse && !e.shiftKey) zoomAt(px, py, Math.exp(-Math.sign(e.deltaY) * .16)); else { A.view.x -= e.shiftKey ? e.deltaY : e.deltaX; A.view.y -= e.shiftKey ? 0 : e.deltaY; dirty('canvas', 'status'); }
  }, { passive: false });
  el.addEventListener('dragstart', e => e.preventDefault()); el.addEventListener('dblclick', pDbl); el.addEventListener('contextmenu', e => { e.preventDefault(); ctxMenu(e); });
  el.addEventListener('dragover', e => { e.preventDefault(); if ([...e.dataTransfer.types].includes('Files')) el.classList.add('drop-on'); }); el.addEventListener('dragleave', e => { if (e.target === el || !el.contains(e.relatedTarget)) el.classList.remove('drop-on'); });
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('drop-on'); const r = el.getBoundingClientRect(), at = toW(e.clientX - r.left, e.clientY - r.top); const d = e.dataTransfer.getData('text/gantry'); if (d) { const [t, v] = d.split('|'); if (t === 'sym') addSymbol(v, at); else if (t === 'cat') { const keep = A.addMode; A.addMode = 'add'; addFromCatalog(v); A.addMode = keep; const s = selEls()[0]; if (s) { const g = elGeo(s); s.x = at[0] - g.w / 2; s.y = at[1] - g.h / 2; touched(); } } return; } [...e.dataTransfer.files].forEach(f => importFile(f, at)); });
  new ResizeObserver(() => { const first = !C.w; C.w = el.clientWidth; C.h = el.clientHeight; if (first || C.refit) fitView(); else dirty('canvas'); }).observe(el);
  drawTools();
}
const TOOLS = [['select', 'cursor', 'Select (V)'], ['hand', 'hand', 'Pan (H or hold Space)'], null, ['text', 'text', 'Text (T)'], ['rect', 'rect', 'Rectangle (R)'], ['ellipse', 'ellipse', 'Ellipse (O)'], ['line', 'line', 'Line (L)'], ['pen', 'pen', 'Pen: freehand outline (P)']];
function drawTools() { C.tools.replaceChildren(...TOOLS.map(t => t ? h('button.ibtn', { title: t[2], 'aria-label': t[2], 'aria-pressed': String(A.tool === t[0]), onclick: () => setTool(t[0]) }, ic(t[1])) : h('hr'))); }
function setTool(t) { A.tool = t; A.pen = null; if (t !== 'select') A.edit = null; C.el.classList.toggle('hand', t === 'hand'); C.el.classList.toggle('draw', !['select', 'hand'].includes(t)); drawTools(); hint(t === 'pen' ? 'Click to add points, drag for curves. Click the first point to close, Enter to finish.' : t === 'text' ? 'Click where the text should start.' : ['rect', 'ellipse', 'line'].includes(t) ? 'Drag on the sheet. Hold Shift to keep proportions.' : ''); dirty('canvas'); }
function hint(t) { $$('.hint', C.el).forEach(e => e.remove()); if (t) C.el.append(h('div.hint', t)); }
function zoomAt(px, py, k) { const z = clamp(A.view.z * k, .004, 20), r = z / A.view.z; A.view.x = px - (px - A.view.x) * r; A.view.y = py - (py - A.view.y) * r; A.view.z = z; closeInline(); dirty('canvas', 'status'); }
function fitView(soft) {
  if (!C.w || !cur()) return; const w = C.w, hh = C.h; if (w < 40 || hh < 40) { C.refit = true; return; } C.refit = false;
  const b = boardBox(cur()), narrow = w < 560, mx = narrow ? 34 : 92, mt = 66, mb = narrow ? 44 : 64, bw = Math.max(1, b[2] - b[0]), bh = Math.max(1, b[3] - b[1]), z = Math.min((w - 2 * mx) / bw, (hh - mt - mb) / bh, 2.5);
  A.view.z = clamp(z, .004, 8); A.view.x = w / 2 - (b[0] + b[2]) / 2 * A.view.z; A.view.y = mt + (hh - mt - mb) / 2 - (b[1] + b[3]) / 2 * A.view.z; closeInline(); dirty('canvas', 'status');
}
/* if an edit makes the sign outgrow a view that showed all of it, zoom out to follow */
function keepInView() {
  if (!cur() || !C.w || op) { return; } const b = boardBox(cur()), p = toS(b[0], b[1]), q = toS(b[2], b[3]), inside = p[0] > -4 && p[1] > -4 && q[0] < C.w + 4 && q[1] < C.h + 4, key = cur().id;
  if (!inside && C.grew && C.seen === key) { C.grew = false; fitView(); } else C.grew = false; C.seen = inside ? key : null;
}
const _nodes = new Map();
function drawCanvas() {
  if (!C.svg) return; keepInView(); const { x, y, z } = A.view; C.world.setAttribute('transform', `translate(${x} ${y}) scale(${z})`);
  drawGrid(); const keep = new Set();
  if (cur()) for (const e of cur().els) {
    if (e.hide) continue; keep.add(e.id); let n = _nodes.get(e.id); const g = elGeo(e);
    if (!n) { n = { el: sv('g', { 'data-id': e.id }) }; _nodes.set(e.id, n); }
    if (n.g !== g) { n.g = g; n.el.innerHTML = `<rect class="hitbox" width="${fx(g.w)}" height="${fx(g.h)}"/>` + dlSvg(g.nodes, null, true); }
    n.el.setAttribute('transform', M.css(elM(e, g))); n.el.setAttribute('opacity', e.op == null ? 1 : e.op); n.el.style.pointerEvents = A.tool === 'select' ? '' : 'none';
    C.world.append(n.el);
  }
  for (const [id, n] of _nodes) if (!keep.has(id)) { n.el.remove(); _nodes.delete(id); }
  drawOverlay();
}
function drawGrid() {
  if (!A.grid) { C.grid.replaceChildren(); return; }
  const { x, y, z } = A.view, w = C.w || 800, hh = C.h || 600; let step = 1; while (step * z < 13) { step *= step.toString().startsWith('2') ? 2.5 : 2; }
  const mj = step * (String(step).startsWith('2') ? 4 : String(step).startsWith('5') ? 2 : 10); let a = '', b = '';
  for (let X = Math.floor(-x / z / step) * step; X * z + x < w; X += step) { const p = Math.round(X * z + x) + .5; if (Math.abs(X / mj - Math.round(X / mj)) < 1e-6) b += `M${p} 0V${hh}`; else a += `M${p} 0V${hh}`; }
  for (let Y = Math.floor(-y / z / step) * step; Y * z + y < hh; Y += step) { const p = Math.round(Y * z + y) + .5; if (Math.abs(Y / mj - Math.round(Y / mj)) < 1e-6) b += `M0 ${p}H${w}`; else a += `M0 ${p}H${w}`; }
  if (!C.g1) { C.g1 = sv('path', { fill: 'none', style: 'stroke:var(--grid)' }); C.g2 = sv('path', { fill: 'none', style: 'stroke:var(--grid2)' }); }
  C.g1.setAttribute('d', a); C.g2.setAttribute('d', b); if (!C.g1.parentNode) C.grid.append(C.g1, C.g2); C.gridStep = step;
}
const poly = (m, w, hh) => [[0, 0], [w, 0], [w, hh], [0, hh]].map(p => toS(...M.p(m, ...p)));
const ptsS = p => p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ');
function findRef(nodes, ref, m = M.I) { for (const n of nodes) { const mm = n.m ? M.mul(m, n.m) : m; if (n.ref === ref && n.hit) return { hit: n.hit, m: mm }; if (n.c) { const q = findRef(n.c, ref, mm); if (q) return q; } } return null; }
function partPoly(e, ref) { const g = elGeo(e), f = findRef(g.nodes, ref); if (!f) return null; const m = M.mul(elM(e, g), f.m), [x, y, w, hh] = f.hit; return [[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]].map(p => toS(...M.p(m, ...p))); }
const EDGE_W = ['panel', 'map', 'flag', 'town', 'street', 'marker', 'lanes'], EDGE_H = ['panel', 'map', 'flag', 'marker'];
function handlesFor(e) { const t = e.type; const c = ['nw', 'ne', 'se', 'sw']; if (e.lock) return []; if (t === 'shape' || t === 'image' || t === 'path' || t === 'group') return [...c, 'n', 'e', 's', 'w']; if (t === 'text') return [...c, 'e', 'w']; if (t === 'smart') return [...c, ...(EDGE_W.includes(e.b.b) ? ['e'] : []), ...(EDGE_H.includes(e.b.b) ? ['s'] : [])]; return c; }
const HP = { nw: [0, 0], n: [.5, 0], ne: [1, 0], e: [1, .5], se: [1, 1], s: [.5, 1], sw: [0, 1], w: [0, .5] };
const HC = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize' };
function drawOverlay() {
  const o = C.ovl, out = []; o.replaceChildren(); if (!cur()) return;
  if (A.dims && cur().els.length) dimLines(out);
  const L = selEls().filter(e => !e.hide);
  for (const e of L) { const g = elGeo(e); out.push(sv('polygon', { class: 'sel', points: ptsS(poly(elM(e, g), g.w, g.h)) })); }
  if (A.part && L.length === 1) { const p = partPoly(L[0], A.part); if (p) out.push(sv('polygon', { class: 'part', points: ptsS(p) })); }
  if (A.edit) nodeOverlay(out);
  else if (L.length === 1 && A.tool === 'select') {
    const e = L[0], g = elGeo(e), m = elM(e, g), big = matchMedia('(pointer:coarse)').matches ? 9 : 5;
    for (const k of handlesFor(e)) { const [X, Y] = toS(...M.p(m, HP[k][0] * g.w, HP[k][1] * g.h)); out.push(sv('rect', { class: 'hd', 'data-h': k, x: X - big, y: Y - big, width: 2 * big, height: 2 * big, rx: 2, style: `cursor:${e.rot ? 'pointer' : HC[k]}`, transform: e.rot ? `rotate(${e.rot} ${X} ${Y})` : null })); }
    if (!e.lock) { const t = toS(...M.p(m, g.w / 2, 0)), c = toS(...M.p(m, g.w / 2, g.h / 2)), d = Math.hypot(t[0] - c[0], t[1] - c[1]) || 1, u = [(t[0] - c[0]) / d, (t[1] - c[1]) / d], q = [t[0] + u[0] * 26, t[1] + u[1] * 26]; out.push(sv('line', { class: 'sel', x1: t[0], y1: t[1], x2: q[0], y2: q[1] }), sv('circle', { class: 'hd', 'data-h': 'rot', cx: q[0], cy: q[1], r: big + 1, style: 'cursor:grab' })); }
  } else if (L.length > 1) { const b = boxOfEls(L), p = [toS(b[0], b[1]), toS(b[2], b[3])]; out.push(sv('rect', { class: 'selb', x: p[0][0], y: p[0][1], width: p[1][0] - p[0][0], height: p[1][1] - p[0][1] })); }
  if (A.guides) for (const g of A.guides) out.push(sv('line', g.v != null ? { class: 'guide', x1: toS(g.v, 0)[0], x2: toS(g.v, 0)[0], y1: 0, y2: C.h } : { class: 'guide', y1: toS(0, g.h)[1], y2: toS(0, g.h)[1], x1: 0, x2: C.w }));
  if (A.mq) out.push(sv('rect', { class: 'mq', x: Math.min(A.mq[0], A.mq[2]), y: Math.min(A.mq[1], A.mq[3]), width: Math.abs(A.mq[2] - A.mq[0]), height: Math.abs(A.mq[3] - A.mq[1]) }));
  if (A.ghost) { const [x0, y0, x1, y1] = A.ghost, a = toS(Math.min(x0, x1), Math.min(y0, y1)), b = toS(Math.max(x0, x1), Math.max(y0, y1)); if (A.tool === 'ellipse') out.push(sv('ellipse', { class: 'mq', cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, rx: (b[0] - a[0]) / 2, ry: (b[1] - a[1]) / 2 })); else if (A.tool === 'line') { const s = toS(x0, y0), t = toS(x1, y1); out.push(sv('line', { class: 'sel', x1: s[0], y1: s[1], x2: t[0], y2: t[1] })); } else out.push(sv('rect', { class: 'mq', x: a[0], y: a[1], width: b[0] - a[0], height: b[1] - a[1] })); out.push(sv('text', { class: 'dimt', x: (a[0] + b[0]) / 2, y: b[1] + 18 }, `${fmtU(Math.abs(x1 - x0), units())} × ${fmtU(Math.abs(y1 - y0), units())}`)); }
  if (A.pen && A.pen.pts.length) { const d = penD(A.pen, true); out.push(sv('path', { class: 'ptl', d: segsToD(parsePath(d).map(q => { const r = [q[0]]; for (let i = 1; i < q.length; i += 2) r.push(...toS(q[i], q[i + 1])); return r; })) })); A.pen.pts.forEach((p, i) => { const s = toS(p.x, p.y); out.push(sv('circle', { class: 'pt' + (i === 0 ? ' on' : ''), cx: s[0], cy: s[1], r: 5 })); }); }
  o.append(...out);
}
function dimLines(out) {
  const b = A.sel.length === 1 && selEls()[0] && cur().els.length > 1 ? elBox(selEls()[0]) : boardBox(cur()), p0 = toS(b[0], b[1]), p1 = toS(b[2], b[3]), off = 26, tk = 6; if (p1[0] - p0[0] < 26 || p1[1] - p0[1] < 14) return;
  const y = p1[1] + off, x = p0[0] - off, tw = fmtU(b[2] - b[0], units()), th = fmtU(b[3] - b[1], units());
  out.push(sv('path', { class: 'dim', d: `M${p0[0]} ${p1[1] + 7}V${y + tk}M${p1[0]} ${p1[1] + 7}V${y + tk}M${p0[0]} ${y}H${p1[0]}M${p0[0] - 4} ${y + 4}l8 -8M${p1[0] - 4} ${y + 4}l8 -8M${p0[0] - 7} ${p0[1]}H${x - tk}M${p0[0] - 7} ${p1[1]}H${x - tk}M${x} ${p0[1]}V${p1[1]}M${x - 4} ${p0[1] + 4}l8 -8M${x - 4} ${p1[1] + 4}l8 -8` }));
  out.push(sv('text', { class: 'dimt', x: (p0[0] + p1[0]) / 2, y: y + 4.5 }, tw)); const my = (p0[1] + p1[1]) / 2; out.push(sv('text', { class: 'dimt', x: x, y: my, transform: `rotate(-90 ${x} ${my})`, dy: 4.5 }, th));
}

/* ---------- pointers */
const ptrs = new Map(); let op = null;
const loc = e => { const r = C.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function pDown(e) {
  if (e.target.closest('.tools,.inline,.hint')) return; const gs = window.getSelection && getSelection(); if (gs && gs.removeAllRanges) gs.removeAllRanges(); closePops(); if (document.activeElement && document.activeElement !== C.el && document.activeElement.blur && !e.target.closest('.inline')) document.activeElement.blur(); closeInline();
  const p = loc(e); ptrs.set(e.pointerId, p); try { C.el.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; if (op && op.undo) cancelOp(); op = { k: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...A.view } }; return; }
  if (e.button === 1 || A.space || A.tool === 'hand') { op = { k: 'pan', p, v: { ...A.view } }; C.el.classList.add('pan'); return; }
  if (e.button !== 0) return;
  const w = toW(...p), hd = e.target.closest && e.target.closest('[data-h]'), nd = e.target.closest && e.target.closest('[data-n]');
  if (nd) return startNode(nd, e, w);
  if (hd) return startHandle(hd.getAttribute('data-h'), w, e);
  if (A.tool === 'text') { A.tool = 'select'; setTool('select'); const H = niceH(); const t = { id: uid(), type: 'text', text: 'Text', font: pk().f.main, H, color: refColor(), al: 'left', x: 0, y: 0, rot: 0 }; act(() => { if (!cur()) addBoard('Custom sign', []); t.x = w[0]; t.y = w[1] - H / 2; cur().els.push(t); A.sel = [t.id]; }); requestAnimationFrame(() => inlineText(t, true)); return; }
  if (['rect', 'ellipse', 'line'].includes(A.tool)) { const q = snapPt(w); op = { k: 'draw', s: q }; A.ghost = [...q, ...q]; dirty('ovl'); return; }
  if (A.tool === 'pen') { penDown(w, p); return; }
  if (A.edit) { const path = e.target.closest && e.target.closest('[data-id]'); if (!path || path.getAttribute('data-id') !== A.edit.id) { A.edit = null; hint(''); } else { dirty('ovl'); } }
  const gEl = e.target.closest && e.target.closest('[data-id]'), id = gEl && gEl.getAttribute('data-id');
  if (id) {
    const el = elById(id), rf = e.target.closest('[data-ref]'), ref = rf && gEl.contains(rf) && el.type === 'smart' ? rf.getAttribute('data-ref') : null;
    if (e.shiftKey) { A.sel = A.sel.includes(id) ? A.sel.filter(q => q !== id) : [...A.sel, id]; A.part = null; dirty('ovl', 'insp', 'left'); if (!A.sel.includes(id)) return; }
    else if (!A.sel.includes(id)) { A.sel = [id]; A.part = ref; dirty('ovl', 'insp', 'left'); } else if (A.sel.length === 1) { op = null; if (A.part !== ref) { A.part = ref; dirty('ovl', 'insp'); } }
    if (e.altKey && ref && !el.lock && (ref[0] === 'q' || ref[0] === 'm')) { const i = +ref.slice(2).split('.')[0], it = ref[0] === 'q' ? el.b.items[i] : el.b.arms[i]; if (it) { if (it.fit) { Object.assign(it, fitSym(el.b.shape, it.sym, (el.b.rim || 0) + (el.b.bw || 0) + (el.b.gap || 0), it.flip)); delete it.fit; } op = { k: 'part', el, it, q: ref[0] === 'q', s: w, o: ref[0] === 'q' ? [it.x != null ? it.x : .5, it.y != null ? it.y : .5] : [it.ox || 0, it.oy || 0], undo: snapshot(), moved: false }; return; } }
    const L = selEls().filter(q => !q.lock); if (!L.length) return;
    op = { k: 'move', s: w, p, L, o: L.map(q => [q.x, q.y]), b: boxOfEls(L), undo: snapshot(), moved: false, cand: snapCands(L) };
  } else { if (!e.shiftKey) { if (A.sel.length || A.part) { A.sel = []; A.part = null; dirty('insp', 'left'); } } op = { k: 'mq', p, base: e.shiftKey ? A.sel.slice() : [] }; dirty('ovl'); }
}
const niceH = () => { const s = refSize() * .12; const n = [20, 25, 30, 40, 50, 60, 70, 84, 100, 105, 126, 140, 150, 175, 200, 210, 250, 280, 300, 350, 400, 420, 500, 600]; return n.reduce((a, b) => Math.abs(b - s) < Math.abs(a - s) ? b : a, n[0]); };
function snapCands(L) { const xs = [], ys = []; for (const e of els()) { if (L.includes(e) || e.hide) continue; const b = elBox(e); xs.push(b[0], (b[0] + b[2]) / 2, b[2]); ys.push(b[1], (b[1] + b[3]) / 2, b[3]); } return { xs, ys }; }
function snapPt(w) { if (!A.snap) return w; const s = C.gridStep || 10, t = 6 / A.view.z; const gx = Math.round(w[0] / s) * s, gy = Math.round(w[1] / s) * s; return [Math.abs(gx - w[0]) < t ? gx : w[0], Math.abs(gy - w[1]) < t ? gy : w[1]]; }
function pMove(e) {
  if (!ptrs.has(e.pointerId)) { if (A.tool === 'pen' && A.pen) { A.pen.cur = toW(...loc(e)); dirty('ovl'); } return; }
  const p = loc(e); ptrs.set(e.pointerId, p); if (!op) return; const w = toW(...p);
  if (op.k === 'pinch') { if (ptrs.size < 2) return; const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = d / (op.d || 1), z = clamp(op.v.z * k, .004, 20), r = z / op.v.z; A.view = { z, x: c[0] - (op.c[0] - op.v.x) * r, y: c[1] - (op.c[1] - op.v.y) * r }; dirty('canvas', 'status'); }
  else if (op.k === 'pan') { A.view.x = op.v.x + p[0] - op.p[0]; A.view.y = op.v.y + p[1] - op.p[1]; dirty('canvas'); }
  else if (op.k === 'move') {
    if (!op.moved && Math.hypot(p[0] - op.p[0], p[1] - op.p[1]) < 4) return; op.moved = true; let dx = w[0] - op.s[0], dy = w[1] - op.s[1]; if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    A.guides = []; if (A.snap && !e.altKey) { const t = 7 / A.view.z, fx_ = (vals, cands) => { let best = null; for (const v of vals) for (const c of cands) { const d = c - v; if (Math.abs(d) < t && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, c }; } return best; }; const b = op.b, sx = fx_([b[0] + dx, (b[0] + b[2]) / 2 + dx, b[2] + dx], op.cand.xs), sy = fx_([b[1] + dy, (b[1] + b[3]) / 2 + dy, b[3] + dy], op.cand.ys); if (sx) { dx += sx.d; A.guides.push({ v: sx.c }); } if (sy) { dy += sy.d; A.guides.push({ h: sy.c }); } }
    op.L.forEach((q, i) => { q.x = op.o[i][0] + dx; q.y = op.o[i][1] + dy; }); dirty('canvas');
  } else if (op.k === 'mq') { A.mq = [op.p[0], op.p[1], p[0], p[1]]; const a = toW(Math.min(op.p[0], p[0]), Math.min(op.p[1], p[1])), b = toW(Math.max(op.p[0], p[0]), Math.max(op.p[1], p[1])); A.sel = [...new Set([...op.base, ...els().filter(q => !q.hide && !q.lock).filter(q => { const z = elBox(q); return z[0] < b[0] && z[2] > a[0] && z[1] < b[1] && z[3] > a[1]; }).map(q => q.id)])]; dirty('ovl'); }
  else if (op.k === 'draw') { let q = snapPt(w); if (e.shiftKey && A.tool !== 'line') { const d = Math.max(Math.abs(q[0] - op.s[0]), Math.abs(q[1] - op.s[1])); q = [op.s[0] + Math.sign(q[0] - op.s[0]) * d, op.s[1] + Math.sign(q[1] - op.s[1]) * d]; } else if (e.shiftKey) { const an = Math.round(Math.atan2(q[1] - op.s[1], q[0] - op.s[0]) / (Math.PI / 12)) * Math.PI / 12, d = Math.hypot(q[0] - op.s[0], q[1] - op.s[1]); q = [op.s[0] + d * Math.cos(an), op.s[1] + d * Math.sin(an)]; } A.ghost = [...op.s, ...q]; dirty('ovl'); }
  else if (op.k === 'part') { op.moved = true; const b = op.el.b, dx = w[0] - op.s[0], dy = w[1] - op.s[1]; if (op.q) { op.it.x = rnd(op.o[0] + dx / b.w, 4); op.it.y = rnd(op.o[1] + dy / (b.h || b.w * (shapeAspect[b.shape] || 1)), 4); } else { op.it.ox = rnd(op.o[0] + dx / b.H, 3); op.it.oy = rnd(op.o[1] + dy / b.H, 3); } dirty('canvas'); }
  else if (op.k === 'handle') moveHandle(w, e); else if (op.k === 'node') moveNode(w, e); else if (op.k === 'pen') { const q = A.pen.pts[A.pen.pts.length - 1]; if (Math.hypot(p[0] - op.p[0], p[1] - op.p[1]) > 4) { q.hx = w[0] - q.x; q.hy = w[1] - q.y; dirty('ovl'); } }
}
function pUp(e) {
  ptrs.delete(e.pointerId); const o = op; if (!o) return; if (o.k === 'pinch') { if (ptrs.size < 2) op = null; return; } op = null; C.el.classList.remove('pan');
  if (o.k === 'move' && o.moved) { pushUndo(o.undo); A.guides = null; touched(); } else if (o.k === 'handle' && o.moved) { pushUndo(o.undo); touched(); } else if ((o.k === 'node' || o.k === 'part') && o.moved) { pushUndo(o.undo); touched(); }
  else if (o.k === 'mq') { A.mq = null; A.part = null; dirty('ovl', 'insp', 'left'); }
  else if (o.k === 'draw') { const [x0, y0, x1, y1] = A.ghost; A.ghost = null; const t = A.tool; setTool('select'); let w = Math.abs(x1 - x0), hh = Math.abs(y1 - y0); const min = 6 / A.view.z; if (w < min && hh < min) { w = refSize() * .3; hh = w * .6; } const x = Math.min(x0, x1), y = Math.min(y0, y1); act(() => { if (!cur()) addBoard('Custom sign', []); const el = t === 'line' ? (() => { const d = `M${fx(x0)} ${fx(y0)}L${fx(x1)} ${fx(y1)}`, b = pathBounds(d); return { id: uid(), type: 'path', x: b[0], y: b[1], d, fill: null, stroke: refColor(), sw: Math.max(4, refSize() * .012), lc: 'butt', rot: 0, name: 'Line' }; })() : { id: uid(), type: 'shape', shape: t === 'ellipse' ? 'oval' : 'rect', x, y, w: Math.max(1, w), h: Math.max(1, hh), r: t === 'rect' ? Math.min(w, hh) * .06 : 0, fill: cur().els.length ? refColor() : '#0b4f9e', bc: '#ffffff', bw: 0, inset: 0, rot: 0 }; cur().els.push(el); A.sel = [el.id]; A.part = null; }); if (cur().els.length === 1) fitView(); }
  A.guides = null; dirty('ovl', 'insp');
}
function cancelOp() { if (op && op.undo) { A.doc = JSON.parse(op.undo); touched(); } op = null; A.guides = null; A.mq = null; A.ghost = null; C.el.classList.remove('pan'); }
function startHandle(k, w, e) { const el = selEls()[0]; if (!el) return; const g = elGeo(el); op = { k: 'handle', h: k, el, s: w, m: elM(el, g), g: { w: g.w, h: g.h }, orig: clone(el), undo: snapshot(), moved: false, c: M.p(elM(el, g), g.w / 2, g.h / 2) }; }
function moveHandle(w, e) {
  const o = op, { el, orig, g } = o; o.moved = true;
  if (o.h === 'rot') { let a = Math.atan2(w[1] - o.c[1], w[0] - o.c[0]) * 180 / Math.PI + 90; if (e.shiftKey) a = Math.round(a / 15) * 15; else for (const q of [0, 90, 180, 270, -90, 45, -45]) if (Math.abs(((a - q + 540) % 360) - 180) < 2.5) a = q; el.rot = rnd(((a % 360) + 360) % 360, 1); dirty('canvas'); return; }
  const flipx = orig.flip ? -1 : 1, rotM = M.r(-(orig.rot || 0)), d = M.p(rotM, w[0] - o.s[0], w[1] - o.s[1]), hx = HP[o.h][0], hy = HP[o.h][1]; let nw = g.w, nh = g.h; const dx = d[0] * flipx;
  if (hx === 1) nw = g.w + dx; else if (hx === 0) nw = g.w - dx; if (hy === 1) nh = g.h + d[1]; else if (hy === 0) nh = g.h - d[1];
  const corner = hx !== .5 && hy !== .5, uni = corner && (['smart', 'symbol', 'arrow', 'shield', 'text', 'group'].includes(el.type) || (e.shiftKey ? el.type !== 'image' : el.type === 'image'));
  let sx = Math.max(.02, nw / g.w), sy = Math.max(.02, nh / g.h); if (!corner) { if (hx === .5) sx = 1; if (hy === .5) sy = 1; } if (uni) { const k = Math.abs(sx - 1) > Math.abs(sy - 1) ? sx : sy; sx = sy = k; }
  Object.keys(el).forEach(k => { if (!(k in orig)) delete el[k]; }); Object.assign(el, clone(orig));
  if (el.type === 'smart' && !corner) { if (hx === 1) el.b.minW = Math.round(Math.max(0, nw)); if (hy === 1) el.b.minH = Math.round(Math.max(0, nh)); }
  else if (el.type === 'group' && !corner) scaleEl(el, sx, sy); else scaleEl(el, sx, sy);
  const ng = elGeo(el), ax = e.altKey ? .5 : hx === .5 ? .5 : 1 - hx, ay = e.altKey ? .5 : hy === .5 ? .5 : 1 - hy; const want = M.p(o.m, ax * g.w, ay * g.h), have = M.p(elM(el, ng), ax * ng.w, ay * ng.h); el.x += want[0] - have[0]; el.y += want[1] - have[1]; dirty('canvas');
}
/* pointer capture redirects clicks to the sheet, so look up what is really there */
const under = e => document.elementFromPoint(e.clientX, e.clientY) || e.target;
function pDbl(e) {
  if (A.tool !== 'select' || e.target.closest('.tools,.inline')) return; const tg = under(e), gEl = tg.closest('[data-id]'); if (A.edit && gEl && gEl.getAttribute('data-id') === A.edit.id) { insertNode(toW(...loc(e))); return; } if (!gEl) return; const el = elById(gEl.getAttribute('data-id')); if (!el || el.lock) return;
  if (el.type === 'text') inlineText(el); else if (el.type === 'path') startEdit(el); else if (el.type === 'shield') inlineProp(el, 'text'); else if (el.type === 'smart') { const rf = tg.closest('[data-ref]'), ref = rf && rf.getAttribute('data-ref'); if (ref) { A.part = ref; inlinePart(el, ref); } } else if (el.type === 'group') toast('Ungroup (Ctrl+Shift+G) to edit the pieces.');
}

/* ---------- editing text in place */
let inl = null;
function closeInline(cancel) { if (!inl) return; const q = inl; inl = null; q.box.remove(); if (cancel && q.cancel) q.cancel(); dirty('insp'); }
function openInline(rect, value, set, multi) {
  closeInline(); const u = snapshot(), x = clamp(rect[0] - 10, 6, Math.max(6, C.w - 230)), y = clamp(rect[1] + rect[3] / 2 - 20, 6, Math.max(6, C.h - 50)), box = h(multi ? 'textarea.inline' : 'input.inline', { value, style: { left: x + 'px', top: y + 'px', width: clamp(rect[2] + 20, 210, Math.max(210, C.w - x - 12)) + 'px' }, 'aria-label': 'Edit text', spellcheck: 'false' });
  if (multi) box.rows = Math.max(2, value.split('\n').length); let changed = false;
  box.addEventListener('input', () => { changed = true; act(() => set(box.value), 'inline', { insp: false }); }); box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { if (changed) { A.doc = JSON.parse(u); hist.u.pop(); touched(); } closeInline(); C.el.focus(); } else if (e.key === 'Enter' && (!multi || e.ctrlKey || e.metaKey)) { closeInline(); C.el.focus(); } }); box.addEventListener('blur', () => { if (inl && inl.box === box) closeInline(); }); ['pointerdown', 'dblclick'].forEach(t => box.addEventListener(t, e => e.stopPropagation()));
  C.el.append(box); inl = { box }; box.focus(); box.select();
}
const rectOfPoly = p => { const b = emptyB(); p.forEach(q => growB(b, ...q)); return [b[0], b[1], b[2] - b[0], b[3] - b[1]]; };
function inlineText(el, sel) { const g = elGeo(el); openInline(rectOfPoly(poly(elM(el, g), g.w, g.h)), el.text, v => { const e = elById(el.id); if (e) e.text = v; }, true); }
function inlineProp(el, k) { const g = elGeo(el); openInline(rectOfPoly(poly(elM(el, g), g.w, g.h)), el[k] || '', v => { const e = elById(el.id); if (e) e[k] = v; }); }
function partAccess(b, ref) {
  const [k, rest] = [ref[0], ref.slice(2)], n = rest.split('.').map(Number);
  if (k === 'l') { if (b.columns) { const s = b.columns[n[0]] && b.columns[n[0]].sections[n[1]]; return s && s.lines[n[2]] ? [s.lines[n[2]], 't'] : null; } return b.lines && b.lines[n[2]] ? [b.lines[n[2]], 't'] : null; }
  if (k === 't') return b.tabs && b.tabs[n[0]] ? [b.tabs[n[0]], 't'] : null; if (k === 'h') return b.title && b.title[n[0]] ? [b.title[n[0]], 't'] : null; if (k === 'f') return b.foot && b.foot[n[0]] ? [b.foot[n[0]], 't'] : null;
  if (k === 'm') { const a = b.arms && b.arms[n[0]]; return a && n.length > 1 && a.lines[n[1]] ? [a.lines[n[1]], 't'] : a && a.lines[0] ? [a.lines[0], 't'] : null; } if (k === 'p') { const s = b.subs && b.subs[n[0]]; return s && s.lines[n[1]] ? [s.lines[n[1]], 't'] : null; }
  if (k === 'q') { const q = b.items && b.items[n[0]]; return q && q.t != null ? [q, 't'] : null; } if (k === 'k') { const q = b.items && b.items[n[0]]; return q ? [q, 't'] : null; } if (k === 'x') return [b, rest]; if (k === 'i') return b.lanes && b.lanes[n[0]] ? [b.lanes[n[0]], 't'] : null; return null;
}
function inlinePart(el, ref) {
  let r = ref; if (r[0] === 's' || r[0] === 'a' || r[0] === 'n') { r = 'l:' + r.slice(2) + '.0'; } const a = partAccess(el.b, r); if (!a) return; const p = partPoly(el, r) || partPoly(el, ref); if (!p) return; A.part = r; dirty('ovl');
  openInline(rectOfPoly(p), a[0][a[1]] || '', v => { const e = elById(el.id), q = e && partAccess(e.b, r); if (q) q[0][q[1]] = v; }, el.b.b === 'sign' && r[0] === 'q');
}

/* ---------- pen */
function penD(p, preview) { const P_ = p.pts.map(q => ({ ...q })); if (preview && p.cur) P_.push({ x: p.cur[0], y: p.cur[1] }); let d = `M${fx(P_[0].x)} ${fx(P_[0].y)}`; const seg = (a, b) => { const ha = a.hx || a.hy, hb = b.hx || b.hy; return ha || hb ? `C${fx(a.x + (a.hx || 0))} ${fx(a.y + (a.hy || 0))} ${fx(b.x - (b.hx || 0))} ${fx(b.y - (b.hy || 0))} ${fx(b.x)} ${fx(b.y)}` : `L${fx(b.x)} ${fx(b.y)}`; }; for (let i = 1; i < P_.length; i++) d += seg(P_[i - 1], P_[i]); if (p.closed) d += seg(P_[P_.length - 1], P_[0]) + 'Z'; return d; }
function penDown(w, p) { const q = snapPt(w); if (!A.pen) A.pen = { pts: [] }; const f = A.pen.pts[0]; if (f && A.pen.pts.length > 2) { const s = toS(f.x, f.y); if (Math.hypot(s[0] - p[0], s[1] - p[1]) < 11) { A.pen.closed = true; penDone(); return; } } A.pen.pts.push({ x: q[0], y: q[1], hx: 0, hy: 0 }); op = { k: 'pen', p }; dirty('ovl'); }
function penDone() { const p = A.pen; A.pen = null; setTool('select'); if (!p || p.pts.length < 2) return; const d = penD(p), b = pathBounds(d); act(() => { if (!cur()) addBoard('Custom sign', []); const e = { id: uid(), type: 'path', x: b[0], y: b[1], d, fill: p.closed ? refColor() : null, stroke: p.closed ? null : refColor(), sw: p.closed ? 0 : Math.max(4, refSize() * .012), lc: 'round', lj: 'round', rot: 0, name: 'Shape' }; cur().els.push(e); A.sel = [e.id]; A.part = null; }); }

/* ---------- outline points */
function startEdit(el) { const g = elGeo(el), m = M.mul(elM(el, g), M.t(-(g.ox || 0), -(g.oy || 0))); act(() => { el.d = xfPath(el.d, m); el.rot = 0; el.flip = el.flipY = false; const b = pathBounds(el.d); el.x = b[0]; el.y = b[1]; }, 'edit' + el.id); A.edit = { id: el.id, i: -1 }; A.sel = [el.id]; hint('Drag points and handles. Double-click a line to add a point, Alt-click to switch corner and curve, Delete removes.'); dirty('ovl'); }
function nodeOverlay(out) {
  const e = elById(A.edit.id); if (!e || e.type !== 'path') { A.edit = null; return; } const segs = parsePath(e.d); let prev = null;
  const line = (a, b) => { const s = toS(...a), t = toS(...b); out.push(sv('line', { class: 'ptl', x1: s[0], y1: s[1], x2: t[0], y2: t[1] })); }; const dots = [];
  segs.forEach((q, i) => { if (q[0] === 'Z') return; const pt = [q[q.length - 2], q[q.length - 1]]; if (q[0] === 'C') { if (prev && (A.edit.i === i - 1 || A.edit.i === i)) line(prev, [q[1], q[2]]); if (A.edit.i === i || A.edit.i === i - 1) line(pt, [q[3], q[4]]); if (A.edit.i === i || A.edit.i === i - 1) for (const k of [1, 3]) { const s = toS(q[k], q[k + 1]); dots.push(sv('rect', { class: 'pt', 'data-n': i + ':' + k, x: s[0] - 4, y: s[1] - 4, width: 8, height: 8, style: 'cursor:move' })); } } const s = toS(...pt); dots.push(sv('circle', { class: 'pt' + (A.edit.i === i ? ' on' : ''), 'data-n': i + ':p', cx: s[0], cy: s[1], r: 5.5, style: 'cursor:move' })); prev = pt; });
  out.push(sv('path', { class: 'ptl', d: segsToD(segs.map(q => { const r = [q[0]]; for (let i = 1; i < q.length; i += 2) r.push(...toS(q[i], q[i + 1])); return r; })) }), ...dots);
}
const setSegs = (e, segs) => { e.d = segsToD(segs); const b = pathBounds(e.d); e.x = b[0]; e.y = b[1]; };
function startNode(nd, ev, w) {
  const [i, k] = nd.getAttribute('data-n').split(':'), e = elById(A.edit.id), idx = +i; if (ev.altKey && k === 'p') { act(() => toggleNode(e, idx)); return; }
  A.edit.i = idx; op = { k: 'node', i: idx, h: k, e, s: w, segs: parsePath(e.d).map(q => q.slice()), undo: snapshot(), moved: false }; dirty('ovl');
}
function moveNode(w, ev) {
  const o = op; o.moved = true; const segs = o.segs.map(q => q.slice()), q = segs[o.i]; let tx = w[0], ty = w[1]; if (A.snap && !ev.altKey) [tx, ty] = snapPt(w);
  if (o.h === 'p') { const ox = q[q.length - 2], oy = q[q.length - 1], dx = tx - ox, dy = ty - oy; q[q.length - 2] = tx; q[q.length - 1] = ty; if (q[0] === 'C') { q[3] += dx; q[4] += dy; } const nx = segs[o.i + 1]; if (nx && nx[0] === 'C') { nx[1] += dx; nx[2] += dy; } if (q[0] === 'M') { let j = o.i + 1; while (j < segs.length && segs[j][0] !== 'M' && segs[j][0] !== 'Z') j++; const l = segs[j - 1]; if (segs[j] && segs[j][0] === 'Z' && l && l !== q && Math.hypot(l[l.length - 2] - ox, l[l.length - 1] - oy) < .01) { l[l.length - 2] = tx; l[l.length - 1] = ty; if (l[0] === 'C') { l[3] += dx; l[4] += dy; } } } }
  else { const k = +o.h; q[k] = w[0]; q[k + 1] = w[1]; }
  setSegs(o.e, segs); dirty('canvas');
}
function toggleNode(e, i) { const segs = parsePath(e.d).map(q => q.slice()), q = segs[i], prev = segs[i - 1], nx = segs[i + 1], P_ = s => [s[s.length - 2], s[s.length - 1]]; const pt = P_(q); if (q[0] === 'C' || (nx && nx[0] === 'C')) { if (q[0] === 'C') segs[i] = ['L', ...pt]; if (nx && nx[0] === 'C') segs[i + 1] = ['L', ...P_(nx)]; } else { const a = prev && prev[0] !== 'Z' ? P_(prev) : pt, b = nx && nx[0] !== 'Z' ? P_(nx) : pt, vx = (b[0] - a[0]) / 4, vy = (b[1] - a[1]) / 4; if (q[0] === 'L') segs[i] = ['C', a[0] + (pt[0] - a[0]) / 3, a[1] + (pt[1] - a[1]) / 3, pt[0] - vx, pt[1] - vy, ...pt]; if (nx && nx[0] === 'L') { const c = P_(nx); segs[i + 1] = ['C', pt[0] + vx, pt[1] + vy, c[0] - (c[0] - pt[0]) / 3, c[1] - (c[1] - pt[1]) / 3, ...c]; } } setSegs(e, segs); }
function insertNode(w) {
  const e = elById(A.edit.id); if (!e) return; const segs = parsePath(e.d).map(q => q.slice()); let best = null, prev = null, start = null;
  segs.forEach((q, i) => { let a = prev, pts; if (q[0] === 'M') { prev = start = [q[1], q[2]]; return; } if (q[0] === 'Z') { pts = t => [lerp(a[0], start[0], t), lerp(a[1], start[1], t)]; } else if (q[0] === 'L') pts = t => [lerp(a[0], q[1], t), lerp(a[1], q[2], t)]; else pts = t => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * q[1] + 3 * u * t * t * q[3] + t * t * t * q[5], u * u * u * a[1] + 3 * u * u * t * q[2] + 3 * u * t * t * q[4] + t * t * t * q[6]]; }; for (let k = 1; k < 40; k++) { const p = pts(k / 40), d = Math.hypot(p[0] - w[0], p[1] - w[1]); if (!best || d < best.d) best = { d, i, t: k / 40, p, a, q }; } prev = q[0] === 'Z' ? start : [q[q.length - 2], q[q.length - 1]]; });
  if (!best || best.d * A.view.z > 16) return; act(() => { const { i, t, p, a, q } = best; if (q[0] === 'C') { const l = (u, v) => [lerp(u[0], v[0], t), lerp(u[1], v[1], t)], b = [q[1], q[2]], c = [q[3], q[4]], d = [q[5], q[6]], ab = l(a, b), bc = l(b, c), cd = l(c, d), abc = l(ab, bc), bcd = l(bc, cd); segs.splice(i, 1, ['C', ...ab, ...abc, ...p], ['C', ...bcd, ...cd, ...d]); } else segs.splice(i, 0, ['L', ...p]); setSegs(e, segs); A.edit.i = i; });
}
function deleteNode() { const e = elById(A.edit.id); if (!e || A.edit.i < 0) return; const segs = parsePath(e.d).map(q => q.slice()); if (segs.filter(q => q[0] !== 'Z').length <= 2) { A.edit = null; del(); return; } act(() => { const i = A.edit.i, q = segs[i]; if (q[0] === 'M' && segs[i + 1] && segs[i + 1][0] !== 'Z') { const n = segs[i + 1]; segs.splice(i, 2, ['M', n[n.length - 2], n[n.length - 1]]); } else segs.splice(i, 1); setSegs(e, segs); A.edit.i = -1; }); }
function addSymbol(id, at) { const s = refSize() * .22; addEl({ id: uid(), type: 'symbol', sym: id, w: rnd(s, 0), color: refColor(), bg: refBg(), x: 0, y: 0, rot: 0 }, at); }

/* ---------- context menu */
function ctxMenu(e) {
  const g = under(e).closest('[data-id]'); if (g) { const id = g.getAttribute('data-id'); if (!A.sel.includes(id)) { A.sel = [id]; A.part = null; dirty('ovl', 'insp', 'left'); flush(); } } const L = selEls(), one = L[0], many = L.length > 1;
  const items = L.length ? [['Copy', copyKeys, 'Ctrl C'], ['Duplicate', dup, 'Ctrl D'], ['Delete', del, 'Del'], null, ['Bring to front', () => arrange('front'), '⇧ ]'], ['Send to back', () => arrange('back'), '⇧ ['], null, ...(many ? [['Group', group, 'Ctrl G'], ['Combine: union', () => boolOp('union')], ['Combine: subtract', () => boolOp('sub')], ['Combine: intersect', () => boolOp('inter')]] : []), ...(one.type === 'group' ? [['Ungroup', ungroup, 'Ctrl ⇧ G']] : []), ...(one.type === 'path' && !many ? [['Edit outline', () => startEdit(one)]] : []), ['Convert to shapes', convertSel], ['Save as pictogram…', saveSymbol], [one.lock ? 'Unlock' : 'Lock', () => act(() => L.forEach(q => { q.lock = !one.lock; }))], ['Move to a new sign', () => act(() => { const list = els().filter(q => A.sel.includes(q.id)); cur().els = cur().els.filter(q => !list.includes(q)); addBoard(elName(list[0]), list); fitView(); })]] : [['Paste', () => pasteEls(A.clip), 'Ctrl V'], ['Select all', selectAll, 'Ctrl A'], null, ['Zoom to fit', () => fitView(), '0'], [A.dims ? 'Hide dimensions' : 'Show dimensions', () => { A.dims = !A.dims; dirty('canvas'); }], [A.grid ? 'Hide grid' : 'Show grid', () => { A.grid = !A.grid; dirty('canvas'); }]];
  if (one && !many && one.type === 'smart') { const rf = under(e).closest('[data-ref]'), ref = rf && g && g.contains(rf) ? rf.getAttribute('data-ref') : null, pm = ref ? partMenu(one, ref) : null; if (pm) { A.part = ref; dirty('ovl', 'insp'); items.unshift(...pm, null); } }
  openMenu({ left: e.clientX, top: e.clientY, bottom: e.clientY, right: e.clientX, width: 0 }, items);
}
/* actions for the piece of a built sign under the pointer */
function partMenu(el, ref) {
  const b = el.b, n = ref.slice(2).split('.').map(Number), at = { left: innerWidth / 2 - 110, right: innerWidth / 2, top: 120, bottom: 120, width: 0 }, M_ = [];
  const acc = partAccess(b, ref); if (acc && acc[0][acc[1]] != null) M_.push(['Edit text', () => inlinePart(el, ref), 'Enter']);
  if (ref[0] === 'l') { const arr = b.columns ? b.columns[n[0]].sections[n[1]].lines : b.lines; if (arr) { M_.push(['Add line below', () => { act(() => arr.splice(n[2] + 1, 0, ln_('New line'))); const r2 = ref.slice(0, ref.lastIndexOf('.') + 1) + (n[2] + 1); requestAnimationFrame(() => requestAnimationFrame(() => inlinePart(el, r2))); }]); if (arr.length > 1) M_.push(['Remove line', () => act(() => { arr.splice(n[2], 1); A.part = null; })]); } }
  if (b.columns && 'lsan'.includes(ref[0])) { const q = b.columns[n[0]].sections, s = q[n[1]]; M_.push(['Change arrow…', () => pickArrow(at, s.arrow, k => act(() => { s.arrow = k; }), 1)], ['Add section below', () => act(() => q.splice(n[1] + 1, 0, { arrow: 'right', lines: [ln_('New place')] }))]); if (q.length > 1) M_.push(['Remove section', () => act(() => { q.splice(n[1], 1); A.part = null; })]); }
  if (ref[0] === 'm') { const a = b.arms[n[0]]; M_.push(['Mirror this arm', () => act(() => { a.a = -(a.a || 0); })]); if (b.arms.length > 1) M_.push(['Remove arm', () => act(() => { b.arms.splice(n[0], 1); A.part = null; })]); }
  return M_.length ? M_ : null;
}
function copyKeys() { const s = copySel(); if (s && navigator.clipboard) navigator.clipboard.writeText(s).catch(() => 0); toast('Copied'); }
function selectAll() { A.sel = els().filter(e => !e.hide && !e.lock).map(e => e.id); A.part = null; dirty('ovl', 'insp', 'left'); }

/* ---------- keyboard */
function initKeys() {
  const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' && !['range', 'checkbox', 'button', 'color'].includes(t.type) || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); };
  addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 's') { e.preventDefault(); saveProject(e.shiftKey); return; } if (mod && k === 'o') { e.preventDefault(); openProject(); return; } if (mod && k === 'e') { e.preventDefault(); openExport(); return; }
    if (e.key === 'Escape') { if ($('.scrim')) { closeDialog(); return; } if ($('.pop')) { closePops(); return; } if (op) { cancelOp(); dirty('canvas'); return; } if (A.pen) { A.pen = null; setTool('select'); return; } if (A.edit) { A.edit = null; hint(''); dirty('ovl'); return; } if (A.mode !== 'design' && !typing(e)) { setMode('design'); return; } if (!typing(e)) { A.sel = []; A.part = null; setTool('select'); dirty('insp', 'left'); } return; }
    if (typing(e) || $('.scrim')) return;
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; } if (mod && k === 'y') { e.preventDefault(); redo(); return; }
    if (A.mode !== 'design') { if (A.mode === 'drive' && e.code === 'Space') { e.preventDefault(); driveToggle(); } return; }
    if (e.code === 'Space') { if (!A.space) { A.space = true; C.el.classList.add('hand'); } if (e.target === document.body || e.target === C.el) e.preventDefault(); return; }
    if (mod && k === 'a') { e.preventDefault(); selectAll(); } else if (mod && k === 'd') { e.preventDefault(); dup(); } else if (mod && k === 'g') { e.preventDefault(); e.shiftKey ? ungroup() : group(); } else if (mod) return;
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (A.edit && A.edit.i >= 0) deleteNode(); else del(); } else if (e.key === 'Enter') { if (A.pen) penDone(); else if (selEls().length === 1) { const s = selEls()[0]; if (s.type === 'text') { e.preventDefault(); inlineText(s); } else if (s.type === 'smart' && A.part) { e.preventDefault(); inlinePart(s, A.part); } } }
    else if (e.key.startsWith('Arrow') && A.sel.length) { e.preventDefault(); const s = e.altKey ? 1 : e.shiftKey ? 50 : 5, dx = { ArrowLeft: -s, ArrowRight: s }[e.key] || 0, dy = { ArrowUp: -s, ArrowDown: s }[e.key] || 0; act(() => selEls().forEach(q => { if (!q.lock) { q.x += dx; q.y += dy; } }), 'nudge'); }
    else if (k === ']') arrange(e.shiftKey ? 'front' : 'up'); else if (k === '[') arrange(e.shiftKey ? 'back' : 'down'); else if (k === '}') arrange('front'); else if (k === '{') arrange('back');
    else if (k === '0') fitView(); else if (k === '+' || k === '=') zoomAt(C.w / 2, C.h / 2, 1.25); else if (k === '-') zoomAt(C.w / 2, C.h / 2, .8);
    else if (k === 'pagedown' || k === 'pageup') { e.preventDefault(); stepBoard(k === 'pagedown' ? 1 : -1); } else if (k === '?') openHelp();
    else { const t = { v: 'select', h: 'hand', t: 'text', r: 'rect', o: 'ellipse', l: 'line', p: 'pen' }[k]; if (t) setTool(t); }
  });
  addEventListener('keyup', e => { if (e.code === 'Space') { A.space = false; C.el.classList.toggle('hand', A.tool === 'hand'); } });
  document.addEventListener('copy', e => { if (typing(e) || A.mode !== 'design' || String(getSelection())) return; const s = copySel(); if (s) { e.clipboardData.setData('text/plain', s); e.preventDefault(); toast('Copied'); } });
  document.addEventListener('cut', e => { if (typing(e) || A.mode !== 'design') return; const s = copySel(); if (s) { e.clipboardData.setData('text/plain', s); e.preventDefault(); del(); } });
  document.addEventListener('paste', e => { if (typing(e) || A.mode !== 'design' || $('.scrim')) return; const f = [...(e.clipboardData.files || [])]; if (f.length) { e.preventDefault(); f.forEach(q => importFile(q)); return; } const t = e.clipboardData.getData('text/plain'); if (t && t.startsWith('{"gantry"')) { e.preventDefault(); try { pasteEls(JSON.parse(t).els); } catch (_) { /* not ours */ } } else if (/^\s*<svg[\s>]/i.test(t)) { e.preventDefault(); try { addSvg(importSvg(t), 'Pasted drawing'); } catch (x) { toast(x.message, 1); } } else if (A.clip) { e.preventDefault(); pasteEls(A.clip); } });
}
