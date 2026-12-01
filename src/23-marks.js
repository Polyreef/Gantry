/* ------------------------------------------------------------------ direction arrows */
const ARROWS = [['up', '↑'], ['upright', '↗'], ['right', '→'], ['downright', '↘'], ['down', '↓'], ['downleft', '↙'], ['left', '←'], ['upleft', '↖'],
['turnr', 'm-turn-r'], ['turnl', 'm-turn-l'], ['exitr', 'exit'], ['exitl', 'exit'], ['aheadr', 'm-ahead-r'], ['aheadl', 'm-ahead-l'], ['leftright', 'm-left-right'], ['uturnl', 'm-uturn-l'], ['uturnr', 'm-uturn-l']];
const ARROW_ANG = { up: 0, upright: 45, right: 90, downright: 135, down: 180, downleft: 225, left: 270, upleft: 315 };
const ARROW_STYLES = [['perp', 'Chevron'], ['axis', 'Chevron, cut upright'], ['flat', 'Chevron, flat'], ['tri', 'Triangle'], ['barb', 'Barbed'], ['stub', 'Short & wide']];
const ARROW_SYM = { turnr: ['m-turn-r'], turnl: ['m-turn-l'], aheadr: ['m-ahead-r'], aheadl: ['m-ahead-l'], leftright: ['m-left-right'], uturnl: ['m-uturn-l'], uturnr: ['m-uturn-l', 1] };
const arrowFlip = { up: 'up', down: 'down', left: 'right', right: 'left', upleft: 'upright', upright: 'upleft', downleft: 'downright', downright: 'downleft', turnr: 'turnl', turnl: 'turnr', exitr: 'exitl', exitl: 'exitr', aheadr: 'aheadl', aheadl: 'aheadr', leftright: 'leftright', uturnl: 'uturnr', uturnr: 'uturnl' };
function arrowDL(kind, size, o = {}) {
  const f = o.color || '#fff', style = o.style || 'perp';
  if (kind in ARROW_ANG) {
    const diag = ARROW_ANG[kind] % 90 !== 0, L = size * (diag ? 1.06 : 1);
    let T = L * (o.T || .2), W = L * (o.W || .74), st = style, len = L;
    if (style === 'stub') { st = 'barb'; T = L * .3; W = L * 1.12; len = L * .92; }
    else if (style === 'tri') { T = L * (o.T || .19); W = L * (o.W || .6); }
    else if (style === 'barb') { T = L * (o.T || .18); W = L * (o.W || .64); }
    let d = arrowD(0, 0, ARROW_ANG[kind], len, T, W, st); const b = pathBounds(d);
    return { w: b[2] - b[0], h: b[3] - b[1], nodes: [{ k: 'p', d, f, m: [1, 0, 0, 1, -b[0], -b[1]] }] };
  }
  if (kind === 'exitr' || kind === 'exitl') {
    const n = [{ k: 'p', d: 'M16 102V84Q16 66 28 54L62 20', s: f, sw: 19 }, { k: 'p', d: headD(80, 2, 45, 19, 66, style === 'tri' || style === 'barb' ? 'tri' : 'perp'), f }];
    const b = dlBounds(n), s = size / (b[3] - b[1]), w = (b[2] - b[0]) * s;
    return { w, h: size, nodes: [G(n, kind === 'exitl' ? [-s, 0, 0, s, b[2] * s, -b[1] * s] : [s, 0, 0, s, -b[0] * s, -b[1] * s])] };
  }
  const q = ARROW_SYM[kind]; if (!q) return { w: 0, h: 0, nodes: [] };
  const n = symDL(q[0], { size: 100, fg: f, flip: q[1] }), b = dlBounds(n), s = size / (b[3] - b[1]);
  return { w: (b[2] - b[0]) * s, h: size, nodes: [G(n, [s, 0, 0, s, -b[0] * s, -b[1] * s])] };
}

/* ------------------------------------------------------------------ route shields */
const SHIELDS = {};
const sht = (t, cx, cy, cap, maxW, font, color) => {
  let o = { font, H: cap, color, sx: 1 }, w = textW(t, o);
  if (w > maxW) { o.sx = Math.max(.72, maxW / w); w = textW(t, o); if (w > maxW) { o.H = cap * maxW / w; w = textW(t, o); } }
  return textDL(t, { ...o, x: cx - w / 2, y: cy - o.H / 2 }).nodes;
};
/* plain rectangular number plate */
const rectSh = (bg, fg, bc, q = {}) => (t, h, o) => {
  const font = q.font || o.font, cap = h * (q.cap || .56), tw = textW(t, { font, H: cap }), bw = h * (q.bw ?? .065), r = h * (q.r ?? .14);
  const w = Math.max(h * (q.min || .92), tw + h * (q.pad || .5)), n = [];
  if (bc) { const i = h * (q.inset || 0); if (i) { n.push(P(rectD(0, 0, w, h, r), bg)); n.push(P(rectD(i, i, w - 2 * i, h - 2 * i, Math.max(0, r - i)) + rectD(i + bw, i + bw, w - 2 * i - 2 * bw, h - 2 * i - 2 * bw, Math.max(0, r - i - bw)), bc, { er: 1 })); } else { n.push(P(rectD(0, 0, w, h, r), bc)); n.push(P(rectD(bw, bw, w - 2 * bw, h - 2 * bw, Math.max(0, r - bw)), bg)); } }
  else n.push(P(rectD(0, 0, w, h, r), bg));
  return { w, h, nodes: n.concat(sht(t, w / 2, h / 2, cap, w - h * .3, font, fg)) };
};
/* outline only, takes the colours of the sign it sits on */
const ghostSh = (q = {}) => (t, h, o) => rectSh(q.bg || o.bg, q.fg || o.fg, q.bc || o.fg, q)(t, h, o);
const polySh = (shape, bg, fg, bc, q = {}) => (t, h, o) => {
  const font = q.font || o.font, cap = h * (q.cap || .54), tw = textW(t, { font, H: cap }), bw = h * (q.bw ?? .07);
  const w = Math.max(h * (q.min || 1.15), tw + h * (q.pad || .8)), pts = shape(w, h), r = h * (q.r ?? .1);
  return { w, h, nodes: [P(polyD(pts, r), bc), P(polyD(insetPoly(pts, bw), Math.max(0, r - bw * .6)), bg), ...sht(t, w / 2, h / 2 + h * (q.dy || 0), cap, w - h * .42, font, fg)] };
};
const artSh = (art, q = {}) => (t, h, o) => {
  const key = typeof art === 'function' ? art(t) : art, a = SHIELD_ART[key], s = h / 100, w = a.w * s, n = [];
  for (const [d, f, st, sw] of a.p) n.push({ k: 'p', d, f: f || null, s: st || null, sw, lj: 'round', m: M.s(s) });
  const extra = q.under ? q.under(w, h) : [];
  return { w, h, nodes: [...extra, ...n, ...sht(t, w / 2 + (q.dx || 0) * h, h * (q.cy || .55), h * (q.cap || .42), w * (q.mw || .7), q.font || o.font, q.fg || '#000')] };
};
const hexA = (w, h) => [[h * .16, 0], [w - h * .16, 0], [w, h / 2], [w - h * .16, h], [h * .16, h], [0, h / 2]];
const octW = (w, h) => { const c = h * .28; return [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]]; };
const num = t => t.replace(/^[A-Z]+[\s-]*/i, '');
const defSh = (id, c, n, ex, draw, txt, k) => { SHIELDS[id] = { id, c, n, ex, draw, txt, k: k || 1.36 }; };
const C_E = '#00853f';
defSh('e', 'eu', 'European route', 'E 45', rectSh(C_E, '#fff', '#fff'));
defSh('de-a', 'de', 'Autobahn', '9', polySh(hexA, '#0b4f9e', '#fff', '#fff', { font: 'dinM', cap: .56, min: 1.2, pad: .72 }), num, 1.42);
defSh('de-b', 'de', 'Bundesstrasse', '27', rectSh('#fc0', '#000', '#000', { font: 'dinM', r: .12, bw: .05, inset: .05, min: 1.05 }), num);
defSh('de-x', 'de', 'Junction number', '52', (t, h, o) => polySh((w, hh) => [[hh * .34, 0], [w - hh * .34, 0], [w, hh / 2], [w - hh * .34, hh], [hh * .34, hh], [0, hh / 2]], o.bg, o.fg, o.fg, { font: 'dinM', cap: .55, min: 1.5, pad: .95, bw: .055, r: .05 })(t, h, o), t => t.replace(/^#/, ''));
defSh('at-a', 'at', 'Autobahn / Schnellstrasse', 'A1', polySh((w, h) => [[0, 0], [w, 0], [w - h * .08, h * .78], [w / 2, h], [h * .08, h * .78]], '#0a50a1', '#fff', '#fff', { cap: .44, min: 1.1, pad: .55, dy: -.08, r: .08 }), null, 1.5);
defSh('at-b', 'at', 'Landesstrasse B', 'B 1', rectSh('#0a50a1', '#fff', '#fff'));
defSh('ch-a', 'ch', 'Motorway', '1', rectSh('#d5001f', '#fff', '#fff', { r: .18, min: 1.15 }), num);
defSh('ch-h', 'ch', 'Main road', '12', rectSh('#00519e', '#fff', '#fff', { r: .12, min: 1.1 }), num);
defSh('gb-m', 'gb', 'Motorway', 'M25', (t, h, o) => hueBlue(o.bg) ? plainSh(o.fg)(t, h, o) : rectSh('#0065b3', '#fff', '#fff', { bw: .05, r: .1, pad: .42, cap: .58 })(t, h, o));
defSh('gb-a', 'gb', 'Primary route', 'A1', (t, h, o) => plainSh(hueGreen(o.bg) ? '#fd0' : o.fg)(t, h, o));
defSh('gb-ab', 'gb', 'Primary route, patched', 'A1', rectSh('#00703c', '#fd0', '#fff', { bw: .05, r: .1, pad: .42, cap: .58 }));
defSh('gb-b', 'gb', 'Non-primary', 'B660', (t, h, o) => plainSh(hueGreen(o.bg) ? '#fd0' : o.fg)(t, h, o));
defSh('gb-j', 'gb', 'Junction number', '14', rectSh('#111', '#fff', '#fff', { bw: .06, r: .1, pad: .5, min: 1.05, cap: .58 }), t => t.replace(/^J\s*|^#/i, ''));
defSh('ie-m', 'ie', 'Motorway', 'M50', (t, h, o) => hueBlue(o.bg) ? plainSh(o.fg)(t, h, o) : rectSh('#0065b3', '#fff', '#fff', { bw: .05, r: .1 })(t, h, o));
defSh('ie-n', 'ie', 'National road', 'N11', (t, h, o) => hueGreen(o.bg) ? plainSh('#fd0')(t, h, o) : rectSh('#006b45', '#fd0', '#fff', { bw: .05, r: .1 })(t, h, o));
defSh('ie-r', 'ie', 'Regional road', 'R118', rectSh('#fff', '#000', '#000', { bw: .05, r: .06 }));
defSh('fr-a', 'fr', 'Autoroute', 'A 6', rectSh('#d1201f', '#fff', '#fff', { r: .1, bw: .06 }));
defSh('fr-n', 'fr', 'Route nationale', 'N 20', rectSh('#d1201f', '#fff', '#fff', { r: .1, bw: .06 }));
defSh('fr-d', 'fr', 'Departementale', 'D 906', rectSh('#ffd100', '#000', '#000', { r: .1, bw: .045, inset: .04 }));
defSh('fr-m', 'fr', 'Metropolitaine', 'M 6', rectSh('#58b9e8', '#000', '#fff', { r: .1 }));
defSh('fr-c', 'fr', 'Communale', 'C 4', rectSh('#fff', '#000', '#000', { r: .1, bw: .045, inset: .04 }));
defSh('fr-x', 'fr', 'Exit number', '12', (t, h, o) => { const w = h * 1.35; return { w, h, nodes: [P(circD(w / 2, h / 2, w / 2, h / 2), o.fg), P(circD(w / 2, h / 2, w / 2 - h * .08, h / 2 - h * .08), o.bg), ...sht(t, w / 2, h / 2, h * .5, w * .62, o.font, o.fg)] }; }, t => t.replace(/^#/, ''));
defSh('it-a', 'it', 'Autostrada', 'A1', polySh(octW, '#006837', '#fff', '#fff', { cap: .5, min: 1.2, pad: .62, r: .06 }), null, 1.45);
defSh('it-ss', 'it', 'Strada statale', 'SS 12', rectSh('#0052a5', '#fff', '#fff', { r: .08 }));
defSh('it-sp', 'it', 'Provinciale', 'SP 4', rectSh('#0052a5', '#fff', '#fff', { r: .08, cap: .5 }));
defSh('es-a', 'es', 'Autovia / autopista', 'A-3', rectSh('#0055a4', '#fff', '#fff', { r: .1 }));
defSh('es-n', 'es', 'Nacional', 'N-340', rectSh('#d1201f', '#fff', '#fff', { r: .1 }));
defSh('es-1', 'es', 'Autonomous, 1st level', 'C-31', rectSh('#f08a00', '#000', '#000', { r: .1, bw: .04 }));
defSh('es-2', 'es', 'Autonomous, 2nd level', 'M-501', rectSh('#009a44', '#fff', '#fff', { r: .1 }));
defSh('es-3', 'es', 'Autonomous, 3rd level', 'CV-500', rectSh('#ffd100', '#000', '#000', { r: .1, bw: .04 }));
defSh('pt-a', 'pt', 'Auto-estrada', 'A1', ghostSh({ r: .1 }));
defSh('pt-n', 'pt', 'Nacional', 'N 125', rectSh('#fff', '#000', '#000', { r: .1, bw: .045 }));
defSh('nl-a', 'nl', 'Autosnelweg', 'A2', rectSh('#d5001f', '#fff', '#fff', { r: .16 }));
defSh('nl-n', 'nl', 'N-weg', 'N201', rectSh('#ffd100', '#000', '#000', { r: .16, bw: .05 }));
defSh('nl-s', 'nl', 'Stadsroute', 'S100', ghostSh({ r: .16 }));
defSh('be-a', 'be', 'A / E road', 'E40', rectSh(C_E, '#fff', '#fff', { r: .16 }));
defSh('be-n', 'be', 'N-weg', 'N8', rectSh('#fff', '#000', '#000', { r: .12, bw: .05 }));
defSh('be-r', 'be', 'Ring', 'R0', rectSh('#fff', '#000', '#000', { r: .12, bw: .05 }));
defSh('dk-1', 'dk', 'Primary route', '16', rectSh('#ffd200', '#000', '#000', { r: .12, bw: .045, inset: .04 }));
defSh('dk-2', 'dk', 'Secondary route', '211', rectSh('#fff', '#000', '#000', { r: .12, bw: .045, inset: .04 }));
defSh('se-n', 'se', 'National road', '40', rectSh('#0057a8', '#fff', '#fff', { r: .2, min: 1.15 }));
defSh('no-r', 'no', 'National road', '7', rectSh('#00833e', '#fff', '#fff', { r: .1, min: 1.1 }));
defSh('no-f', 'no', 'County road', '44', rectSh('#fff', '#000', '#000', { r: .1, min: 1.1, bw: .05 }));
defSh('fi-v', 'fi', 'Main road', '3', rectSh('#d5001f', '#fff', '#fff', { r: .1, min: 1.1 }));
defSh('fi-k', 'fi', 'Trunk road', '54', rectSh('#ffd200', '#000', '#000', { r: .1, min: 1.1, bw: .05 }));
defSh('fi-s', 'fi', 'Regional road', '130', rectSh('#fff', '#000', '#000', { r: .1, min: 1.1, bw: .05 }));
defSh('pl-a', 'pl', 'A / S / national', 'S8', rectSh('#c8102e', '#fff', '#fff', { r: .1 }));
defSh('pl-w', 'pl', 'Voivodeship', '719', rectSh('#ffd200', '#000', '#000', { r: .1, bw: .05 }));
defSh('cz-d', 'cz', 'Motorway', 'D1', rectSh('#c8102e', '#fff', '#fff', { r: .1 }));
defSh('cz-1', 'cz', 'Class I / II road', '35', rectSh('#0052a5', '#fff', '#fff', { r: .1 }));
defSh('hu-m', 'hu', 'Autopalya / autout', 'M3', (t, h, o) => hueBlue(o.bg) ? ghostSh({ r: .12 })(t, h, o) : rectSh('#0b4f9e', '#fff', '#fff', { r: .12 })(t, h, o));
defSh('hu-f', 'hu', 'Fout (main road)', '82', (t, h, o) => hueGreen(o.bg) ? ghostSh({ r: .12 })(t, h, o) : rectSh('#00793d', '#fff', '#fff', { r: .12 })(t, h, o));
defSh('green', 'eu', 'Green plate', 'A1', rectSh('#00793d', '#fff', '#fff', { r: .12 }));
defSh('blue', 'eu', 'Blue plate', 'D 8', rectSh('#0052a5', '#fff', '#fff', { r: .12 }));
defSh('red', 'eu', 'Red plate', 'DN 1', rectSh('#c8102e', '#fff', '#fff', { r: .12 }));
defSh('yellow', 'eu', 'Yellow plate', '105', rectSh('#ffd200', '#000', '#000', { r: .12, bw: .05 }));
defSh('white', 'eu', 'White plate', '301', rectSh('#fff', '#000', '#000', { r: .12, bw: .05 }));
defSh('ghost', 'eu', 'Outline plate', 'A1', ghostSh({ r: .12 }));
defSh('plain', 'eu', 'Number only', 'A1', (t, h, o) => plainSh(o.fg)(t, h, o));
defSh('us-i', 'us', 'Interstate', '95', (t, h, o) => artSh(t.length > 2 ? 'interstate3' : 'interstate2', { cy: t.length > 2 ? .54 : .57, cap: t.length > 2 ? .38 : .42, mw: .68, font: 'hwyD', fg: '#fff' })(t, h, o), num, 1.95);
defSh('us-us', 'us', 'US route', '101', (t, h, o) => { const k = t.length > 2 ? 'us3' : 'us2', a = SHIELD_ART[k], p = h * .05, s = (h - 2 * p) / 100, w = a.w * s + 2 * p; return { w, h, nodes: [P(rectD(0, 0, w, h, h * .1), '#111'), { k: 'p', d: a.p[0][0], f: '#fff', m: [s, 0, 0, s, p, p] }, ...sht(t, w / 2, h * .5, h * .46, w * .7, 'hwyD', '#111')] }; }, num, 1.95);
defSh('us-st', 'us', 'State route (circle)', '28', (t, h, o) => { const w = t.length > 2 ? h * 1.25 : h; return { w, h, nodes: [P(rectD(0, 0, w, h, h * .1), '#111'), P(circD(w / 2, h / 2, w / 2 - h * .05, h / 2 - h * .05), '#fff'), ...sht(t, w / 2, h / 2, h * .46, w * .68, 'hwyD', '#111')] }; }, num, 1.9);
defSh('us-sq', 'us', 'State route (square)', '9', rectSh('#fff', '#111', '#111', { font: 'hwyD', r: .1, bw: .05, min: 1, cap: .5 }), num, 1.9);
defSh('us-ca', 'us', 'California', '1', artSh(t => t.length > 2 ? 'ca-spade3' : 'ca-spade2', { cy: .6, cap: .42, mw: .72, font: 'hwyD', fg: '#fff' }), num, 1.95);
defSh('us-ny', 'us', 'New York', '17', artSh('ny', { cy: .52, cap: .44, font: 'hwyD' }), num, 1.95);
defSh('us-pa', 'us', 'Pennsylvania', '28', artSh('pa', { cy: .56, cap: .46, mw: .62, font: 'hwyD' }), num, 1.95);
defSh('us-oh', 'us', 'Ohio', '8', artSh('oh', { cy: .45, cap: .42, font: 'hwyD' }), num, 1.95);
defSh('us-tx', 'us', 'Texas', '71', (t, h, o) => { const a = artSh('tx', { cy: .46, cap: .34, mw: .5, font: 'hwyD' })(t, h, o); return a; }, num, 2.1);
defSh('us-fl', 'us', 'Florida', '60', artSh('fl', { cy: .52, cap: .4, dx: -.08, mw: .5, font: 'hwyD' }), num, 1.95);
defSh('us-wa', 'us', 'Washington', '520', artSh('wa', { cy: .42, cap: .36, mw: .56, font: 'hwyC' }), num, 1.95);
defSh('us-ut', 'us', 'Utah', '12', artSh('ut', { cy: .52, cap: .36, mw: .6, font: 'hwyD' }), num, 1.95);
defSh('us-ga', 'us', 'Georgia', '400', artSh('ga', { cy: .55, cap: .4, mw: .66, font: 'hwyD', dx: -.04 }), num, 1.95);
defSh('us-az', 'us', 'Arizona', '89', artSh('az', { cy: .48, cap: .42, font: 'hwyD', dx: .02 }), num, 1.95);
defSh('us-co', 'us', 'Colorado', '36', artSh('co', { cy: .72, cap: .36, font: 'hwyD' }), num, 1.95);
defSh('us-mn', 'us', 'Minnesota', '55', artSh('mn', { cy: .6, cap: .42, font: 'hwyD', fg: '#fff' }), num, 1.95);
defSh('us-cty', 'us', 'County route', '12', polySh((w, h) => [[w * .5, 0], [w, h * .38], [w * .84, h], [w * .16, h], [0, h * .38]], '#003f87', '#ffcd00', '#ffcd00', { cap: .36, font: 'hwyD', dy: .1, min: 1.06, pad: .55, r: .04 }), num, 1.95);
defSh('ca-tch', 'ca', 'Trans-Canada', '1', (t, h, o) => { const w = h * .98; return { w, h, nodes: [P(rectD(0, 0, w, h, h * .08), '#006747'), P(rectD(h * .035, h * .035, w - h * .07, h - h * .07, h * .06) + rectD(h * .06, h * .06, w - h * .12, h - h * .12, h * .04), '#fff', { er: 1 }), ...symDL('maple', { x: w * .1, y: h * .1, size: h * .8, fg: '#fff' }), ...sht(t, w / 2, h * .48, h * .28, w * .4, 'hwyD', '#006747')] }; }, num, 1.95);
defSh('ca-on', 'ca', "King's Highway", '401', artSh('on', { cy: .62, cap: .36, mw: .62, font: 'hwyD' }), num, 1.95);
defSh('ca-qc', 'ca', 'Autoroute (Quebec)', '40', artSh('qc', { cy: .56, cap: .4, mw: .74, font: 'hwyD', fg: '#fff' }), num, 1.95);
defSh('mx-f', 'mx', 'Carretera federal', '85', artSh('mx', { cy: .56, cap: .34, mw: .62, font: 'hwyD' }), num, 2);
defSh('au-m', 'au', 'Alphanumeric route', 'M1', rectSh('#006747', '#ffcd00', '#ffcd00', { font: 'hwyD', r: .12, cap: .58 }), null, 1.5);
defSh('au-n', 'au', 'National route', '1', artSh('us2', { cy: .5, cap: .46, font: 'hwyD' }), num, 1.95);
defSh('nz-s', 'nz', 'State highway', '1', (t, h, o) => { const w = h * .92; return { w, h, nodes: [P(`M0 ${fx(h * .06)}Q0 0 ${fx(h * .06)} 0H${fx(w - h * .06)}Q${fx(w)} 0 ${fx(w)} ${fx(h * .06)}V${fx(h * .5)}Q${fx(w)} ${fx(h * .82)} ${fx(w / 2)} ${fx(h)}Q0 ${fx(h * .82)} 0 ${fx(h * .5)}Z`, '#fff'), P(`M${fx(h * .05)} ${fx(h * .05)}H${fx(w - h * .05)}V${fx(h * .5)}Q${fx(w - h * .05)} ${fx(h * .77)} ${fx(w / 2)} ${fx(h * .935)}Q${fx(h * .05)} ${fx(h * .77)} ${fx(h * .05)} ${fx(h * .5)}Z`, '#d5001f'), ...sht(t, w / 2, h * .44, h * .46, w * .68, 'hwyD', '#fff')] }; }, num, 1.8);
defSh('jp-r', 'jp', 'National route', '1', (t, h, o) => { const a = SHIELD_ART.tri, k = h / 100; return { w: h, h, nodes: [{ k: 'p', d: a.p[0][0], f: '#004098', s: '#fff', sw: 5, lj: 'round', m: M.s(k) }, ...sht(t, h / 2, h * .4, h * .36, h * .62, 'hwyE', '#fff'), ...sht('ROUTE', h / 2, h * .72, h * .085, h * .4, 'hwyE', '#fff')] }; }, num, 1.8);
defSh('jp-e', 'jp', 'Expressway', 'E1', rectSh('#00693e', '#fff', '#fff', { font: 'hwyE', r: .1 }), null, 1.45);
defSh('jp-p', 'jp', 'Prefectural road', '22', polySh((w, h) => [[w * .25, 0], [w * .75, 0], [w, h / 2], [w * .75, h], [w * .25, h], [0, h / 2]], '#004098', '#fff', '#fff', { font: 'hwyE', min: 1.15, pad: .8, r: .05 }), num, 1.7);
defSh('cn-g', 'cn', 'National expressway', 'G2', (t, h, o) => { const tw = textW(t, { font: 'hwyE', H: h * .46 }), w = Math.max(h * 1.1, tw + h * .5), b = h * .06; return { w, h, nodes: [P(rectD(0, 0, w, h, h * .08), '#fff'), P(rectD(b, b, w - 2 * b, h - 2 * b, h * .04), '#00693e'), P(rectD(b, b, w - 2 * b, h * .2, 0), '#d5001f'), P(rectD(b, b + h * .2, w - 2 * b, h * .025, 0), '#fff'), ...sht(t, w / 2, h * .62, h * .46, w * .8, 'hwyE', '#fff')] }; }, null, 1.7);
defSh('kr-e', 'kr', 'Expressway', '1', artSh('kr', { cy: .58, cap: .38, mw: .66, font: 'hwyD', fg: '#fff' }), num, 1.95);
defSh('in-n', 'in', 'National highway', '44', artSh('in', { cy: .48, cap: .4, mw: .62, font: 'hwyD' }), num, 1.95);
defSh('tr-o', 'tr', 'Otoyol', 'O-4', rectSh('#00693e', '#fff', '#fff', { r: .12 }));
defSh('tr-d', 'tr', 'Devlet yolu', 'D 100', rectSh('#0052a5', '#fff', '#fff', { r: .12 }));
defSh('circle', 'xx', 'Circle', '7', (t, h, o) => ({ w: h, h, nodes: [P(circD(h / 2, h / 2, h / 2), o.fg), P(circD(h / 2, h / 2, h * .43), o.bg), ...sht(t, h / 2, h / 2, h * .46, h * .62, o.font, o.fg)] }));
defSh('hex', 'xx', 'Hexagon', '7', (t, h, o) => polySh(hexA, o.bg, o.fg, o.fg, {})(t, h, o));
defSh('diamond', 'xx', 'Diamond', '7', (t, h, o) => { const pts = [[h / 2, 0], [h, h / 2], [h / 2, h], [0, h / 2]]; return { w: h, h, nodes: [P(polyD(pts, h * .06), o.fg), P(polyD(insetPoly(pts, h * .06), h * .04), o.bg), ...sht(t, h / 2, h / 2, h * .34, h * .5, o.font, o.fg)] }; }, null, 1.7);
function plainSh(col) { return (t, h, o) => { const cap = h / 1.36, r = textDL(t, { font: o.font, H: cap, color: col, x: 0, y: (h - cap) / 2 }); return { w: r.w, h, nodes: r.nodes }; }; }
function hueBlue(c) { const [r, g, b] = hexRgb(c); return b > r + 40 && b > g + 20; }
function hueGreen(c) { const [r, g, b] = hexRgb(c); return g > r + 30 && g >= b; }
const SHIELD_C = { eu: 'Europe', de: 'Germany', at: 'Austria', ch: 'Switzerland', gb: 'United Kingdom', ie: 'Ireland', fr: 'France', it: 'Italy', es: 'Spain', pt: 'Portugal', nl: 'Netherlands', be: 'Belgium', dk: 'Denmark', se: 'Sweden', no: 'Norway', fi: 'Finland', pl: 'Poland', cz: 'Czechia', hu: 'Hungary', us: 'United States', ca: 'Canada', mx: 'Mexico', au: 'Australia', nz: 'New Zealand', jp: 'Japan', cn: 'China', kr: 'Korea', in: 'India', tr: 'Turkey', xx: 'Basic shapes' };
/* h = overall height */
function shieldDL(kind, text, hh, o = {}) {
  const s = SHIELDS[kind] || SHIELDS.ghost;
  return s.draw(String(text), hh, { font: o.font || 'dinM', fg: o.fg || '#000', bg: o.bg || '#fff' });
}
