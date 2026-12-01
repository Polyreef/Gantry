/* ------------------------------------------------------------------ sample project and start */
function sampleProject() {
  A.doc = { ...newDoc(), name: 'Sample signs', pack: 'de' }; useOwn(A.doc); const add_ = (n, list) => { addBoard(n, list, { end: true }); }, S_ = (b, o) => smartEl(b, o);
  add_('A 9 overhead', [S_({ b: 'panel', pack: 'de', cls: 'motorway', H: 350, colGap: 300, columns: [{ sections: [sec(null, ['[A 9] [E 45]', 'München', 'Zentrum'], { lanes: ['down', 'down', 'down'] })] }, { sections: [sec('upright', ['[A 92] [E 53]', 'Deggendorf', '{airport!} Flughafen'])] }] })]);
  add_('Roundabout ahead', [S_({ b: 'map', pack: 'gb', cls: 'primary', H: 210, kind: 'round', stem: 2.5, entry: 'major', title: [], arms: [{ a: -90, w: 'minor', len: 1.2, lines: [ln_('Town centre'), ln_('{parking!} {bus!}')] }, { a: 0, w: 'major', len: 1.5, lines: [ln_('[A631]'), ln_('Gainsborough')] }, { a: 90, w: 'major', len: 1.1, cls: 'motorway', lines: [ln_('[M1]'), ln_('Sheffield')] }] })]);
  add_('Exit 67', [S_({ b: 'panel', pack: 'us', cls: 'motorway', H: 406.4, tabs: [{ t: 'EXIT 67', al: 'right', s: .75 }], columns: [{ sections: [sec(null, ['[I-695]', 'White Marsh', 'Towson']), sec(null, [ln_('EXIT {down*1.5} ONLY', .85)], { cls: 'exit', sep: 'none', pad: .7 })] }] })]);
  add_('Deer', [S_({ ...CATI['w-deer'].b(PACKS.se), pack: 'se', subs: [{ lines: [ln_('{up} 2 km {up}')] }] })]);
  add_('Beaune', [S_({ b: 'panel', pack: 'fr', cls: 'primary', H: 160, columns: [{ sections: [sec('up', ['[A 6] [E 15]', 'Paris', 'Lyon'], { cls: 'motorway' }), sec('left', ['Beaune-Centre'], { cls: 'local' }), sec('right', ['[D 974] Chagny', '{castle-walls!} Hospices'])] }] })]);
  add_('Lane drop', [S_({ ...CATI['ln-drop'].b(PACKS.hu), pack: 'hu' })]);
  add_('Queue warning', [S_({ b: 'vms', pack: 'de', cols: 144, rows: 36, pitch: 25, color: 'amber', fh: 7, pic: 'queue', picSide: 'left', lines: [ln_('QUEUE AHEAD'), ln_('NEXT 3 KM'), ln_('SLOW DOWN', null, { c: 'white' })] })]);
  add_('Silver Lake', customSample());
  A.doc.cur = A.doc.boards[0].id; A.sel = [A.doc.boards[0].els[0].id]; A.part = null;
}
function customSample() {
  const br = '#603311', w = '#ffffff', pth = (d, fill, name, o) => { const b = pathBounds(d); return { id: uid(), type: 'path', x: b[0], y: b[1], d, fill, stroke: null, sw: 0, er: 0, rot: 0, name, ...o }; };
  return [{ id: uid(), type: 'shape', shape: 'rect', x: 0, y: 0, w: 2400, h: 1600, r: 130, fill: br, bc: w, bw: 40, inset: 26, rot: 0, name: 'Plate' },
    { id: uid(), type: 'shape', shape: 'circle', x: 1640, y: 170, w: 300, h: 300, r: 0, fill: '#ffcd00', bc: w, bw: 0, inset: 0, rot: 0, name: 'Sun' },
    pth('M210 900L760 300L980 560L1160 380L1640 900Z', w, 'Mountains'), pth('M760 300L905 471C860 455 842 520 800 486C760 452 712 520 655 415Z', '#9fc6dd', 'Snow'),
    pth('M120 980C340 900 560 1010 800 960C1060 905 1280 1000 1560 950C1830 905 2050 985 2280 940V1080C2020 1120 1780 1050 1540 1090C1260 1135 1030 1050 780 1100C540 1148 330 1050 120 1110Z', '#3b8fd1', 'Lake'),
    { id: uid(), type: 'text', text: 'Silver Lake', font: 'hwyEM', H: 175, color: w, al: 'left', x: 190, y: 1235, rot: 0 },
    { id: uid(), type: 'symbol', sym: 'campsite', w: 190, color: w, bg: br, x: 1560, y: 1220, rot: 0 }, { id: uid(), type: 'symbol', sym: 'swimming', w: 190, color: w, bg: br, x: 1790, y: 1220, rot: 0 }, { id: uid(), type: 'symbol', sym: 'walker', w: 190, color: w, bg: br, x: 2010, y: 1220, rot: 0 }, { id: uid(), type: 'arrow', kind: 'right', size: 230, style: 'perp', color: w, x: 1980, y: 660, rot: 0 }];
}
function boot(state) {
  const css = document.createElement('style'); css.textContent = Object.entries(UI_FONT).map(([w, b]) => `@font-face{font-family:"Gantry DIN";font-weight:${w === '400' ? '100 499' : '500 900'};font-display:swap;src:url(data:font/woff2;base64,${b}) format("woff2")}`).join(''); document.head.append(css);
  if (!IN_FRAME) { try { const t = localStorage.getItem('gantry.theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (_) { /* optional */ } }
  let ok = false; try { const s = state && state.project ? state.project : localStorage.getItem(LSK); if (s) { loadProject(typeof s === 'string' ? JSON.parse(s) : s); ok = A.doc.boards.length > 0; } } catch (_) { /* start fresh */ }
  if (!ok) sampleProject(); if (!A.doc.cur && A.doc.boards[0]) A.doc.cur = A.doc.boards[0].id; if (!A.sel.length && cur() && cur().els.length === 1) A.sel = [cur().els[0].id];
  if (innerWidth <= 980) $('#app').classList.add('noleft', 'noright');
  initCanvas(); initKeys(); dirty('all'); flush(); if (!ok) { hint('Double-click any text on the sign to change it'); const off = () => { hint(''); removeEventListener('pointerdown', off, true); }; setTimeout(off, 9000); addEventListener('pointerdown', off, true); } if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => dirty('top'));
  addEventListener('resize', debounce(() => dirty('canvas', 'strip', 'top'), 120)); addEventListener('beforeunload', e => { try { localStorage.setItem(LSK, projectJson()); } catch (_) { if (!A.saved && !IN_FRAME) e.preventDefault(); } });
}
if (typeof document !== 'undefined') {
  if (location.hash === '#debug') window.gantry = { A, C, D, SH, X, B, act, dirty, flush, undo, redo, cur, els, elById, selEls, elGeo, elBox, elM, boardBox, boardNodes, addFromCatalog, addSmart, addEl, smartEl, setMode, fitView, catalogFor, CATALOG, CATI, PACKS, BUILDERS, SYM, SHIELDS, FONTS, buildSmart, catParams, colourRegions, regionArea, makeDxf, makePlt, makeEps, makePdf, makeZip, exportOne, pdfPage, svgDoc, rasterize, importSvg, addSvg, importFile, parseCsv, mergeBoard, buildSheet, checkBoard, loadProject, projectJson, sampleProject, toS, dlSvg, dlBounds, textDL, lineNode, clone, uid, convertSel, boolOp, group, ungroup, offsetSel, tokenize, hist, drawInspector, startEdit, colorAreas, editStyle, saveSymbol, useOwn }; const hot_ = window.claude && window.claude.hot; if (hot_ && hot_.snapshot) hot_.snapshot(() => ({ project: JSON.parse(projectJson()) })); if (hot_ && hot_.ready) hot_.ready(boot); else boot((hot_ && hot_.data) || {}); }
