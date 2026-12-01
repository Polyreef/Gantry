/* ------------------------------------------------------------------ sign builders
   Each builder turns plain parameters into geometry: build(b) -> {w,h,nodes}. */
const BUILDERS = {};
const ringPad = (D, H) => (D.inset + D.bw) * H;
const clsB = (p, c, b) => { const k = clsOf(p, c); return b && b.colors ? { ...k, ...b.colors } : k; };
const dirOf = b => ({ ...packOf(b.pack).dir, ...(b.dir || {}) });
const isLeftish = a => ['left', 'upleft', 'downleft', 'turnl', 'exitl', 'aheadl', 'uturnl', 'up', 'down'].includes(a);

/* ========== direction panel ========== */
function sectionNode(b, p, D, s, cl, H, ref, opt = {}) {
  const al = s.al || opt.al || D.align, lines = (s.lines || []).map((l, i) => {
    const hh = H * (l.s || 1), n = lineNode(l.t || '', lineCtx(p, cl, hh, { arrow: D.arrow, font: l.f || b.font, track: b.track, sx: b.sx, upper: D.upper }));
    n.al = l.al || al; n.full = n.kids.some(k => k.t === 'flex'); n.ref = 'l:' + ref + '.' + i; if (i) n.gb = D.gap * H * (l.s && l.s < 1 ? .86 : 1) * (l.g || 1); n.h = Math.max(n.h, hh); return n;
  });
  let core = nCol(lines, { align: al });
  if (s.lanes && s.lanes.length) {
    const cells = s.lanes.map(k => nBox(nArrow(k, H * 1.45 * (s.lsz || 1), { color: cl.fg, style: ['up', 'down'].includes(k) && D.arrow === 'barb' ? 'stub' : D.arrow }), { ax: 'center', ay: 'bottom' }));
    const row = nRow(cells, { gap: H * 1.1, justify: 'fill', align: 'bottom' }); row.full = true; row.gb = lines.length ? H * .75 : 0; row.ref = 'n:' + ref;
    core = nCol([core, row], { align: al === 'left' ? 'left' : al }); core.kids[0].full = lines.some(l => l.full); core.kids[0].al = al;
  }
  core.full = true; core.grow = 0;
  if (s.arrow && s.arrow !== 'none') {
    const side = s.side && s.side !== 'auto' ? s.side : s.arrow === 'down' ? 'bottom' : isLeftish(s.arrow) ? 'left' : 'right';
    const n = Math.max(1, (s.lines || []).length), sz = H * (n === 1 ? 1.55 : n === 2 ? 2.15 : 2.6) * (s.asz || 1);
    const ar = nArrow(s.arrow, sz, { color: cl.fg, style: D.arrow }); ar.ref = 'a:' + ref;
    if (side === 'left' || side === 'right') {
      const mid = nBox(core, { ax: lines.some(l => l.full) || al !== 'left' ? 'stretch' : 'left' });
      const g = H * .72, fill = { t: 'flex', w: 0, h: 0, gb: 0 };
      mid.gb = g; ar.gb = side === 'right' ? g : 0;
      const row = side === 'left' ? [ar, mid] : al === 'left' ? [mid, { ...fill }, ar] : [mid, ar];
      if (al !== 'left') row.push();
      return nRow(row, { align: 'middle', justify: al === 'center' ? 'center' : 'left' });
    }
    ar.al = al === 'left' && side === 'bottom' && s.side === 'bottom' ? 'center' : 'center'; const gap = H * .6;
    if (side === 'top') { core.gb = gap; return nCol([ar, core], { align: 'center' }); }
    ar.gb = gap; return nCol([core, ar], { align: 'center' });
  }
  return core;
}
function groupSections(secs, how, cls) {
  const out = [];
  secs.forEach((s, i) => { const c = s.cls || cls, last = out[out.length - 1]; if (last && how !== 'all' && (how !== 'class' || last.cls === c)) last.items.push([s, i]); else out.push({ cls: c, items: [[s, i]] }); });
  return out;
}
function buildPanel(b) {
  const p = packOf(b.pack), D = dirOf(b), H = b.H || defH(p, b.cls), split = b.split || D.split;
  const px = D.px * H, py = D.py * H, rp = ringPad(D, H);
  const colNodes = (b.columns || []).map((c, ci) => {
    const ccls = c.cls || b.cls, secs = c.sections && c.sections.length ? c.sections : [{ lines: [{ t: '' }] }];
    const groups = groupSections(secs, split === 'patch' || split === 'band' ? 'none' : split, ccls);
    const plates = groups.map((g, gi) => {
      const gc = split === 'patch' || split === 'band' ? ccls : g.cls, cl = clsB(p, gc, b), kids = [];
      g.items.forEach(([s, si], k) => {
        const own = s.cls && s.cls !== gc, sc = own ? clsB(p, s.cls, null) : cl, ref = ci + '.' + si;
        let inner = sectionNode(b, p, D, s, sc, H, ref, { al: c.al });
        const tight = s.pad != null ? s.pad : 1;
        if (own && split === 'patch') {
          const q = H * .5, bw = H * .09; inner = nBox(inner, { pad: [q, q * 1.1, q, q * 1.1], draw: (x, y, w, hh, o) => o.push(...plateNodes(x, y, w, hh, { bg: sc.bg, bc: sc.bc, bw, r: H * .3 })) });
          inner = nBox(inner, { pad: [H * .35, H * .35, H * .35, H * .35] });
        } else inner = nBox(inner, { pad: [py * tight, px, py * tight, px], draw: own ? (x, y, w, hh, o) => o.push(P(rectD(x, y, w, hh), sc.bg)) : null });
        inner.ref = 's:' + ref; inner.grow = s.grow ? 1 : 0; inner.full = true;
        if (k && s.sep !== false && s.sep !== 'none') kids.push(nRule(D.sep * H, cl.bc)); else if (k && !own) inner.pad[0] = py * .12;
        kids.push(inner);
      });
      if (groups.length === 1) kids.forEach(k => { if (k.t === 'box') k.grow = kids.length === 1 ? 1 : k.grow; });
      const col = nCol(kids, { align: 'stretch', ay: 'middle' });
      const plate = nBox(col, { pad: [rp, rp, rp, rp], ay: 'stretch', minW: c.w || 0, draw: null });
      plate.cl = cl; plate.gb = gi ? (D.splitGap || 0) * H : 0; plate.full = true; plate.grow = 1; return plate;
    });
    const colN = nCol(plates, { align: 'stretch' }); colN.plates = plates; return colN;
  });
  const r = (D.r || 0) * H, bw = D.bw * H, inset = D.inset * H;
  const paint = cl => (x, y, w, hh, o) => {
    // border drawn over the content so colour bands stay inside it
    o.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw, inset, r }));
  };
  const single = (b.colGap || 0) === 0 && colNodes.length > 1 && colNodes.every(c => c.plates.length === 1);
  let body;
  if (single) {
    const cl = clsB(p, b.cls, b), kids = [];
    colNodes.forEach((c, i) => { if (i) { kids.push(nVRule(D.sep * H, cl.bc)); } const q = c.plates[0]; q.pad = [0, 0, 0, 0]; const ccl = q.cl; if (ccl.bg !== cl.bg) q.draw = (x, y, w, hh, o) => o.push(P(rectD(x, y, w, hh), ccl.bg)); kids.push(q); });
    const row = nRow(kids, { align: 'stretch', justify: 'fill' });
    body = nBox(row, { pad: [rp, rp, rp, rp], ay: 'stretch', minW: b.minW || 0, minH: b.minH || 0 });
    clipInside(body, cl, H, D); body.cl = cl;
  } else {
    colNodes.forEach((c, i) => { c.plates.forEach(q => clipInside(q, q.cl, H, D)); if (b.minH && c.plates.length === 1) c.plates[0].h = Math.max(c.plates[0].h, b.minH); if (b.minW && colNodes.length === 1) c.plates.forEach(q => { q.w = Math.max(q.w, b.minW); }); Object.assign(c, nCol(c.plates, { align: 'stretch' })); if (i) c.gb = (b.colGap || 0); c.full = true; });
    body = nRow(colNodes, { align: b.eq === false ? 'bottom' : 'stretch' });
  }
  function clipInside(q, cl) {
    const under = (x, y, w, hh, o) => { o.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw, inset, r })); };
    q.draw = under;
    const ch = q.child; // clip banded content to the inner outline
    q.child = { t: 'clip', child: ch, w: ch.w, h: ch.h, r: Math.max(0, r - rp) };
  }
  const tabs = (b.tabs || []).filter(t => t.t);
  if (tabs.length) {
    const left = [], right = [], mid = [];
    tabs.forEach((t, i) => {
      const cl = clsB(p, t.cls || b.cls, t.cls ? null : b), h2 = H * (t.s || .72), n = lineNode(t.t, lineCtx(p, cl, h2, { arrow: D.arrow, upper: D.upper }));
      const tr = r * (t.s || .72), q = nBox(n, { pad: [h2 * .62 + bw * .7, h2 * .8 + bw, h2 * .62 + bw * .7, h2 * .8 + bw], ax: 'center', draw: (x, y, w, hh, o) => o.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw: bw * .85, inset: inset * .7, r: b.tabGap ? tr : [tr, tr, tr * .25, tr * .25] })) });
      q.ref = 't:' + i; (t.al === 'left' ? left : t.al === 'center' ? mid : right).push(q);
    });
    const tr = nRow([...left, ...(left.length || mid.length || !right.length ? [] : []), nFlex(0), ...mid, ...(mid.length ? [nFlex(0)] : []), ...right], { align: 'bottom', gap: H * .2 });
    if (!right.length && !mid.length) tr.kids.push(nFlex(0));
    tr.full = true; body.gb = (b.tabGap || 0) * H; body.full = true;
    body = nCol([tr, body], { align: 'stretch' });
  }
  return layoutWithClip(body);
}
const layoutWithClip = layout;
const ln_ = (t, s, o) => ({ t, ...(s ? { s } : {}), ...o });
BUILDERS.panel = {
  n: 'Direction sign', d: 'Destinations, arrows, route numbers, distances. Motorway, main road or town.',
  def: p => ({ b: 'panel', pack: p.id, cls: 'motorway', H: defH(p, 'motorway'), columns: [{ sections: [{ arrow: 'up', lines: [ln_('Destination')] }, { arrow: 'right', lines: [ln_('Other place')] }] }] }),
  build: buildPanel,
};

/* ========== junction diagram ========== */
function buildMap(b) {
  const p = packOf(b.pack), D = dirOf(b), cl = clsB(p, b.cls, b), H = b.H, mk = b.mk || 'arrow';
  const wd = { mw: 1.25, major: .95, minor: .58, thin: .36 };
  const arms = b.arms || [], round = b.kind === 'round' || b.kind === 'mini', Rr = round ? (b.kind === 'mini' ? .62 : 1.45) * H * (b.ring || 1) : 0, rt = (wd[b.ringW || 'major'] || .95) * H * .86;
  const stemL = (b.stem || 3) * H, stemW = wd[b.entry || 'major'] * H, under = [], over = [], texts = [];
  const side = p.side === 'L' ? -1 : 1;
  // text block of an arm
  const block = (a, i) => {
    const own = a.cls && a.cls !== b.cls, c2 = own ? clsB(p, a.cls, null) : cl;
    const rows = (a.lines || []).filter(l => l.t).map((l, li) => { const n = lineNode(l.t, lineCtx(p, c2, H * (l.s || 1), { arrow: D.arrow, upper: D.upper, font: b.font })); if (li) n.gb = D.gap * H * .92; n.al = a.al || 'left'; n.ref = 'm:' + i + '.' + li; n.full = n.kids.some(k => k.t === 'flex'); return n; });
    if (!rows.length) return null;
    let n = nCol(rows, { align: a.al || 'left' });
    if (own) { const q = H * .42, bw = H * .08; n = nBox(n, { pad: [q, q, q, q], draw: (x, y, w, hh, o) => o.push(...plateNodes(x, y, w, hh, { bg: c2.bg, bc: c2.bc, bw, r: H * .28 })) }); }
    return n;
  };
  const geo = arms.map((a, i) => {
    const t = wd[a.w || 'major'] * H, an = a.a || 0, r = an * Math.PI / 180, dx = Math.sin(r), dy = -Math.cos(r), at = (a.at || 0) * H, n = block(a, i);
    return { a, i, t, an, dx, dy, at, n, L: ((a.len || 1.6) + (round ? 0 : .3)) * H, curve: !!a.curve };
  });
  const tipOf = g => {
    if (g.curve) { const L = g.L + H * 1.2; return [g.dx * L, g.at - H * .9 + g.dy * L]; }
    const base = round ? Rr : 0; return [g.dx * (base + g.L), g.at + g.dy * (base + g.L)];
  };
  const headStyle = D.arrow === 'axis' || D.arrow === 'perp' || D.arrow === 'flat' ? 'point' : 'tri';
  const endOf = a => a.end || (mk === 'arrow' ? headStyle : 'none');
  const capLen = g => { const e = endOf(g.a); return e === 'point' ? g.t * .62 : e === 'tri' ? g.t * 1.21 : e === 'bar' ? g.t * .32 : 0; };
  const boxOf = g => {
    if (!g.n) return null; const cap = capLen(g), [tx0, ty0] = tipOf(g), tx = tx0 + g.dx * cap, ty = ty0 + g.dy * cap, gap = H * .5, { w, h: hh } = g.n, s = Math.abs(g.dx), up = -g.dy; let x, y;
    if (s < .3) { x = tx - w / 2; y = up > 0 ? ty - gap - hh : ty + gap; if (g.a.side === 'right') { x = tx + g.t * .5 + gap; y = ty; } if (g.a.side === 'left') { x = tx - g.t * .5 - gap - w; y = ty; } }
    else { x = g.dx > 0 ? tx + gap * (.55 + .45 * s) : tx - gap * (.55 + .45 * s) - w; y = ty - hh / 2 - up * (hh * .32 + H * .1); }
    return [x + (g.a.ox || 0) * H, y + (g.a.oy || 0) * H, w, hh];
  };
  // lengthen arms until the text blocks clear each other and the drawn roads
  const hit = (p1, p2, m) => p1[0] < p2[0] + p2[2] + m && p2[0] < p1[0] + p1[2] + m && p1[1] < p2[1] + p2[3] + m && p2[1] < p1[1] + p1[3] + m;
  for (let it = 0; it < 60; it++) {
    let moved = false; const bx = geo.map(boxOf);
    for (let i = 0; i < geo.length; i++) for (let j = i + 1; j < geo.length; j++) if (bx[i] && bx[j] && hit(bx[i], bx[j], H * .5)) { const g = Math.abs(geo[i].dx) < Math.abs(geo[j].dx) && geo[i].L < 9 * H ? geo[i] : geo[j]; g.L += H * .22; moved = true; }
    for (const g of geo) { const q = bx[g.i]; if (!q) continue; for (const o of geo) { const [tx, ty] = tipOf(o); for (let k = 0; k <= 10; k++) { const f = k / 10, X = tx * f, Y = o.at + (ty - o.at) * f; if (o !== g && X > q[0] - o.t * .6 && X < q[0] + q[2] + o.t * .6 && Y > q[1] - o.t * .6 && Y < q[1] + q[3] + o.t * .6) { g.L += H * .16; moved = true; break; } } } const sx = stemW * .5 + H * .35; if (q[0] < sx && q[0] + q[2] > -sx && q[1] + q[3] > (round ? -Rr - H * .4 : 0) && q[1] < stemL && Math.abs(g.dx) > .3) { g.L += H * .2; moved = true; } }
    if (!moved) break;
  }
  const fg = cl.fg;
  const armEnd = (x, y, an, t, a, col) => {
    const e = endOf(a);
    if (e === 'point') return [P(M.p ? xfPath(polyD([[0, -t * .62], [t / 2, 0], [t / 2, t * .06], [-t / 2, t * .06], [-t / 2, 0]]), M.mul(M.t(x, y), M.r(an))) : '', col)];
    if (e === 'tri') { const W_ = t * 2.15, hh = W_ * .78; return [P(xfPath(polyD([[0, -hh * .72], [W_ / 2, hh * .28], [t / 2, hh * .28], [t / 2, hh * .4], [-t / 2, hh * .4], [-t / 2, hh * .28], [-W_ / 2, hh * .28]]), M.mul(M.t(x, y), M.r(an))), col)]; }
    if (e === 'bar') return [P(xfPath(rectD(-t * 1.05, -t * .32, t * 2.1, t * .42), M.mul(M.t(x, y), M.r(an))), RED === cl.bg ? fg : '#d5001f')];
    return [];
  };
  // entry stem
  const anyAhead = geo.some(g => !g.curve);
  const stemTop = round ? Rr * .98 : geo.length && !anyAhead ? Math.min(...geo.map(g => g.at)) : 0;
  under.push({ k: 'p', d: `M0 ${fx(stemL)}V${fx(stemTop)}`, s: fg, sw: stemW });
  if (round) {
    if (b.gap === false) under.push({ k: 'p', d: circD(0, 0, Rr), s: fg, sw: rt });
    else { const g0 = side > 0 ? -150 : 150, r0 = g0 * Math.PI / 180, r1 = (g0 + (side > 0 ? -28 : 28)) * Math.PI / 180; const P0 = [Rr * Math.sin(r0), -Rr * Math.cos(r0)], P1 = [Rr * Math.sin(r1), -Rr * Math.cos(r1)]; under.push({ k: 'p', d: side > 0 ? `M${fx(P0[0])} ${fx(P0[1])}A${fx(Rr)} ${fx(Rr)} 0 1 1 ${fx(P1[0])} ${fx(P1[1])}` : `M${fx(P0[0])} ${fx(P0[1])}A${fx(Rr)} ${fx(Rr)} 0 1 0 ${fx(P1[0])} ${fx(P1[1])}`, s: fg, sw: rt }); }
    if (b.kind === 'mini') under.push(P(circD(0, 0, Rr + rt / 2), fg), P(circD(0, 0, Rr * .5), cl.bg));
  }
  for (const g of geo) {
    const [tx, ty] = tipOf(g), col = g.a.col || fg; let d, an = g.an;
    if (g.curve) { const L = g.L + H * 1.2, k = H * 1.5, jx = 0, jy = g.at - H * .9; d = `M0 ${fx(g.at + H * .9)}C0 ${fx(g.at + H * .9 - k * .5)} ${fx(jx)} ${fx(jy + k * .25)} ${fx(jx + g.dx * H * .95)} ${fx(jy + g.dy * H * .95)}L${fx(tx)} ${fx(ty)}`; }
    else { const b0 = round ? Rr : 0; d = `M${fx(g.dx * b0)} ${fx(g.at + g.dy * b0)}L${fx(tx)} ${fx(ty)}`; }
    under.push({ k: 'p', d, s: col, sw: g.t, lj: 'round' });
    if (!g.curve && !round && g.at === 0) under.push(P(circD(0, 0, Math.min(g.t, stemW) / 2), col));
    over.push(...armEnd(tx, ty, an, g.t, g.a, col));
    if (b.lanes && (g.a.w === 'mw' || g.a.w === 'major' || !g.a.w)) over.push({ k: 'p', d, s: cl.bg, sw: H * .05, da: [H * .32, H * .24] });
    if (g.a.sym) { const f = .5, b0 = round ? Rr : 0, X = g.dx * (b0 + g.L * f), Y = g.at + g.dy * (b0 + g.L * f), q = H * 1.35; const dd = catalogDL(g.a.sym, p.id, q); if (dd) over.push(G(dd.nodes, M.t(X - dd.w / 2, Y - dd.h / 2))); else over.push(G(symDL(g.a.sym, { size: q, fg: cl.bg, bg: fg }), M.t(X - q / 2, Y - q / 2))); }
  }
  if (b.lanes) over.push({ k: 'p', d: `M0 ${fx(stemL)}V${fx(stemTop)}`, s: cl.bg, sw: H * .05, da: [H * .32, H * .24] });
  geo.forEach(g => { const q = boxOf(g); if (q) { const out = []; place(g.n, q[0], q[1], q[2], q[3], out); texts.push({ k: 'g', c: out, ref: 'm:' + g.i, hit: q }); } });
  const all = [...under, ...over, ...texts]; let B = dlBounds([...under, ...over]);
  geo.forEach(g => { const q = boxOf(g); if (q) B = uniB(B, [q[0], q[1], q[0] + q[2], q[1] + q[3]]); });
  B[3] = Math.min(B[3], stemL);
  const rp = ringPad(D, H), px = D.px * H * .9, py = D.py * H * .9;
  const title = (b.title || []).filter(l => l.t).map((l, i) => { const n = lineNode(l.t, lineCtx(p, cl, H * (l.s || 1), { upper: D.upper, arrow: D.arrow })); n.ref = 'h:' + i; n.al = b.titleAl || 'center'; if (i) n.gb = D.gap * H; return n; });
  const tn = title.length ? nCol(title, { align: b.titleAl || 'center' }) : null, th = tn ? tn.h + py * 1.1 : 0;
  let iw = Math.max(B[2] - B[0], tn ? tn.w : 0, (b.minW || 0) - 2 * (rp + px)), ih = Math.max(B[3] - B[1], (b.minH || 0) - th - 2 * rp - py);
  const w = iw + 2 * (rp + px), hh = rp + py + th + ih + rp, ox = rp + px + (iw - (B[2] - B[0])) / 2 - B[0], oy = hh - rp - B[3];
  const nodes = plateNodes(0, 0, w, hh, { bg: cl.bg, bc: cl.bc, bw: D.bw * H, inset: D.inset * H, r: D.r * H });
  const inner = []; if (tn) { place(tn, rp + px, rp + py, iw, tn.h, inner); if (b.titleRule !== false) inner.push(P(rectD(rp, rp + py + tn.h + py * .55, w - 2 * rp, D.sep * H), cl.bc)); }
  inner.push(G(all, M.t(ox, oy)));
  nodes.push({ k: 'g', c: inner, clip: rectD(rp, rp, w - 2 * rp, hh - 2 * rp, Math.max(0, D.r * H - rp)) });
  return { w, h: hh, nodes };
}
BUILDERS.map = {
  n: 'Junction diagram', d: 'Roundabouts, crossroads, forks and motorway exits drawn as a plan.',
  def: p => ({ b: 'map', pack: p.id, cls: p.cls.primary ? 'primary' : 'motorway', H: defH(p, p.cls.primary ? 'primary' : 'motorway'), kind: 'round', stem: 2.6, entry: 'major', arms: [{ a: -90, w: 'minor', len: 1.2, lines: [ln_('Left town')] }, { a: 0, w: 'major', len: 1.4, lines: [ln_('Ahead city')] }, { a: 90, w: 'major', len: 1.2, lines: [ln_('Right town')] }] }),
  build: buildMap,
};

/* ========== flag / finger sign ========== */
const FLAG_SHAPES = { arrow: 'Pointed', chevron: 'Pointed with notch', round: 'Rounded', rect: 'Rectangle with arrow', uk: 'UK flag' };
function flagPts(shape, w, hh, dir) {
  const q = hh * (shape === 'uk' ? .36 : .5); let pts;
  if (shape === 'chevron') pts = [[0, 0], [w - q, 0], [w, hh / 2], [w - q, hh], [0, hh], [q, hh / 2]];
  else pts = [[0, 0], [w - q, 0], [w, hh / 2], [w - q, hh], [0, hh]];
  return dir === 'left' ? pts.map(([x, y]) => [w - x, y]).reverse() : pts;
}
function buildFlag(b) {
  const p = packOf(b.pack), D = dirOf(b), cl = clsB(p, b.cls, b), H = b.H, left = b.dir_ === 'left', shape = b.shape || 'arrow';
  const rows = (b.lines || []).map((l, i) => { const n = lineNode(l.t, lineCtx(p, cl, H * (l.s || 1), { arrow: D.arrow, upper: D.upper, font: b.font })); n.full = n.kids.some(k => k.t === 'flex'); n.ref = 'l:0.0.' + i; n.al = l.al || (left ? 'left' : 'left'); if (i) n.gb = D.gap * H * .9; n.h = Math.max(n.h, H * (l.s || 1)); return n; });
  const col = nCol(rows, { align: 'left' }), rp = ringPad(D, H), px = D.px * H * .8, py = D.py * H * .82;
  const iw = Math.max(col.w, (b.minW || 0) - 2 * (rp + px)), hh = Math.max(col.h + 2 * (rp + py), b.minH || 0);
  if (shape === 'rect') {
    const ar = nArrow(left ? 'left' : 'right', Math.max(H * 1.5, Math.min(col.h, H * 2.4)), { color: cl.fg, style: D.arrow }); col.full = true; const mid = nBox(col, { ax: 'stretch' });
    const row = left ? nRow([ar, mid], { gap: H * .7 }) : nRow([mid, nFlex(0), ar], { gap: H * .35 });
    const bx = nBox(row, { pad: [rp + py, rp + px, rp + py, rp + px], minW: b.minW || 0, minH: b.minH || 0, draw: (x, y, w, h2, o) => o.push(...plateNodes(x, y, w, h2, { bg: cl.bg, bc: cl.bc, bw: D.bw * H, inset: D.inset * H, r: D.r * H })) });
    return layoutWithClip(bx);
  }
  const q = shape === 'round' ? hh * .5 : hh * (shape === 'uk' ? .36 : .5), tail = shape === 'chevron' ? q : 0, pt = q * .72;
  const w = rp + px * .9 + tail + iw + pt + rp + px * .35, pts = flagPts(shape === 'round' ? 'arrow' : shape, w, hh, left ? 'left' : 'right'), r = D.r * H;
  const D_ = (k, rr) => shape === 'round' ? (() => { const y0 = k, y1 = hh - k, x0 = k, x1 = w - k, R = (y1 - y0) / 2; const d = `M${fx(x0 + rr)} ${fx(y0)}H${fx(x1 - R)}A${fx(R)} ${fx(R)} 0 0 1 ${fx(x1 - R)} ${fx(y1)}H${fx(x0 + rr)}A${fx(rr)} ${fx(rr)} 0 0 1 ${fx(x0)} ${fx(y1 - rr)}V${fx(y0 + rr)}A${fx(rr)} ${fx(rr)} 0 0 1 ${fx(x0 + rr)} ${fx(y0)}Z`; return left ? xfPath(d, [-1, 0, 0, 1, w, 0]) : d; })() : polyD(insetPoly(pts, k), Math.max(0, rr));
  const nodes = [], bw = D.bw * H, i = D.inset * H;
  if (!i) nodes.push(P(D_(0, r), cl.bc), P(D_(bw, Math.max(0, r - bw)), cl.bg)); else nodes.push(P(D_(0, r), cl.bg), P(D_(i, Math.max(0, r - i)) + D_(i + bw, Math.max(0, r - i - bw)), cl.bc, { er: 1 }));
  const out = []; place(col, left ? w - (rp + px * .9 + tail) - iw : rp + px * .9 + tail, (hh - col.h) / 2, iw, col.h, out); nodes.push(...out);
  return { w, h: hh, nodes };
}
BUILDERS.flag = {
  n: 'Flag / finger sign', d: 'Pointed signs at the junction itself.',
  def: p => ({ b: 'flag', pack: p.id, cls: p.cls.primary ? 'primary' : 'motorway', H: defH(p, p.cls.primary ? 'primary' : 'motorway'), dir_: 'right', shape: 'arrow', lines: [ln_('Destination | 12')] }),
  build: buildFlag,
};

/* ========== lane sign ========== */
const LANES = { up: 'Straight on', upleft: 'Bear left', upright: 'Bear right', left: 'Left only', right: 'Right only', aheadl: 'Straight + left', aheadr: 'Straight + right', leftright: 'Left + right', uturnl: 'U-turn', mergel: 'Ends, merge left', merger: 'Ends, merge right', gainl: 'New lane on left', gainr: 'New lane on right', exitr: 'Leaves right', exitl: 'Leaves left', closed: 'Closed', down: 'Oncoming', shiftl: 'Shifts left', shiftr: 'Shifts right' };
function laneNodes(kind, w, hh, col, bg, style) {
  const T = w * .2, HW = w * .56, cx = w / 2, st = style === 'perp' || style === 'axis' || style === 'flat' ? 'perp' : 'tri', n = [];
  const head = (x, y, a, t = T, W_ = HW) => P(headD(x, y, a, t, W_, st), col), hl = st === 'tri' ? HW * .66 : HW * .42;
  const line = d => n.push({ k: 'p', d, s: col, sw: T, lj: 'round' });
  const up = (x, y0) => { line(`M${fx(x)} ${fx(y0)}V${fx(hl * .7)}`); n.push(head(x, 0, 0)); };
  if (kind === 'up') up(cx, hh);
  else if (kind === 'down') { line(`M${fx(cx)} 0V${fx(hh - hl * .7)}`); n.push(head(cx, hh, 180)); }
  else if (kind === 'left' || kind === 'right') { const s = kind === 'right' ? 1 : -1, x0 = cx - s * w * .14, y = hh * .3, r = w * .2; line(`M${fx(x0)} ${fx(hh)}V${fx(y + r)}Q${fx(x0)} ${fx(y)} ${fx(x0 + s * r)} ${fx(y)}H${fx(cx + s * (w * .46 - hl * .6))}`); n.push(head(cx + s * w * .46, y, 90 * s)); }
  else if (kind === 'upleft' || kind === 'upright') { const s = kind === 'upright' ? 1 : -1, x0 = cx - s * w * .14, y = hh * .46; const ex = cx + s * w * .4, ey = hh * .46 - w * .5; line(`M${fx(x0)} ${fx(hh)}V${fx(y + w * .14)}Q${fx(x0)} ${fx(y)} ${fx(x0 + s * w * .1)} ${fx(y - w * .1)}L${fx(ex - s * hl * .5)} ${fx(ey + hl * .5)}`); n.push(head(ex, ey, 45 * s)); }
  else if (kind === 'aheadl' || kind === 'aheadr') { const s = kind === 'aheadr' ? 1 : -1, x0 = cx - s * w * .16, y = hh * .46, r = w * .2; up(x0, hh); line(`M${fx(x0)} ${fx(y + r * 1.5)}Q${fx(x0)} ${fx(y)} ${fx(x0 + s * r)} ${fx(y)}H${fx(cx + s * (w * .5 - hl * .55))}`); n.push(head(cx + s * w * .5, y, 90 * s, T, HW * .9)); }
  else if (kind === 'leftright') { const y = hh * .34, r = w * .18; for (const s of [1, -1]) { line(`M${fx(cx)} ${fx(hh)}V${fx(y + r)}Q${fx(cx)} ${fx(y)} ${fx(cx + s * r)} ${fx(y)}H${fx(cx + s * (w * .5 - hl * .55))}`); n.push(head(cx + s * w * .5, y, 90 * s, T, HW * .9)); } }
  else if (kind === 'uturnl') { const x0 = cx + w * .2, x1 = cx - w * .2, y = hh * .3; line(`M${fx(x0)} ${fx(hh)}V${fx(y)}A${fx(w * .2)} ${fx(w * .2)} 0 0 0 ${fx(x1)} ${fx(y)}V${fx(y + hh * .16)}`); n.push(head(x1, y + hh * .16 + hl * .8, 180, T, HW * .9)); }
  else if (kind === 'mergel' || kind === 'merger') { const s = kind === 'merger' ? 1 : -1; line(`M${fx(cx)} ${fx(hh)}V${fx(hh * .62)}C${fx(cx)} ${fx(hh * .48)} ${fx(cx + s * w)} ${fx(hh * .52)} ${fx(cx + s * w)} ${fx(hh * .36)}`); }
  else if (kind === 'gainl' || kind === 'gainr') { const s = kind === 'gainr' ? -1 : 1; line(`M${fx(cx + s * w)} ${fx(hh * .78)}C${fx(cx + s * w)} ${fx(hh * .6)} ${fx(cx)} ${fx(hh * .66)} ${fx(cx)} ${fx(hh * .48)}V${fx(hl * .7)}`); n.push(head(cx, 0, 0)); }
  else if (kind === 'exitl' || kind === 'exitr') { const s = kind === 'exitr' ? 1 : -1, ex = cx + s * w * .55, ey = hh * .22; line(`M${fx(cx)} ${fx(hh)}V${fx(hh * .62)}C${fx(cx)} ${fx(hh * .5)} ${fx(cx + s * w * .1)} ${fx(hh * .44)} ${fx(ex - s * hl * .5)} ${fx(ey + hl * .5)}`); n.push(head(ex, ey, 48 * s)); }
  else if (kind === 'shiftl' || kind === 'shiftr') { const s = kind === 'shiftr' ? 1 : -1; line(`M${fx(cx - s * w * .3)} ${fx(hh)}V${fx(hh * .74)}C${fx(cx - s * w * .3)} ${fx(hh * .56)} ${fx(cx + s * w * .3)} ${fx(hh * .56)} ${fx(cx + s * w * .3)} ${fx(hh * .38)}V${fx(hl * .7)}`); n.push(head(cx + s * w * .3, 0, 0)); }
  else if (kind === 'closed') { line(`M${fx(cx)} ${fx(hh)}V${fx(hh * .34)}`); n.push(P(rectD(cx - w * .34, hh * .26, w * .68, T * .95), '#d5001f')); }
  return n;
}
function buildLanes(b) {
  const p = packOf(b.pack), D = dirOf(b), cl = clsB(p, b.cls, b), H = b.H, rp = ringPad(D, H), px = D.px * H * .8, py = D.py * H, lw = H * (b.laneW || 2.5), lh = H * (b.laneH || 5.2), N = b.lanes.length;
  const mkCol = (rows, k) => rows && rows.filter(l => l.t).length ? nCol(rows.filter(l => l.t).map((l, i) => { const n = lineNode(l.t, lineCtx(p, cl, H * (l.s || 1), { arrow: D.arrow, upper: D.upper })); n.al = 'center'; n.ref = k + ':' + i; if (i) n.gb = D.gap * H; return n; }), { align: 'center' }) : null;
  const top = mkCol(b.title, 'h'), bot = mkCol(b.foot, 'f');
  const caps = b.lanes.map(l => l.t ? nCol(l.t.split('/').map((t, i) => { const n = lineNode(t.trim(), lineCtx(p, cl, H * .62, { arrow: D.arrow })); n.al = 'center'; if (i) n.gb = H * .34; return n; }), { align: 'center' }) : null);
  const capW = Math.max(0, ...caps.map(c => c ? c.w + H * .5 : 0)), capH = Math.max(0, ...caps.map(c => c ? c.h : 0)), LW = Math.max(lw, capW);
  const inW = Math.max(LW * N, top ? top.w : 0, bot ? bot.w : 0, (b.minW || 0) - 2 * (rp + px)), LX = (inW - LW * N) / 2;
  const y0 = rp + py + (top ? top.h + py * .8 : 0), y1 = y0 + lh, hh = y1 + (capH ? capH + H * .45 : 0) + (bot ? bot.h + py * .8 : 0) + py + rp, w = inW + 2 * (rp + px);
  const nodes = plateNodes(0, 0, w, hh, { bg: cl.bg, bc: cl.bc, bw: D.bw * H, inset: D.inset * H, r: D.r * H }), o = [];
  if (top) place(top, rp + px, rp + py, inW, top.h, o);
  b.lanes.forEach((l, i) => {
    const x = rp + px + LX + i * LW + (LW - lw) / 2, sub = G(laneNodes(l.k, lw, lh, l.col || cl.fg, cl.bg, D.arrow), M.t(x, y0)); sub.ref = 'i:' + i; sub.hit = [0, 0, lw, lh]; o.push(sub);
    if (l.sym) { const q = lw * .62, d = catalogDL(l.sym, p.id, q); if (d) o.push(G(d.nodes, M.t(x + lw / 2 - d.w / 2, y0 + lh * .56 - d.h / 2))); else if (SYM[l.sym]) o.push(G([P(rectD(-q * .1, -q * .1, q * 1.2, q * 1.2, q * .12), cl.bg), ...symDL(l.sym, { size: q, fg: cl.fg, bg: cl.bg })], M.t(x + lw / 2 - q / 2, y0 + lh * .56 - q / 2))); }
    if (caps[i]) place(caps[i], rp + px + LX + i * LW + (LW - caps[i].w) / 2, y1 + H * .45, caps[i].w, caps[i].h, o);
    if (i && b.sep !== false) { const X = rp + px + LX + i * LW, join = ['mergel', 'gainr', 'shiftl'].includes(l.k) || ['merger', 'gainl', 'shiftr'].includes(b.lanes[i - 1].k); o.push({ k: 'p', d: `M${fx(X)} ${fx(y1)}V${fx(join ? y0 + lh * .74 : y0)}`, s: cl.fg, sw: H * .12, da: [H * .6, H * .42] }); }
  });
  if (bot) place(bot, rp + px, hh - rp - py - bot.h, inW, bot.h, o);
  return { w, h: hh, nodes: nodes.concat(o) };
}
BUILDERS.lanes = {
  n: 'Lane sign', d: 'Lane use, lane gain and loss, roadworks lane shifts.',
  def: p => ({ b: 'lanes', pack: p.id, cls: 'motorway', H: 200, lanes: [{ k: 'up' }, { k: 'up' }, { k: 'mergel' }], title: [], foot: [ln_('400 m')] }),
  build: buildLanes,
};

/* ========== standard sign (warning, regulatory, information) ========== */
const SHAPES = { tri: 'Triangle', triDown: 'Triangle, point down', circle: 'Circle', octagon: 'Octagon', diamond: 'Diamond', square: 'Square', rect: 'Rectangle', pentagon: 'Pentagon', house: 'School pentagon', hex: 'Hexagon', oval: 'Oval', pennant: 'Pennant', crossbuck: "St Andrew's cross", shield: 'Shield', arrowR: 'Arrow right', arrowL: 'Arrow left', trapezoid: 'Trapezoid' };
function shapePts(s, w, hh) {
  switch (s) {
    case 'tri': return [[w / 2, 0], [w, hh], [0, hh]];
    case 'triDown': return [[0, 0], [w, 0], [w / 2, hh]];
    case 'octagon': { const a = w * .2929, c = hh * .2929; return [[a, 0], [w - a, 0], [w, c], [w, hh - c], [w - a, hh], [a, hh], [0, hh - c], [0, c]]; }
    case 'diamond': return [[w / 2, 0], [w, hh / 2], [w / 2, hh], [0, hh / 2]];
    case 'pentagon': return regPoly(5, w / 2, hh * .5528, w * .5257).map(([x, y]) => [x, y]);
    case 'house': return [[w / 2, 0], [w, hh / 2], [w, hh], [0, hh], [0, hh / 2]];
    case 'hex': return [[w * .25, 0], [w * .75, 0], [w, hh / 2], [w * .75, hh], [w * .25, hh], [0, hh / 2]];
    case 'pennant': return [[0, 0], [w, hh / 2], [0, hh]];
    case 'shield': return [[0, 0], [w, 0], [w, hh * .58], [w / 2, hh], [0, hh * .58]];
    case 'arrowR': return [[0, 0], [w - hh / 2, 0], [w, hh / 2], [w - hh / 2, hh], [0, hh]];
    case 'arrowL': return [[hh / 2, 0], [w, 0], [w, hh], [hh / 2, hh], [0, hh / 2]];
    case 'trapezoid': return [[w * .1, 0], [w * .9, 0], [w, hh], [0, hh]];
    default: return [[0, 0], [w, 0], [w, hh], [0, hh]];
  }
}
/* outline of shape inset by k */
function shapeD(s, w, hh, r, k = 0) {
  if (s === 'circle' || s === 'oval') return circD(w / 2, hh / 2, Math.max(.01, w / 2 - k), Math.max(.01, hh / 2 - k));
  if (s === 'crossbuck') { const t = Math.min(w, hh) * .17, c = [w / 2, hh / 2], L = Math.hypot(w, hh), an = Math.atan2(hh, w) * 180 / Math.PI; return [an, -an].map(a => xfPath(rectD(-L / 2 + t + k, -t / 2 + k, L - 2 * t - 2 * k, t - 2 * k, Math.max(0, t * .14 - k)), M.mul(M.t(...c), M.r(a)))).join(''); }
  return polyD(insetPoly(shapePts(s, w, hh), k), Math.max(0, r - k * (s === 'tri' || s === 'triDown' ? .9 : 1)));
}
const shapeAspect = { tri: .866, triDown: .866, pennant: .78, oval: .7, rect: .75, crossbuck: .62, arrowR: .4, arrowL: .4, shield: 1.1, trapezoid: .7, pentagon: .9511 };
function signLayers(b, w, hh) {
  const s = b.shape, r = (b.r != null ? b.r : s === 'tri' || s === 'triDown' ? .06 : s === 'octagon' ? .02 : s === 'circle' || s === 'oval' ? 0 : .055) * w, n = [];
  const rim = (b.rim || 0) * w, bw = (b.bw || 0) * w, gap = (b.gap || 0) * w;
  if (gap) { n.push(P(shapeD(s, w, hh, r, 0), b.bg)); if (bw) { const er = s === 'crossbuck' ? null : 1; n.push(er ? P(shapeD(s, w, hh, r, gap) + shapeD(s, w, hh, r, gap + bw), b.bc, { er: 1 }) : P(shapeD(s, w, hh, r, gap), b.bc)); } }
  else { let k = 0; if (rim) { n.push(P(shapeD(s, w, hh, r, 0), b.rc || W)); k = rim; } if (bw) { n.push(P(shapeD(s, w, hh, r, k), b.bc)); k += bw; } n.push(P(shapeD(s, w, hh, r, k), b.bg)); }
  if (b.half) { const k = rim + bw; n.push({ k: 'g', clip: shapeD(s, w, hh, r, k), c: [P(b.half.dir === 'v' ? rectD(w / 2, 0, w / 2, hh) : b.half.dir === 'd' ? `M0 ${fx(hh)}L${fx(w)} 0V${fx(hh)}Z` : rectD(0, hh * (b.half.at || .5), w, hh), b.half.color)] }); }
  return n;
}
/* largest placement of a pictogram that stays clear of the border of a shape */
const _fit = new Map();
function symPts(id) {
  let q = _fit.get(id); if (q) return q;
  const pts = []; dlWalk(symDL(id, { size: 100 }), (n, m) => { if (n.k !== 'p') return; const e = n.s ? n.sw * M.scale(m) / 2 : 0; for (const pl of flatten(n.d, .8, m)) for (const [x, y] of pl.pts) { if (e) pts.push([x - e, y - e], [x + e, y - e], [x - e, y + e], [x + e, y + e]); else pts.push([x, y]); } });
  // convex hull keeps the search cheap
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = P_ => { const h_ = []; for (const p of P_) { while (h_.length > 1 && cr(h_[h_.length - 2], h_[h_.length - 1], p) <= 0) h_.pop(); h_.push(p); } h_.pop(); return h_; };
  q = half(pts).concat(half(pts.slice().reverse())); _fit.set(id, q); return q;
}
function fitSym(shape, id, k, flip, mul = 1) {
  const key = [shape, id, k.toFixed(3), flip ? 1 : 0, mul].join('|'); if (_fit.has(key)) return _fit.get(key);
  const P_ = symPts(id).map(([x, y]) => [(flip ? 50 - x : x - 50) / 100, (y - 50) / 100]); let r = { x: .5, y: .5, s: .5 };
  const bx = P_.map(p => p[0]), by = P_.map(p => p[1]), cx = (Math.min(...bx) + Math.max(...bx)) / 2, cy = (Math.min(...by) + Math.max(...by)) / 2;
  if (shape === 'tri') {
    const f = 1 - (k + .026) / .288675, top = .57735 - .57735 * f, bot = .57735 + .288675 * f; let best = { s: 0 };
    for (let i = -6; i <= 6; i++) { const ox = -cx + i * .03; let lo = .1, hi = .62; for (let t = 0; t < 18; t++) { const m = (lo + hi) / 2; let a = -9, b = 9; for (const [x, y] of P_) { b = Math.min(b, bot - y * m); a = Math.max(a, top + Math.abs((x + ox) * m) / .57735 - y * m); } if (a <= b) lo = m; else hi = m; } if (lo > best.s + .004 || (lo > best.s - .002 && Math.abs(i) < Math.abs(best.i))) { let a = -9, b = 9; for (const [x, y] of P_) { b = Math.min(b, bot - y * lo); a = Math.max(a, top + Math.abs((x + ox) * lo) / .57735 - y * lo); } best = { s: lo, x: .5 + ox * lo, y: (a + b) / 2 / .8660254, i }; } }
    r = best.s ? { x: best.x, y: best.y, s: best.s } : r;
  } else {
    let lim = 9; const m = shape === 'circle' ? .042 : shape === 'diamond' ? .055 : .085;
    for (const [x, y] of P_) { const X = x - cx, Y = y - cy; lim = Math.min(lim, shape === 'circle' || shape === 'octagon' ? (.5 - k - m) / Math.hypot(X, Y) : shape === 'diamond' ? (.5 - k * 1.414 - m) / (Math.abs(X) + Math.abs(Y)) : (.5 - k - m) / Math.max(Math.abs(X), Math.abs(Y))); }
    const s = Math.min(lim, shape === 'diamond' ? .62 : .86); r = { x: .5 - cx * s, y: .5 - cy * s, s };
  }
  if (mul !== 1) { r = { x: .5 + (r.x - .5) * mul, y: r.y + cy * r.s * (1 - mul), s: r.s * mul }; }
  _fit.set(key, r); return r;
}
function signContent(b, w, hh, p) {
  const out = [];
  (b.items || []).forEach((q, i) => {
    if (q.fit && q.sym && SYM[q.sym]) q = { ...q, ...fitSym(b.shape === 'triDown' ? 'square' : b.shape, q.sym, (b.rim || 0) + (b.bw || 0) + (b.gap || 0), q.flip, q.fit === true || q.fit === 1 ? 1 : q.fit) };
    const cx = w * (q.x != null ? q.x : .5), cy = hh * (q.y != null ? q.y : .5), size = w * (q.s || .5), col = q.col || b.fg; let nodes = [];
    if (q.sym) nodes = symDL(q.sym, { size, fg: col, bg: q.bgc || b.bg, flip: q.flip, mono: q.mono, x: cx - size / 2, y: cy - size / 2 });
    else if (q.arrow) { const a = arrowDL(q.arrow, size, { color: col, style: q.style || p.dir.arrow, T: q.T, W: q.W }); put(a.nodes, cx - a.w / 2, cy - a.h / 2, nodes); }
    else if (q.shield) { const a = shieldDL(q.shield, q.t, size, { fg: col, bg: b.bg, font: p.f.num }); put(a.nodes, cx - a.w / 2, cy - a.h / 2, nodes); }
    else if (q.sign && CATI[q.sign]) { const e = catParams(CATI[q.sign], p.id), d = buildSmart(e), k = size / d.w; put([G(d.nodes, M.s(k))], cx - size / 2, cy - d.h * k / 2, nodes); }
    else if (q.d) nodes = [{ k: 'p', d: q.d, f: q.st ? null : col, s: q.st ? col : null, sw: q.st, lc: q.lc, er: q.eo ? 1 : undefined, m: [w, 0, 0, w, 0, 0] }];
    else if (q.t != null) {
      const font = q.f ? (p.f[q.f] || q.f) : p.f.main, o = { font, H: w * (q.s || .2), color: col, track: q.track || 0 }; const max = w * (q.mw || 2), lines = String(q.t).split('\n'), lh = o.H * (q.lh || 1.5); const y0 = cy - (o.H + lh * (lines.length - 1)) / 2;
      lines.forEach((t, li) => { let o2 = { ...o }, tw = textW(t, o2); if (tw > max) { o2.sx = Math.max(.68, max / tw); tw = textW(t, o2); if (tw > max) { o2.H *= max / tw; tw = textW(t, o2); } } nodes.push(...textDL(t, { ...o2, x: q.al === 'left' ? cx : q.al === 'right' ? cx - tw : cx - tw / 2, y: y0 + li * lh + (o.H - o2.H) / 2 }).nodes); });
    }
    if (q.rot) nodes = [G(nodes, M.ra(q.rot, cx, cy))];
    out.push({ k: 'g', c: nodes, ref: 'q:' + i, hit: [cx - size / 2, cy - size / 2, size, size] });
  });
  return out;
}
function subPlate(b, sp, p, w, i) {
  const cl = sp.cls ? clsOf(p, sp.cls) : { bg: sp.bg || W, fg: sp.fg || K, bc: sp.bc || sp.fg || K }, H = w * (sp.s || .13), D = p.dir;
  const rows = (sp.lines || []).map((l, li) => { const n = lineNode(l.t, lineCtx(p, cl, H * (l.s || 1), { arrow: D.arrow, upper: false })); n.al = l.al || 'center'; n.full = n.kids.some(k => k.t === 'flex'); n.ref = 'p:' + i + '.' + li; if (li) n.gb = H * .6; n.h = Math.max(n.h, H * (l.s || 1)); return n; });
  const bw = w * .014, gap = sp.edge === 'line' || cl.bc === cl.fg && cl.bg !== cl.fg ? w * .016 : 0;
  return nBox(nCol(rows, { align: 'center' }), { pad: [H * .72, H * .8, H * .72, H * .8], minW: sp.w ? w * sp.w : sp.fit ? 0 : w, minH: sp.h ? w * sp.h : 0, draw: (x, y, ww, hh, o) => o.push(...plateNodes(x, y, ww, hh, { bg: cl.bg, bc: cl.bc, bw, inset: gap, r: w * .04 })) });
}
function buildSign(b) {
  const p = packOf(b.pack), w = b.w || 600, hh = b.h || w * (shapeAspect[b.shape] || 1);
  const nodes = signLayers(b, w, hh), r = (b.r != null ? b.r : .055) * w, k = ((b.rim || 0) + (b.bw || 0)) * w;
  const items = signContent(b, w, hh, p);
  const bar = (col, sw, from, to) => ({ k: 'p', d: `M${fx(from[0])} ${fx(from[1])}L${fx(to[0])} ${fx(to[1])}`, s: col, sw });
  const diag = (a, n, gap, sw, col) => { const c = [], an = a * Math.PI / 180, dx = Math.cos(an), dy = -Math.sin(an), L = w + hh; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap, ox = -dy * o, oy = dx * o; c.push(bar(col, sw, [w / 2 - dx * L + ox, hh / 2 - dy * L + oy], [w / 2 + dx * L + ox, hh / 2 + dy * L + oy])); } return { k: 'g', c, clip: shapeD(b.shape, w, hh, r, b.over === 'slash' ? k * .9 : k) }; };
  const ov = b.over;
  if (ov === 'slash-under') nodes.push(diag(-45, 1, 0, w * .085, b.oc || b.bc));
  nodes.push(...items);
  if (ov === 'slash') nodes.push(diag(-45, 1, 0, w * .085, b.oc || b.bc));
  if (ov === 'slash2') nodes.push(diag(45, 1, 0, w * .085, b.oc || b.bc));
  if (ov === 'cross') nodes.push(diag(-45, 1, 0, w * .085, b.oc || b.bc), diag(45, 1, 0, w * .085, b.oc || b.bc));
  if (ov === 'end') nodes.push(diag(45, 5, w * .052, w * .02, b.oc || '#111'));
  if (ov === 'endone') nodes.push(diag(45, 1, 0, w * .1, b.oc || '#111'));
  if (ov === 'endred') nodes.push(diag(45, 1, 0, w * .075, b.oc || RED));
  let main = nDL(nodes, w, hh); main.al = 'center';
  const subs = (b.subs || []).map((s, i) => { const n = subPlate(b, s, p, w, i); n.gb = w * (s.gap != null ? s.gap : .035); n.al = 'center'; return n; });
  if (!subs.length) return { w, h: hh, nodes };
  return layoutWithClip(nCol([main, ...subs], { align: 'center' }));
}
BUILDERS.sign = {
  n: 'Standard sign', d: 'Warning, prohibition, mandatory and information signs with plates underneath.',
  def: p => ({ b: 'sign', pack: p.id, shape: 'tri', w: 900, bg: p.warn.bg, bc: p.warn.bc, fg: p.warn.fg, rim: .012, bw: .085, items: [{ sym: 'danger-mark', x: .5, y: .6, s: .5 }], subs: [] }),
  build: buildSign,
};

/* ========== variable message sign ========== */
const LED_COL = { amber: '#ffae1a', white: '#ffffff', red: '#ff2a1f', green: '#2bff6a', yellow: '#ffe11a', blue: '#4ab3ff' };
function buildVms(b) {
  const pitch = b.pitch || 20, cols = b.cols, rows = b.rows, pad = pitch * 2.2, W_ = cols * pitch, H_ = rows * pitch, w = W_ + 2 * pad, hh = H_ + 2 * pad, dot = pitch * .62;
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(null));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < cols && y < rows) grid[y][x] = c; };
  const pcols = b.pic ? Math.min(rows, cols) : 0, side = b.picSide || 'left', tx0 = b.pic && side === 'left' ? pcols + 2 : 0, tw = cols - (b.pic ? pcols + 2 : 0);
  const fontH = b.fh || 7, scale = Math.max(1, Math.floor(fontH / 7)), lines = (b.lines || []).map(l => l.t), LH = 9 * scale, total = lines.length * LH - 2 * scale; let y0 = Math.max(0, Math.round((rows - total) / 2));
  lines.forEach((t, li) => {
    const g = ledText(t || '', b.narrow), lw = g.w * scale, al = (b.lines[li].al || b.al || 'center'), x0 = tx0 + (al === 'left' ? 1 : al === 'right' ? tw - lw - 1 : Math.round((tw - lw) / 2)), c = LED_COL[b.lines[li].c || b.color] || LED_COL.amber;
    g.px.forEach(([x, y]) => { for (let a = 0; a < scale; a++) for (let d = 0; d < scale; d++) set(x0 + x * scale + a, y0 + li * LH + y * scale + d, c); });
  });
  if (b.pic) { const im = ledPicture(b.pic, b.pack, pcols, rows), ox = side === 'left' ? 0 : cols - pcols; if (im) im.forEach((row, y) => row.forEach((c, x) => { if (c) set(ox + x, y, c); })); }
  const nodes = [P(rectD(0, 0, w, hh, pitch * 1.2), '#1c1f20'), P(rectD(pitch * .6, pitch * .6, w - 1.2 * pitch, hh - 1.2 * pitch, pitch * .8), '#0a0b0b')];
  if (b.unlit !== false) { let d = ''; for (let y = 0; y < rows; y++) d += `M${fx(pad + pitch / 2)} ${fx(pad + (y + .5) * pitch)}h${fx((cols - 1) * pitch + .01)}`; nodes.push({ k: 'p', d, s: '#242829', sw: dot, lc: 'round', da: [0, pitch] }); }
  const runs = {}; grid.forEach((row, y) => { for (let x = 0; x < cols;) { const c = row[x]; if (!c) { x++; continue; } let e = x; while (e < cols && row[e] === c) e++; (runs[c] = runs[c] || []).push([x, y, e - x]); x = e; } });
  for (const c in runs) nodes.push({ k: 'p', d: runs[c].map(([x, y, n]) => `M${fx(pad + (x + .5) * pitch)} ${fx(pad + (y + .5) * pitch)}h${fx((n - 1) * pitch + .01)}`).join(''), s: c, sw: dot * 1.12, lc: 'round', da: [0, pitch] });
  return { w, h: hh, nodes };
}
BUILDERS.vms = {
  n: 'LED message sign', d: 'Variable message boards with dot-matrix text and pictograms.',
  def: p => ({ b: 'vms', pack: p.id, cols: 128, rows: 36, pitch: 25, color: 'amber', fh: 7, pic: 'queue', picSide: 'left', lines: [ln_('QUEUE AHEAD'), ln_('SLOW DOWN')] }),
  build: buildVms,
};

/* ========== countdown marker ========== */
function buildCount(b) {
  const p = packOf(b.pack), cl = clsB(p, b.cls, b), w = b.w || 600, hh = b.h || w * 1.9, n = [...plateNodes(0, 0, w, hh, { bg: cl.bg, bc: cl.bc, bw: w * .03, inset: b.edge ? w * .02 : 0, r: w * .06 })];
  const top = b.top ? lineNode(b.top, lineCtx(p, cl, w * .17)) : null, foot = b.foot ? lineNode(b.foot, lineCtx(p, cl, w * .15)) : null, y0 = top ? hh * .26 : hh * .09, y1 = foot ? hh * .8 : hh * .93;
  const col = b.barc || cl.fg, t = w * .13, slope = b.slope === 'down' ? -1 : 1, span = (y1 - y0), c = []; const N = b.bars || 3, step = Math.min(span / 3.1, w * .46), rise = w * .34;
  for (let i = 0; i < N; i++) { const cy = (y0 + y1) / 2 + (i - (N - 1) / 2) * step; c.push({ k: 'p', d: `M${fx(w * .16)} ${fx(cy + slope * rise / 2)}L${fx(w * .84)} ${fx(cy - slope * rise / 2)}`, s: col, sw: t }); }
  n.push({ k: 'g', c, clip: rectD(w * .16, 0, w * .68, hh) });
  const o = []; if (top) { top.ref = 'x:top'; place(top, (w - top.w) / 2, hh * .085, top.w, top.h, o); } if (foot) { foot.ref = 'x:foot'; place(foot, (w - foot.w) / 2, hh * .87 - foot.h / 2, foot.w, foot.h, o); }
  return { w, h: hh, nodes: n.concat(o) };
}
BUILDERS.count = { n: 'Countdown marker', d: 'Exit and level-crossing markers with one to three bars.', def: p => ({ b: 'count', pack: p.id, cls: 'motorway', w: 600, bars: 3, top: '{exit-r}', foot: p.dist === 'mi' ? '' : '300 m', H: 100, edge: true }), build: buildCount };

/* ========== chevron & hazard boards ========== */
function buildBoard(b) {
  const w = b.w || 1500, hh = b.h || 500, n = [], bd = b.border ? hh * b.border : 0, r = hh * (b.r || 0), iw = w - 2 * bd, ih = hh - 2 * bd, c = [];
  if (b.kind === 'stripes') {
    const t = ih * (b.t || .34), k = b.dirn === 'left' ? -1 : 1; for (let x = -hh * 2; x < w + hh * 2; x += t * 2) c.push(P(polyD([[x, ih], [x + t, ih], [x + t + k * ih, 0], [x + k * ih, 0]].map(([a, d]) => [a + bd, d + bd])), b.c2));
  } else if (b.kind === 'vstripes') { const k = b.dirn === 'left' ? -1 : 1, t = iw * (b.t || .6); for (let y = -w * 3; y < hh + w * 3; y += t * 2) c.push(P(polyD([[bd, y], [bd + iw, y - k * iw], [bd + iw, y + t - k * iw], [bd, y + t]]), b.c2)); }
  else if (b.kind === 'blocks') { const N = b.n || 5, t = iw / N; for (let i = 0; i < N; i += 2) c.push(P(rectD(bd + i * t, bd, t, ih), b.c2)); }
  else {
    const N = b.n || 3, pitch = iw / N, t = Math.min(pitch * .52, ih * .5), dx = Math.min(ih / 2, pitch * .8); for (let i = 0; i < N; i++) { const x = bd + pitch * i + (pitch - t - dx) / 2; const q = [[x, 0], [x + t, 0], [x + t + dx, ih / 2], [x + t, ih], [x, ih], [x + dx, ih / 2]]; c.push(P(polyD(q.map(([a, d]) => [b.dirn === 'left' ? w - a : a, d + bd])), b.c2)); }
  }
  n.push(P(rectD(0, 0, w, hh, r), bd ? (b.bc || b.c2) : b.c1), ...(bd ? [P(rectD(bd, bd, iw, ih, Math.max(0, r - bd)), b.c1)] : []));
  n.push({ k: 'g', c, clip: rectD(bd, bd, iw, ih, Math.max(0, r - bd)) });
  return { w, h: hh, nodes: n };
}
BUILDERS.board = { n: 'Chevron / hazard board', d: 'Curve chevrons, striped barriers, delineator plates.', def: () => ({ b: 'board', kind: 'chevron', w: 1500, h: 500, n: 3, dirn: 'right', c1: W, c2: RED, border: 0, r: .03 }), build: buildBoard };

/* ========== town sign ========== */
function buildTown(b) {
  const p = packOf(b.pack), tw = p.town, cl = { bg: b.bg || tw.bg, fg: b.fg || tw.fg, bc: b.bc || tw.bc }, H = b.H, ctx = lineCtx(p, cl, H, { upper: b.upper });
  const rows = []; let gap = H * .62;
  (b.lines || []).forEach((l, i) => { const n = lineNode(l.t, { ...ctx, H: H * (l.s || 1) }); n.al = l.al || 'center'; n.ref = 'l:0.0.' + i; n.full = n.kids.some(k => k.t === 'flex'); n.h = Math.max(n.h, H * (l.s || 1)); if (rows.length) n.gb = gap; rows.push(n); if (l.rule) { const q = nRule(H * .06, cl.bc); q.gb = gap; rows.push(q); } });
  const bw = H * (b.bw || .12), ins = H * (b.inset != null ? b.inset : .09), px = H * 1.15, py = H * .8, col = nCol(rows, { align: 'center' });
  if (b.skyline) { const sk = nDL(symDL('town', { size: H * 1.5, fg: cl.fg, bg: cl.bg }), H * 1.5, H * 1.5); sk.al = 'center'; col.kids.unshift(sk); if (col.kids[1]) col.kids[1].gb = H * .35; Object.assign(col, nCol(col.kids, { align: 'center' })); }
  const bx = nBox(col, { pad: [py + bw + ins, px + bw, py + bw + ins, px + bw], minW: b.minW || 0, draw: (x, y, w, hh, o) => o.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw, inset: ins, r: H * (b.r != null ? b.r : .35) })) });
  const L = layoutWithClip(bx);
  if (b.end) {
    const { w, h: hh } = L, t = H * .26, k = ins + bw; let y0 = k; const ri = (b.lines || []).findIndex(l => l.rule);
    if (ri >= 0) { const find = ns => { for (const n of ns) { if (n.ref === 'l:0.0.' + (ri + 1)) return n.hit[1]; if (n.c) { const q = find(n.c); if (q != null) return q; } } return null; }; const q = find(L.nodes); if (q != null) y0 = q - gap * .9; }
    L.nodes.push({ k: 'g', c: [{ k: 'p', d: `M${fx(k - t)} ${fx(hh - k + t * .35)}L${fx(w - k + t)} ${fx(y0 - t * .35)}`, s: b.endc || RED, sw: t }], clip: rectD(k, y0, w - 2 * k, hh - y0 - k, ri >= 0 ? 0 : Math.max(0, H * .35 - k)) });
  }
  return L;
}
BUILDERS.town = { n: 'Town / place sign', d: 'Entering and leaving a place.', def: p => ({ b: 'town', pack: p.id, H: 250, lines: [ln_('Town name')] }), build: buildTown };

/* ========== street name ========== */
function buildStreet(b) {
  const p = packOf(b.pack), s = p.street, cl = { bg: b.bg || s.bg, fg: b.fg || s.fg, bc: b.bc || s.bc }, H = b.H, st = b.style || 'plain', bw = H * (b.bw != null ? b.bw : .09), ins = H * (b.inset != null ? b.inset : .1);
  const row = lineNode(b.text || '', lineCtx(p, cl, H, { font: b.font, upper: b.upper })); row.ref = 'x:text'; row.al = 'center';
  const top = b.over ? lineNode(b.over, lineCtx(p, { ...cl, fg: b.ofg || cl.fg }, H * .42, { font: b.font })) : null, bot = b.under ? lineNode(b.under, lineCtx(p, { ...cl, fg: b.ufg || cl.fg }, H * .42, { font: b.font })) : null;
  if (top) { top.ref = 'x:over'; top.al = b.oal || 'center'; row.gb = H * .42; } if (bot) { bot.ref = 'x:under'; bot.gb = H * .5; bot.al = b.ual || 'center'; }
  let core = nCol([top, row, bot], { align: 'center' }); core.full = true;
  const nm = b.num ? nCol([nText(b.num, { font: p.f.num, H: H * .8, color: cl.fg })], { align: 'center' }) : null;
  if (nm) { nm.ref = 'x:num'; core = nRow([core, nVRule(bw, cl.bc), nm], { gap: H * .6, align: 'middle' }); }
  return layoutWithClip(nBox(core, { pad: [H * .62 + bw + ins, H * .95 + bw + ins, H * .62 + bw + ins, H * .95 + bw + ins], minW: b.minW || 0, draw: (x, y, w, hh, o) => {
    if (st === 'arch') { const a = hh * .16; const D_ = k => `M${fx(x + k)} ${fx(y + hh - k)}V${fx(y + a + k)}H${fx(x + w * .16)}Q${fx(x + w / 2)} ${fx(y - a + 2 * k)} ${fx(x + w * .84)} ${fx(y + a + k)}H${fx(x + w - k)}V${fx(y + hh - k)}Z`; o.push(P(D_(0), cl.bc), P(D_(bw), cl.bg)); }
    else if (st === 'notch') { const q = H * .42, D_ = k => `M${fx(x + q)} ${fx(y + k)}H${fx(x + w - q)}A${fx(q - k)} ${fx(q - k)} 0 0 0 ${fx(x + w - k)} ${fx(y + q)}V${fx(y + hh - q)}A${fx(q - k)} ${fx(q - k)} 0 0 0 ${fx(x + w - q)} ${fx(y + hh - k)}H${fx(x + q)}A${fx(q - k)} ${fx(q - k)} 0 0 0 ${fx(x + k)} ${fx(y + hh - q)}V${fx(y + q)}A${fx(q - k)} ${fx(q - k)} 0 0 0 ${fx(x + q)} ${fx(y + k)}Z`; o.push(P(D_(0), cl.bc), P(D_(bw), cl.bg)); }
    else o.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw, inset: ins, r: H * (b.r != null ? b.r : .22) }));
  } }));
}
BUILDERS.street = { n: 'Street name', d: 'Street nameplates with district or house numbers.', def: p => ({ b: 'street', pack: p.id, H: 100, text: 'Station Road', over: '', under: '' }), build: buildStreet };

/* ========== kilometre / mile marker ========== */
function buildMarker(b) {
  const p = packOf(b.pack), cl = clsB(p, b.cls, b), H = b.H, rows = (b.lines || []).map((l, i) => { const n = lineNode(l.t, lineCtx(p, cl, H * (l.s || 1))); n.al = 'center'; n.ref = 'l:0.0.' + i; n.h = Math.max(n.h, H * (l.s || 1)); if (i) n.gb = H * (b.gap || .5); return n; });
  const bw = H * (b.bw != null ? b.bw : .08), ins = H * (b.inset || 0);
  return layoutWithClip(nBox(nCol(rows, { align: 'center' }), { pad: [H * .5 + bw + ins, H * .5 + bw + ins, H * .5 + bw + ins, H * .5 + bw + ins], minW: b.minW || 0, minH: b.minH || 0, draw: (x, y, w, hh, o) => o.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw, inset: ins, r: H * (b.r != null ? b.r : .25) })) }));
}
BUILDERS.marker = { n: 'Distance marker', d: 'Kilometre, mile and reference posts.', def: p => ({ b: 'marker', pack: p.id, cls: 'motorway', H: 200, lines: p.dist === 'mi' ? [ln_('MILE', .5), ln_('2'), ln_('4')] : [ln_('km', .55), ln_('24,5')] }), build: buildMarker };

/* ========== route marker assembly ========== */
function buildAssembly(b) {
  const p = packOf(b.pack), u = b.u || 600, kids = (b.items || []).map((q, i) => {
    let n; const cl = q.cls ? clsOf(p, q.cls) : { bg: q.bg || W, fg: q.fg || K, bc: q.bc || q.fg || K };
    if (q.k === 'shield') { const row = (q.t || '').split(/\s*,\s*/).filter(Boolean).map(t => { const [kind, tx] = guessShield(p, t); return nShield(kind, tx, u * (q.s || 1), { font: p.f.num, fg: cl.fg, bg: cl.bg }); }); n = nRow(row, { gap: u * .12 }); }
    else if (q.k === 'arrow') { const a = nArrow(q.t || 'up', u * .42, { color: cl.fg, style: p.dir.arrow }); n = nBox(a, { pad: [u * .07, u * .07, u * .07, u * .07], ax: 'center', minW: u * .75, minH: u * .56, draw: (x, y, w, hh, o) => o.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw: u * .018, inset: u * .014, r: u * .05 })) }); }
    else { const r = lineNode(q.t || '', lineCtx(p, cl, u * .17 * (q.s || 1))); n = nBox(r, { pad: [u * .1, u * .1, u * .1, u * .1], ax: 'center', minW: u * .75, draw: (x, y, w, hh, o) => o.push(...plateNodes(x, y, w, hh, { bg: cl.bg, bc: cl.bc, bw: u * .018, inset: u * .014, r: u * .05 })) }); }
    n.al = 'center'; n.ref = 'k:' + i; if (i) n.gb = u * .035; return n;
  });
  return layoutWithClip(nCol(kids, { align: 'center' }));
}
BUILDERS.assembly = { n: 'Route marker', d: 'Shields with direction plates and arrows, stacked on one post.', def: p => ({ b: 'assembly', pack: p.id, u: 600, items: p.fam === 'mutcd' ? [{ k: 'plate', t: 'NORTH', bg: '#003f87', fg: W }, { k: 'shield', t: 'I-95' }, { k: 'arrow', t: 'upright', bg: '#003f87', fg: W }] : [{ k: 'shield', t: p.id === 'gb' ? 'gb-ab:A1' : p.id === 'de' ? 'A9' : 'E45', s: .6 }, { k: 'arrow', t: 'up' }] }), build: buildAssembly };

const _bcache = new Map();
function buildSmart(b) {
  const key = JSON.stringify(b); let r = _bcache.get(key); if (r) return r;
  try { r = BUILDERS[b.b].build(b); } catch (e) { if (typeof console !== 'undefined') console.error('builder', b.b, e); r = { w: 400, h: 200, nodes: [P(rectD(0, 0, 400, 200, 20), '#eee'), ...textDL('Cannot draw: ' + e.message, { font: 'dinE', H: 22, color: '#c00', x: 20, y: 80 }).nodes] }; }
  if (_bcache.size > 500) _bcache.clear();
  _bcache.set(key, r); return r;
}
