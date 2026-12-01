/* ------------------------------------------------------------------ application state */
const A = { doc: null, sel: [], part: null, tool: 'select', view: { x: 0, y: 0, z: .1 }, mode: 'design', tab: 'signs', addMode: 'new', group: 'dir', q: '', symq: '', symc: 'all', dims: true, grid: true, snap: true, images: {}, fonts: {}, clip: null, edit: null, saved: true, lastLine: null, drive: null, sheet: null, batch: null };
const IN_FRAME = typeof window !== 'undefined' && !!window.claude;
const newDoc = () => ({ app: 'gantry', v: 1, name: 'Untitled project', pack: 'de', units: 'mm', boards: [], cur: null });
const cur = () => A.doc.boards.find(b => b.id === A.doc.cur) || A.doc.boards[0];
const pk = () => packOf(A.doc.pack);
const els = () => (cur() ? cur().els : []);
const elById = id => els().find(e => e.id === id);
const selEls = () => A.sel.map(elById).filter(Boolean);
const units = () => A.doc.units || 'mm';

/* ---------- undo */
const hist = { u: [], r: [], key: null, t: 0 };
const snapshot = () => JSON.stringify(A.doc);
function pushUndo(s) { hist.u.push(s || snapshot()); if (hist.u.length > 150) hist.u.shift(); hist.r = []; }
function act(fn, key, o = {}) {
  const now = Date.now();
  if (!(key && hist.key === key && now - hist.t < 1500)) pushUndo();
  hist.key = key || null; hist.t = now; fn(); touched(o);
}
function touched(o = {}) {
  A.saved = false; C.grew = true; autosave(); dirty('canvas', 'strip', 'top', 'status');
  if (o.insp !== false) dirty('insp'); if (A.tab === 'layers') dirty('left');
}
function undo() { if (!hist.u.length) return; hist.r.push(snapshot()); restore(hist.u.pop()); }
function redo() { if (!hist.r.length) return; hist.u.push(snapshot()); restore(hist.r.pop()); }
function restore(s) { const was = JSON.stringify([A.doc.packs, A.doc.syms]); A.doc = JSON.parse(s); if (JSON.stringify([A.doc.packs, A.doc.syms]) !== was) useOwn(A.doc); hist.key = null; A.sel = A.sel.filter(elById); A.part = null; closeInline(true); A.edit = null; touched(); dirty('left'); }

/* ---------- redraw scheduling */
const _dirty = new Set(); let _raf = 0;
function dirty(...k) { k.forEach(x => _dirty.add(x)); if (!_raf) _raf = requestAnimationFrame(flush); }
function flush() {
  _raf = 0; const d = new Set(_dirty); _dirty.clear(); const all = d.has('all');
  if (all || d.has('top')) drawTop(); if (all || d.has('rail')) drawRail(); if (all || d.has('left')) drawLeft();
  if (all || d.has('canvas')) drawCanvas(); else if (d.has('ovl')) drawOverlay();
  if (all || d.has('strip')) drawStrip(); if (all || d.has('insp')) drawInspector(); if (all || d.has('status')) drawStatus(); if (d.has('mode')) drawMode();
}

/* ---------- element geometry */
const _geoC = new Map();
function elGeo(el) {
  const { x, y, rot, name, lock, hide, ...rest } = el, key = JSON.stringify(rest), c = _geoC.get(el.id);
  if (c && c.key === key) return c.g;
  const g = calcGeo(el); _geoC.set(el.id, { key, g }); return g;
}
function shapeNodes(e) {
  const { w, h: hh } = e, r = e.r || 0, s = e.shape || 'rect', bw = e.bw || 0, ins = e.inset || 0, n = [];
  const D_ = k => shapeD(s, w, hh, r, k);
  if (e.fill) n.push(P(D_(0), e.fill));
  if (bw && e.bc) { if (ins || !e.fill) n.push(s === 'crossbuck' ? P(D_(ins), e.bc) : P(D_(ins) + D_(ins + bw), e.bc, { er: 1 })); else { n.length = 0; n.push(P(D_(0), e.bc), P(D_(bw), e.fill)); } }
  return n;
}
function calcGeo(e) {
  switch (e.type) {
    case 'smart': return buildSmart(e.b);
    case 'shape': return { w: e.w, h: e.h, nodes: shapeNodes(e) };
    case 'text': {
      const o = { font: e.font, H: e.H, color: e.color, track: e.track || 0, sx: e.sx || 1, it: e.it }, lines = String(e.text || ' ').split('\n').map(t => e.upper ? t.toLocaleUpperCase() : t), lh = e.H * (e.lh || 1.65), ws = lines.map(t => textDL(t || ' ', { ...o, x: 0, y: 0 }).w), w = Math.max(1, ...ws), n = [];
      lines.forEach((t, i) => n.push(...textDL(t, { ...o, x: e.al === 'center' ? (w - ws[i]) / 2 : e.al === 'right' ? w - ws[i] : 0, y: i * lh }).nodes)); return { w, h: e.H + lh * (lines.length - 1), nodes: n, missing: shapeText(lines.join(' '), e.font).missing };
    }
    case 'symbol': { const n = symDL(e.sym, { size: e.w, fg: e.color, bg: e.bg || '#ffffff', mono: e.mono }); return { w: e.w, h: e.w, nodes: n }; }
    case 'arrow': return arrowDL(e.kind, e.size, { style: e.style, color: e.color, T: e.T, W: e.W });
    case 'shield': return shieldDL(e.kind, e.text, e.h, { fg: e.fg, bg: e.bg, font: e.font });
    case 'path': { const b = pathBounds(e.d); return { w: Math.max(1, b[2] - b[0]), h: Math.max(1, b[3] - b[1]), nodes: [{ k: 'p', d: e.d, f: e.fill || null, s: e.sw ? e.stroke : null, sw: e.sw, lc: e.lc, lj: e.lj || 'round', da: e.da, er: e.er ? 1 : undefined, m: M.t(-b[0], -b[1]) }], ox: b[0], oy: b[1] }; }
    case 'image': { const im = A.images[e.asset]; return { w: e.w, h: e.h, nodes: im ? [{ k: 'i', href: im.url, w: e.w, h: e.h }] : [P(rectD(0, 0, e.w, e.h), '#999999')] }; }
    case 'group': { const n = []; for (const c of e.els) { if (c.hide) continue; const g = elGeo(c); n.push({ k: 'g', c: g.nodes, m: elM(c, g), o: c.op }); } return { w: e.w, h: e.h, nodes: n }; }
  }
  return { w: 100, h: 100, nodes: [] };
}
function elX(e, g) { return e.type === 'text' ? e.x - (e.al === 'center' ? g.w / 2 : e.al === 'right' ? g.w : 0) : e.x; }
function elM(e, g) {
  g = g || elGeo(e); let m = M.t(elX(e, g), e.y);
  if (e.rot) m = M.mul(m, M.ra(e.rot, g.w / 2, g.h / 2));
  if (e.flip) m = M.mul(m, [-1, 0, 0, 1, g.w, 0]); if (e.flipY) m = M.mul(m, [1, 0, 0, -1, 0, g.h]);
  return m;
}
function elBox(e) { const g = elGeo(e), m = elM(e, g), b = emptyB(); for (const [x, y] of [[0, 0], [g.w, 0], [g.w, g.h], [0, g.h]]) growB(b, ...M.p(m, x, y)); return b; }
function boxOfEls(list) { return list.filter(e => !e.hide).reduce((b, e) => uniB(b, elBox(e)), emptyB()); }
function boardNodes(b) { return b.els.filter(e => !e.hide).map(e => { const g = elGeo(e); return { k: 'g', c: g.nodes, m: elM(e, g), o: e.op, ref: e.id }; }); }
function boardBox(b) { const q = boxOfEls(b.els); return q[0] === Infinity ? [0, 0, 1000, 600] : q; }
/* main letter height used on a board (for legibility) */
function boardH(b) { let H = 0; const eat = e => { if (e.hide) return; if (e.type === 'smart') { const s = e.b; H = Math.max(H, s.b === 'sign' ? Math.max(0, ...(s.items || []).filter(q => q.t).map(q => q.s * s.w), ...((s.items || []).some(q => q.t) ? [] : (s.subs || []).map(q => (q.s || .13) * s.w))) : s.b === 'vms' ? s.pitch * (s.fh || 7) : s.b === 'count' ? s.w * .17 : s.b === 'assembly' ? s.u * .4 : s.H || 0); } else if (e.type === 'text') H = Math.max(H, e.H); else if (e.type === 'group') e.els.forEach(eat); }; b.els.forEach(eat); return H; }
function boardTexts(b) {
  const out = []; const eat = e => { if (e.hide) return; if (e.type === 'text') out.push(...e.text.split('\n')); else if (e.type === 'group') e.els.forEach(eat); else if (e.type === 'smart') { const s = e.b, add = l => { const t = plainLine((l && l.t) || (typeof l === 'string' ? l : '')); if (t) out.push(t); }; (s.columns || []).forEach(c => c.sections.forEach(q => (q.lines || []).forEach(add))); (s.arms || []).forEach(a => (a.lines || []).forEach(add)); (s.lines || []).forEach(add); (s.title || []).forEach(add); (s.foot || []).forEach(add); (s.tabs || []).forEach(add); (s.items || []).forEach(q => q.t && add(q)); (s.subs || []).forEach(q => (q.lines || []).forEach(add)); ['text', 'over', 'under'].forEach(k => s[k] && add(s[k])); } }; b.els.forEach(eat); return out;
}

/* ---------- creating things */
function addBoard(name, list, o = {}) {
  const b = { id: uid(), name, els: list, note: '' };
  const i = A.doc.boards.findIndex(q => q.id === A.doc.cur); A.doc.boards.splice(i < 0 || o.end ? A.doc.boards.length : i + 1, 0, b); A.doc.cur = b.id; A.sel = list.length === 1 ? [list[0].id] : []; A.part = null; return b;
}
const smartEl = (b, o) => ({ id: uid(), type: 'smart', x: 0, y: 0, rot: 0, b, ...o });
function addFromCatalog(id) {
  const e = catalogGet(id); if (!e) return; const b = catParams(e, A.doc.pack); addSmart(clone(b), e.n);
}
function addSmart(b, name) {
  if (A.addMode === 'add' && cur()) { act(() => { const el = smartEl(b), g = elGeo(el), bb = boardBox(cur()), has = cur().els.length; el.x = has ? (bb[0] + bb[2]) / 2 - g.w / 2 : 0; el.y = has ? bb[3] + Math.max(20, g.h * .04) : 0; cur().els.push(el); A.sel = [el.id]; A.part = null; }); fitView(true); toast('Added below the current sign'); }
  else { act(() => addBoard(name, [smartEl(b)])); fitView(); }
  if (window.innerWidth <= 980) closePanels();
}
function addEl(el, at) {
  act(() => {
    if (!cur()) addBoard('Custom sign', []);
    const g = elGeo(el), bb = boxOfEls(cur().els), has = bb[0] !== Infinity, c = at || (has ? [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2] : [0, 0]); el.x = c[0] - (el.type === 'text' ? (el.al === 'center' ? 0 : g.w / 2) : g.w / 2); el.y = c[1] - g.h / 2; cur().els.push(el); A.sel = [el.id]; A.part = null;
  });
  if (cur().els.length === 1) fitView(); if (window.innerWidth <= 700) closePanels();
  return el;
}
/* size new objects to what is already on the sheet */
function refSize() { const b = cur() && cur().els.length ? boardBox(cur()) : [0, 0, 2000, 1200]; return Math.min(b[2] - b[0], (b[3] - b[1]) * 1.6); }
function refColor() { const e = cur() && cur().els[0]; if (!e) return '#111111'; if (e.type === 'smart') { const p = packOf(e.b.pack); const c = e.b.cls ? clsOf(p, e.b.cls) : null; return e.b.fg || (c && c.fg) || '#111111'; } if (e.type === 'shape') return lum(e.fill || '#fff') > .35 ? '#111111' : '#ffffff'; return '#111111'; }
function refBg() { const e = cur() && cur().els[0]; if (!e) return '#ffffff'; if (e.type === 'smart') { const p = packOf(e.b.pack); const c = e.b.cls ? clsOf(p, e.b.cls) : null; return e.b.bg || (c && c.bg) || '#ffffff'; } return e.fill || '#ffffff'; }

/* ---------- scaling by type */
const SCALE_KEYS = ['H', 'w', 'h', 'minW', 'minH', 'colGap', 'pitch', 'u'];
function scaleSmart(b, k) { for (const q of SCALE_KEYS) if (isNum(b[q])) b[q] = +(b[q] * k).toFixed(2); (b.columns || []).forEach(c => { if (c.w) c.w = +(c.w * k).toFixed(2); }); }
function scaleEl(e, sx, sy) {
  const k = Math.sqrt(Math.abs(sx * sy)) || 1;
  if (e.type === 'smart') scaleSmart(e.b, k); else if (e.type === 'shape' || e.type === 'image') { e.w *= sx; e.h *= sy; if (e.r) e.r *= k; if (e.bw) e.bw *= k; if (e.inset) e.inset *= k; }
  else if (e.type === 'text') { e.H *= sy; e.sx = clamp((e.sx || 1) * sx / sy, .3, 3); } else if (e.type === 'symbol') e.w *= k; else if (e.type === 'arrow') e.size *= k; else if (e.type === 'shield') e.h *= k;
  else if (e.type === 'path') { e.d = xfPath(e.d, M.s(sx, sy)); if (e.sw) e.sw *= k; } else if (e.type === 'group') { for (const c of e.els) { c.x *= sx; c.y *= sy; scaleEl(c, sx, sy); } e.w *= sx; e.h *= sy; }
}

/* swap left and right, for the other side of the road */
const LANE_FLIP = { left: 'right', right: 'left', upleft: 'upright', upright: 'upleft', aheadl: 'aheadr', aheadr: 'aheadl', mergel: 'merger', merger: 'mergel', gainl: 'gainr', gainr: 'gainl', exitl: 'exitr', exitr: 'exitl', shiftl: 'shiftr', shiftr: 'shiftl' };
function mirrorSmart(b) {
  const lr = v => v === 'left' ? 'right' : v === 'right' ? 'left' : v;
  if (b.columns) { b.columns.reverse(); b.columns.forEach(c => c.sections.forEach(s => { if (s.arrow) s.arrow = arrowFlip[s.arrow] || s.arrow; if (s.side) s.side = lr(s.side); if (s.lanes) s.lanes = s.lanes.reverse().map(k => arrowFlip[k] || k); })); (b.tabs || []).forEach(t => { t.al = lr(t.al || 'right'); }); }
  if (b.arms) b.arms.forEach(a => { a.a = -(a.a || 0); if (a.ox) a.ox = -a.ox; }); if (b.dir_) b.dir_ = lr(b.dir_); if (b.dirn) b.dirn = lr(b.dirn); if (b.picSide) b.picSide = lr(b.picSide); if (b.b === 'lanes') b.lanes.reverse().forEach(l => { l.k = LANE_FLIP[l.k] || l.k; }); if (b.b === 'count') b.slope = b.slope === 'down' ? 'up' : 'down';
  if (b.b === 'sign') (b.items || []).forEach(q => { if (q.sym) q.flip = q.flip ? 0 : 1; if (q.arrow) q.arrow = arrowFlip[q.arrow] || q.arrow; if (q.x != null) q.x = 1 - q.x; }); if (b.b === 'assembly') b.items.forEach(q => { if (q.k === 'arrow') q.t = arrowFlip[q.t] || q.t; });
}

/* ---------- edit commands */
function dup() { const L = selEls(); if (!L.length) return; act(() => { const off = refSize() * .03, n = L.map(e => reId({ ...clone(e), x: e.x + off, y: e.y + off })); cur().els.push(...n); A.sel = n.map(e => e.id); A.part = null; }); }
function reId(e) { e.id = uid(); if (e.els) e.els.forEach(reId); return e; }
function del() {
  const L = selEls().filter(e => !e.lock); if (!L.length) return;
  act(() => { cur().els = cur().els.filter(e => !L.includes(e)); A.sel = []; A.part = null; });
}
function group() { const L = els().filter(e => A.sel.includes(e.id)); if (L.length < 2) return; act(() => { const b = boxOfEls(L), g = { id: uid(), type: 'group', x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1], rot: 0, name: 'Group', els: L.map(e => ({ ...e, x: e.x - b[0], y: e.y - b[1] })) }; const i = els().indexOf(L[L.length - 1]); cur().els.splice(i + 1, 0, g); cur().els = cur().els.filter(e => !L.includes(e)); A.sel = [g.id]; A.part = null; }); }
function ungroup() {
  const L = selEls().filter(e => e.type === 'group'); if (!L.length) return;
  act(() => { const ns = []; for (const g of L) { const out = explodeInto(g); const i = els().indexOf(g); cur().els.splice(i, 1, ...out); ns.push(...out.map(e => e.id)); } A.sel = ns; A.part = null; });
}
function explodeInto(g) {
  const gm = elM(g), rot = g.rot || 0;
  return g.els.map(c => { const n = reId(clone(c)), cg = elGeo(c), m = M.mul(gm, elM(c, cg)), ce = M.p(m, cg.w / 2, cg.h / 2); n.rot = ((c.rot || 0) * (g.flip ? -1 : 1) + rot) % 360; if (g.flip) n.flip = !n.flip; if (g.flipY) n.flipY = !n.flipY; n.x = ce[0] - cg.w / 2 + (n.type === 'text' ? (n.al === 'center' ? cg.w / 2 : n.al === 'right' ? cg.w : 0) : 0); n.y = ce[1] - cg.h / 2; return n; });
}
/* turn any element into plain outlines that can be edited freely */
function toShapes(e) {
  const g = elGeo(e), out = []; const base = elM(e, g);
  dlWalk(g.nodes, (n, m, ctx) => {
    if (n.k !== 'p' || !n.d) { if (n.k === 'i') { const b = emptyB(); growB(b, ...M.p(M.mul(base, m), 0, 0)); growB(b, ...M.p(M.mul(base, m), n.w, n.h)); const id = Object.keys(A.images).find(k => A.images[k].url === n.href); if (id) out.push({ id: uid(), type: 'image', asset: id, x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1], rot: 0, name: 'Image' }); } return; }
    const mm = M.mul(base, m); let d = xfPath(n.d, mm), sw = n.s ? n.sw * M.scale(mm) : 0, f = n.f, er = n.er, s = n.s;
    if (ctx.clip) { let paths = f ? cUnion(flatten(d, .3).map(p => toC(p.pts)), er) : strokePolys({ ...n, d, sw }, M.I, .3); for (let c = ctx.clip; c; c = c.up) paths = clipOp(ClipperLib.ClipType.ctIntersection, paths, flatten(c.d, .3, M.mul(base, c.m)).map(p => toC(p.pts))); if (!paths.length) return; const same = Math.abs(regionArea(paths)) ; const orig = f ? Math.abs(regionArea(cUnion(flatten(d, .3).map(p => toC(p.pts)), er))) : 0; if (!(f && Math.abs(same - orig) < orig * .002)) { d = regionD(paths); f = f || s; s = null; sw = 0; er = 1; } }
    const b = pathBounds(d); if (b[0] === Infinity) return;
    out.push({ id: uid(), type: 'path', x: b[0], y: b[1], d, fill: f || null, stroke: s || null, sw, lc: n.lc, lj: n.lj, da: n.da ? n.da.map(v => v * M.scale(mm)) : undefined, er: er ? 1 : 0, rot: 0, op: ctx.o < 1 ? ctx.o : undefined, name: 'Shape' });
  });
  return out;
}
function convertSel() {
  const L = selEls(); if (!L.length) return;
  act(() => { const ids = []; for (const e of L) { const parts = toShapes(e); if (!parts.length) continue; const b = boxOfEls(parts), gr = { id: uid(), type: 'group', x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1], rot: 0, name: (e.name || elName(e)) + ' (shapes)', els: parts.map(q => ({ ...q, x: q.x - b[0], y: q.y - b[1] })) }; const i = els().indexOf(e); cur().els.splice(i, 1, parts.length > 1 ? gr : parts[0]); ids.push(parts.length > 1 ? gr.id : parts[0].id); } A.sel = ids; A.part = null; });
  toast('Converted to shapes. Ungroup to edit each piece.');
}
function boolOp(op) {
  const L = els().filter(e => A.sel.includes(e.id) && e.type !== 'image'); if (L.length < 2) return;
  const polys = L.map(e => { let acc = []; const base = elM(e); dlWalk(elGeo(e).nodes, (n, m, ctx) => { if (n.k !== 'p' || !n.d) return; const mm = M.mul(base, m); let q = []; if (n.f) q = cUnion(flatten(n.d, .2, mm).map(p => toC(p.pts)), n.er); if (n.s) q = cUnion(q.concat(strokePolys(n, mm, .2))); for (let c = ctx.clip; c; c = c.up) q = clipOp(ClipperLib.ClipType.ctIntersection, q, flatten(c.d, .2, M.mul(base, c.m)).map(p => toC(p.pts))); acc = cUnion(acc.concat(q)); }); return acc; });
  const T_ = ClipperLib.ClipType, t = { union: T_.ctUnion, sub: T_.ctDifference, inter: T_.ctIntersection, xor: T_.ctXor }[op]; let r = polys[0]; for (let i = 1; i < polys.length; i++) r = clipOp(t, r, polys[i]);
  r = ClipperLib.Clipper.CleanPolygons(r, 30); if (!r.length) { toast('Nothing is left after that operation.', 1); return; }
  act(() => { const d = regionD(r), b = pathBounds(d), f = L.map(e => e.fill || e.color).find(Boolean) || '#111111', el = { id: uid(), type: 'path', x: b[0], y: b[1], d, fill: f, stroke: null, sw: 0, er: 1, rot: 0, name: 'Shape' }; const i = els().indexOf(L[0]); cur().els.splice(i, 0, el); cur().els = cur().els.filter(e => !L.includes(e)); A.sel = [el.id]; A.part = null; });
}
function offsetSel(mm) {
  const e = selEls()[0]; if (!e) return; let acc = []; const base = elM(e); dlWalk(elGeo(e).nodes, (n, m) => { if (n.k !== 'p' || !n.d) return; const mx = M.mul(base, m); if (n.f) acc = acc.concat(cUnion(flatten(n.d, .2, mx).map(p => toC(p.pts)), n.er)); if (n.s) acc = acc.concat(strokePolys(n, mx, .2)); });
  const co = new ClipperLib.ClipperOffset(4, 120); co.AddPaths(cUnion(acc), ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon); const out = new ClipperLib.Paths(); co.Execute(out, mm * CL); if (!out.length) { toast('The outline disappears at that distance.', 1); return; }
  act(() => { const d = regionD(out), b = pathBounds(d), el = { id: uid(), type: 'path', x: b[0], y: b[1], d, fill: mm > 0 ? (lum(e.fill || e.color || '#fff') > .4 ? '#111111' : '#ffffff') : '#ffffff', stroke: null, sw: 0, er: 1, rot: 0, name: 'Outline' }; const i = els().indexOf(e); cur().els.splice(mm > 0 ? i : i + 1, 0, el); A.sel = [el.id]; });
}
function arrange(how) {
  act(() => { const L = els().filter(e => A.sel.includes(e.id)), rest = els().filter(e => !A.sel.includes(e.id)); if (how === 'front') cur().els = [...rest, ...L]; else if (how === 'back') cur().els = [...L, ...rest]; else { const a = els().slice(), step = how === 'up' ? 1 : -1, idx = L.map(e => a.indexOf(e)); if (step > 0) idx.reverse(); for (const i of idx) { const j = i + step; if (j < 0 || j >= a.length || L.includes(a[j])) continue; [a[i], a[j]] = [a[j], a[i]]; } cur().els = a; } });
}
function alignSel(how) {
  const L = selEls(); if (!L.length) return; const B = L.length > 1 ? boxOfEls(L) : boardBox(cur());
  act(() => { for (const e of L) { const b = elBox(e); if (how === 'l') e.x += B[0] - b[0]; if (how === 'c') e.x += (B[0] + B[2] - b[0] - b[2]) / 2; if (how === 'r') e.x += B[2] - b[2]; if (how === 't') e.y += B[1] - b[1]; if (how === 'm') e.y += (B[1] + B[3] - b[1] - b[3]) / 2; if (how === 'b') e.y += B[3] - b[3]; } });
}
function distribute(ax) {
  const L = selEls(); if (L.length < 3) return; const k = ax === 'h' ? 0 : 1, s = L.map(e => [e, elBox(e)]).sort((a, b) => a[1][k] - b[1][k]); const tot = s.reduce((a, q) => a + q[1][k + 2] - q[1][k], 0), span = s[s.length - 1][1][k + 2] - s[0][1][k], gap = (span - tot) / (s.length - 1);
  act(() => { let p = s[0][1][k]; for (const [e, b] of s) { e[k ? 'y' : 'x'] += p - b[k]; p += b[k + 2] - b[k] + gap; } });
}
function copySel() { const L = els().filter(e => A.sel.includes(e.id)); if (!L.length) return null; A.clip = clone(L); return JSON.stringify({ gantry: 1, els: A.clip }); }
function pasteEls(list) { if (!list || !list.length) return; act(() => { if (!cur()) addBoard('Custom sign', []); const off = refSize() * .03, n = clone(list).map(reId); n.forEach(e => { if (els().some(q => Math.abs(q.x - e.x) < 1 && Math.abs(q.y - e.y) < 1)) { e.x += off; e.y += off; } }); cur().els.push(...n); A.sel = n.map(e => e.id); A.part = null; }); }
function elName(e) {
  if (e.name) return e.name;
  if (e.type === 'smart') { const t = boardTexts({ els: [e] }); return t.slice(0, 2).join(', ').slice(0, 34) || BUILDERS[e.b.b].n; }
  if (e.type === 'text') return e.text.split('\n')[0].slice(0, 30) || 'Text'; if (e.type === 'symbol') return (SYM[e.sym] || {}).n || 'Pictogram'; if (e.type === 'shield') return 'Shield ' + e.text; if (e.type === 'arrow') return 'Arrow'; if (e.type === 'shape') return SHAPES[e.shape] || (e.shape === 'rect' ? 'Rectangle' : 'Shape'); if (e.type === 'image') return 'Image'; return { path: 'Shape', group: 'Group' }[e.type] || e.type;
}

/* ---------- saving and loading */
const LSK = 'gantry.project.v1';
const projectJson = () => { const used = new Set(); JSON.stringify(A.doc, (k, v) => { if (k === 'asset' && v) used.add(v); return v; }); const images = {}; for (const k of used) if (A.images[k]) images[k] = A.images[k]; const fonts = {}; const s = JSON.stringify(A.doc); for (const k in A.fonts) if (s.includes('"' + k + '"')) fonts[k] = A.fonts[k]; return JSON.stringify({ ...A.doc, images, fonts }); };
const autosave = debounce(() => { try { const s = projectJson(); if (s.length < 4.5e6) { localStorage.setItem(LSK, s); A.saved = true; A.big = false; } else A.big = true; } catch (_) { A.big = true; } dirty('status'); }, 700);
const EL_TYPES = ['smart', 'shape', 'text', 'symbol', 'arrow', 'shield', 'path', 'image', 'group'];
function cleanEl(e) {
  if (!e || !EL_TYPES.includes(e.type)) return null; if (!e.id) e.id = uid(); for (const k of ['x', 'y', 'rot']) if (!isNum(e[k])) e[k] = 0;
  if (e.type === 'smart' && (!e.b || !BUILDERS[e.b.b])) return null; if (e.type === 'smart' && !PACKS[e.b.pack]) e.b.pack = 'de'; if (e.type === 'group') { e.els = (e.els || []).map(cleanEl).filter(Boolean); if (!e.els.length) return null; } if (e.type === 'path' && typeof e.d !== 'string') return null; if (e.type === 'text') { e.text = String(e.text || ''); if (!isNum(e.H) || e.H <= 0) e.H = 100; } return e;
}
function loadProject(o) {
  if (!o || o.app !== 'gantry' || !Array.isArray(o.boards)) throw new Error('This is not a Gantry project file.');
  const { images, fonts, ...doc } = o; for (const k in images || {}) if (images[k] && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(images[k].url)) A.images[k] = { name: String(images[k].name || ''), url: images[k].url };
  useOwn(doc); doc.boards = doc.boards.filter(b => b && Array.isArray(b.els)).map(b => ({ id: b.id || uid(), name: String(b.name || 'Sign'), note: String(b.note || ''), ...(isNum(b.speed) ? { speed: b.speed } : {}), els: b.els.map(cleanEl).filter(Boolean) })); if (!doc.boards.length) throw new Error('This project has no signs in it.'); if (!doc.boards.some(b => b.id === doc.cur)) doc.cur = doc.boards[0].id; if (!PACKS[doc.pack]) doc.pack = 'de'; if (!UNITS[doc.units]) doc.units = 'mm'; for (const k in fonts || {}) { try { registerFont(k, fonts[k].name, b64buf(fonts[k].b64)); A.fonts[k] = fonts[k]; } catch (_) { /* skip a broken font */ } }
  A.doc = { ...newDoc(), ...doc }; A.sel = []; A.part = null; hist.u = []; hist.r = []; _geoC.clear();
  Object.values(A.images).forEach(i => dlImage(i.url).addEventListener('load', () => dirty('canvas', 'strip'), { once: true }));
}
function buf64(buf) { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
function b64buf(s) { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; }
function registerFont(id, name, buf) { FONTS[id] = new ImportedFont(id, name, buf); if (!FONT_ORDER.includes(id)) FONT_ORDER.push(id); _tcache.clear(); _bcache.clear(); _geoC.clear(); }

/* ---------- handing files to the person */
let _dl = null;
async function saveFile(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
  if (IN_FRAME) {
    if (!_dl) { try { _dl = await window.claude.use('downloads'); } catch (_) { _dl = null; } }
    if (_dl) {
      let nm = name, d = blob; const ext = name.split('.').pop().toLowerCase();
      if (!['png', 'jpg', 'jpeg', 'webp', 'json', 'svg', 'pdf', 'zip', 'csv', 'txt'].includes(ext)) { d = new Blob([makeZip([{ name, data: new Uint8Array(await blob.arrayBuffer()) }])]); nm = name.replace(/\.[^.]+$/, '') + '-' + ext + '.zip'; }
      try { await _dl.save({ filename: nm, data: d }); toast('Saved ' + nm); return true; } catch (e) { if (e && e.code !== 'declined') toast('The file could not be saved here: ' + (e.message || e.code), 1); return false; }
    }
    toast('Saving files is not available in this view. Open the app file on your computer to export.', 1); return false;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); toast('Saved ' + name); return true;
}
let _fh = null;
async function saveProject(as) {
  const s = projectJson(), name = slug(A.doc.name) + '.gantry.json';
  if (!IN_FRAME && window.showSaveFilePicker) {
    try { if (!_fh || as) _fh = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Gantry project', accept: { 'application/json': ['.json'] } }] }); const w = await _fh.createWritable(); await w.write(s); await w.close(); A.saved = true; toast('Project saved'); dirty('status'); return; } catch (e) { if (e && e.name === 'AbortError') return; _fh = null; }
  }
  await saveFile(name, s, 'application/json');
}
function pickFile(accept, cb, multiple) { const i = h('input', { type: 'file', accept, style: { display: 'none' } }); if (multiple) i.multiple = true; i.addEventListener('change', () => { [...i.files].forEach(cb); i.remove(); }); document.body.append(i); i.click(); }
const openProject = () => pickFile('.json,application/json', importFile);
async function importFile(f, at) {
  const n = f.name.toLowerCase();
  try {
    if (n.endsWith('.json')) { const o = JSON.parse(await f.text()); loadProject(o); _fh = null; dirty('all', 'mode'); fitView(); toast('Opened ' + (A.doc.name || f.name)); }
    else if (n.endsWith('.svg')) { const r = importSvg(await f.text()); addSvg(r, f.name.replace(/\.svg$/i, ''), at); if (r.skipped) toast(`Imported. ${r.skipped} text or linked object${r.skipped > 1 ? 's were' : ' was'} skipped: convert them to outlines first.`); }
    else if (/\.(png|jpe?g|webp|gif)$/.test(n)) { const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }); const im = dlImage(url); await (im.decode ? im.decode().catch(() => 0) : 0); const id = uid(); A.images[id] = { name: f.name, url }; const w = refSize() * .4; addEl({ id: uid(), type: 'image', asset: id, x: 0, y: 0, w, h: w * (im.naturalHeight || 1) / (im.naturalWidth || 1), rot: 0, name: f.name }, at); }
    else if (/\.(ttf|otf|woff)$/.test(n)) { const buf = await f.arrayBuffer(), id = 'u' + slug(f.name).toLowerCase(), name = f.name.replace(/\.\w+$/, ''); registerFont(id, name, buf); A.fonts[id] = { name, b64: buf64(buf) }; toast('Font added: ' + name); dirty('left', 'insp', 'canvas'); }
    else if (n.endsWith('.csv')) { openBatch(await f.text()); }
    else toast('That file type is not supported. Use SVG, PNG, JPG, TTF, OTF, WOFF, CSV or a Gantry project.', 1);
  } catch (e) { toast((e && e.message) || 'The file could not be read.', 1); }
}
function addSvg(r, name, at) {
  const b = dlBounds(r.nodes), k = refSize() * .45 / Math.max(b[2] - b[0], b[3] - b[1]);
  const parts = r.nodes.map(n => { const d = xfPath(n.d, [k, 0, 0, k, -b[0] * k, -b[1] * k]), q = pathBounds(d); return { id: uid(), type: 'path', x: q[0], y: q[1], d, fill: n.f, stroke: n.s, sw: n.s ? n.sw * k : 0, lc: n.lc, lj: n.lj, er: n.er ? 1 : 0, op: n.o, rot: 0 }; });
  if (parts.length === 1) addEl({ ...parts[0], name }, at); else { const q = boxOfEls(parts); addEl({ id: uid(), type: 'group', x: 0, y: 0, w: q[2] - q[0], h: q[3] - q[1], rot: 0, name, els: parts.map(p => ({ ...p, x: p.x - q[0], y: p.y - q[1] })) }, at); }
}

/* ---------- checks */
const LEGI = .45; /* metres of reading distance per millimetre of letter height: between 30 and 40 ft per inch */
function readFacts(b, speed) {
  const H = boardH(b), words = boardTexts(b).join(' ').split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length, names = boardTexts(b).filter(t => /[\p{L}]{3}/u.test(t)).length;
  const dist = H * LEGI, v = speed / 3.6, lost = Math.min(dist, 35), avail = v > 0 ? Math.max(0, dist - lost) / v : 0, need = words ? Math.max(.8, words * .32 - .21) : 0;
  return { H, words, names, dist, avail, need };
}
const boardSpeed = b => b.speed || (b.els.some(e => e.type === 'smart' && e.b.cls === 'motorway' && ['panel', 'map', 'lanes', 'count'].includes(e.b.b)) ? (packOf(A.doc.pack).speed === 'mph' ? 113 : 120) : 70);
function checkBoard(b) {
  const out = [], push = (l, t) => out.push([l, t]); if (!b || !b.els.length) return out;
  const spd = boardSpeed(b), r = readFacts(b, spd), bb = boardBox(b), w = bb[2] - bb[0], hh = bb[3] - bb[1], mph = pk().speed === 'mph', sp = mph ? Math.round(spd / 1.609) + ' mph' : spd + ' km/h';
  if (r.words) { if (r.avail + .05 < r.need) push('w', `At ${sp} drivers get about ${r.avail.toFixed(1)} s to read this and need about ${r.need.toFixed(1)} s. Raise the letter height to ${fmtU(Math.ceil((r.need * spd / 3.6 + 35) / LEGI / 5) * 5, units())} or shorten the text.`); else push('o', `Readable from about ${Math.round(r.dist)} m. That leaves ${r.avail.toFixed(1)} s at ${sp}; about ${r.need.toFixed(1)} s is needed.`); }
  if (r.names > 6) push('w', `${r.names} text lines. Most guides stop at six destinations or fewer on one sign.`);
  let miss = ''; const bad = new Set(); const chk = e => { if (e.hide) return; if (e.type === 'group') return e.els.forEach(chk); const g = elGeo(e); dlWalk(g.nodes, n => { if (n.k === 't') miss += n.t; }); if (e.type === 'smart') { const p = packOf(e.b.pack); const cl = e.b.cls ? { ...clsOf(p, e.b.cls), ...(e.b.colors || {}) } : { bg: e.b.bg || '#ffffff', fg: e.b.fg || '#111111' }; if (contrast(cl.bg, cl.fg) < 3) bad.add(`${cl.fg} on ${cl.bg}`); } }; b.els.forEach(chk);
  if (miss) push('w', `“${[...new Set(miss)].join('').slice(0, 12)}” is drawn with a system font. Import a font with these letters (Draw tab) to export them as outlines.`);
  for (const c of bad) push('w', `Low contrast between lettering and background (${c}).`);
  if (w > 12000 || hh > 6500) push('w', `${fmtU(w, units())} by ${fmtU(hh, units())} is larger than most gantries carry.`);
  const strays = b.els.filter(e => !e.hide && e.type !== 'smart' && e.type !== 'shape' && b.els.some(q => q.type === 'smart' || q.type === 'shape')).filter(e => { const q = elBox(e); return !b.els.some(p => { if (p === e || p.hide || (p.type !== 'smart' && p.type !== 'shape')) return false; const z = elBox(p); return q[0] < z[2] && q[2] > z[0] && q[1] < z[3] && q[3] > z[1]; }); });
  if (strays.length) push('w', `${strays.length} object${strays.length > 1 ? 's lie' : ' lies'} off the sign face: ${strays.slice(0, 2).map(elName).join(', ')}.`);
  return out;
}

/* ---------- small feedback */
let _tt = 0;
function toast(t, bad) { $$('.toast').forEach(e => e.remove()); const e = h('div.toast' + (bad ? '.bad' : ''), { role: 'status' }, t); document.body.append(e); clearTimeout(_tt); _tt = setTimeout(() => e.remove(), bad ? 5200 : 2600); }
