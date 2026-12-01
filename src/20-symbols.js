/* ------------------------------------------------------------------ pictograms
   Traffic pictograms drawn for Gantry on a 100x100 grid, plus the CC0 service icons.
   Primitive forms: ['p',d,col] fill · ['e',d,col] even-odd · ['s',d,w,col,cap,join] stroke
   ['c',x,y,r,col] · ['r',x,y,w,h,rx,col] · ['u',id,matrix] reuse · col: fg|bg|R|Y|G|B|O|W|K|#hex */
const SYM = {};
const SYM_CATS = [['warn', 'Hazards'], ['road', 'Road layout'], ['reg', 'Regulatory'], ['move', 'Arrows & movements'], ['people', 'People'], ['veh', 'Vehicles'], ['animal', 'Animals'], ['rail', 'Rail & water'], ['service', 'Services'], ['food', 'Food & lodging'], ['transport', 'Transport'], ['culture', 'Sights & culture'], ['sport', 'Sport & leisure'], ['nature', 'Nature'], ['city', 'Town & industry'], ['works', 'Works & barriers'], ['misc', 'Other']];
const symCol = { R: '#c1121c', Y: '#f7b500', G: '#008351', B: '#0b4f9e', O: '#e15501', W: '#ffffff', K: '#1a1a1a' };
const S = (id, n, c, t, v) => { SYM[id] = { id, n, c, t, v }; };
const ln = (pts, w, col, cap = 'r', join = 'r') => ['s', 'M' + pts.map(p => p.join(' ')).join('L'), w, col || 'fg', cap, join];

/* arrow polygon pointing along angle a (deg, 0 = up), tip at (x,y) */
function arrowD(x, y, a, len, T, W, style = 'perp') {
  const h2 = W / 2, t2 = T / 2; let q;
  if (style === 'tri') { const hh = W * .8; q = [[0, 0], [h2, hh], [t2, hh], [t2, len], [-t2, len], [-t2, hh], [-h2, hh]]; }
  else if (style === 'barb') { const hh = W * .86; q = [[0, 0], [h2, hh], [t2, hh * .74], [t2, len], [-t2, len], [-t2, hh * .74], [-h2, hh]]; }
  else if (style === 'axis') { const k = T * 1.25; q = [[0, 0], [h2, h2], [h2, h2 + k], [t2, t2 + k], [t2, len], [-t2, len], [-t2, t2 + k], [-h2, h2 + k], [-h2, h2]]; }
  else if (style === 'flat') { const k = T * 1.35; q = [[0, 0], [h2, h2], [h2 - k, h2], [t2, t2 + k], [t2, len], [-t2, len], [-t2, t2 + k], [-h2 + k, h2], [-h2, h2]]; }
  else { const t = T * .95, u = t * Math.SQRT1_2, k = t * Math.SQRT2; q = [[0, 0], [h2, h2], [h2 - u, h2 + u], [t2, t2 + k], [t2, len], [-t2, len], [-t2, t2 + k], [-h2 + u, h2 + u], [-h2, h2]]; }
  const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  return 'M' + q.map(p => fx(x + p[0] * c - p[1] * s) + ' ' + fx(y + p[0] * s + p[1] * c)).join('L') + 'Z';
}
/* head only (to cap a stroked shaft); returns [d, distance from tip where the shaft may start] */
function headD(x, y, a, T, W, style = 'tri') {
  if (style === 'tri') return arrowD(x, y, a, W * .8, T, W, 'tri');
  return arrowD(x, y, a, T / 2 + T * 1.4, T, W, style);
}

/* ---------- hazards */
const CARB = 'M30 42L36 24Q37 20 41 20H59Q63 20 64 24L70 42Q75 44 75 50V66Q75 68 73 68H72V73Q72 76 69 76H64Q61 76 61 73V68H39V73Q39 76 36 76H31Q28 76 28 73V68H27Q25 68 25 66V50Q25 44 30 42Z';
const CARW = 'M37 41L41 27H59L63 41Z';
S('car-back', 'Car (rear)', 'veh', 'vehicle', [['p', CARB], ['p', CARW, 'bg'], ['r', 29, 49, 10, 6, 2, 'bg'], ['r', 61, 49, 10, 6, 2, 'bg']]);
S('danger-mark', 'Other danger', 'warn', 'exclamation', [['p', 'M41 4H59L56 62H44Z'], ['c', 50, 82, 11]]);
S('slippery', 'Slippery road', 'warn', 'skid', [['u', 'car-back', [.92, -.16, .16, .92, -4, 2]], ['s', 'M36 98C22 88 50 84 40 72', 6.5, 'fg', 'b'], ['s', 'M66 96C52 86 80 82 70 68', 6.5, 'fg', 'b']]);
S('gravel', 'Loose chippings', 'warn', 'stones', [['u', 'car-back', [.95, 0, 0, .95, -18, -8]], ['p', 'M62 58l7-4 6 4-2 7-8 1zM76 70l8-3 5 5-4 7-8-1zM58 74l7-2 5 5-3 6-8-1zM82 50l6-3 5 4-2 6-7 1zM72 86l8-2 4 5-3 6-8 0zM90 84l5-1 3 4-2 4-6 0zM56 90l5-2 4 4-3 4-5 0zM94 64l4 0 1 5-4 3-3-3zM70 42l5-2 4 4-3 4-6-1z']]);
S('rocks', 'Falling rocks', 'warn', 'stones,landslide', [['p', 'M99 4V96H56L60 80L70 72L72 56L82 48L84 28L94 20Z'], ['p', 'M50 26L62 22L70 30L66 42L54 42ZM36 46L46 42L54 50L52 60L40 62L33 55ZM18 68L30 62L40 72L36 84L22 86L14 78ZM8 90l6-5 8 4-1 7H10zM42 88l8-4 6 5-2 7H43zM62 50l6-2 4 5-4 5-6-2z']]);
S('uneven', 'Uneven road', 'warn', 'bumpy', [['p', 'M2 66H10C20 66 22 38 33 38C44 38 44 58 50 58C56 58 56 38 67 38C78 38 80 66 90 66H98V80H2Z']]);
S('bump', 'Hump / bump', 'warn', 'speed bump', [['p', 'M2 66H16C32 66 34 34 50 34C66 34 68 66 84 66H98V80H2Z']]);
S('dip', 'Dip', 'warn', 'ditch', [['p', 'M2 36H16C32 36 34 64 50 64C66 64 68 36 84 36H98V80H2Z']]);
S('descent', 'Steep descent', 'warn', 'hill,slope', [['p', 'M4 38L96 86H4Z']]);
S('ascent', 'Steep ascent', 'warn', 'hill,slope', [['p', 'M96 38L4 86H96Z']]);
S('hill-truck', 'Hill (lorry)', 'warn', 'slope,truck', [['p', 'M2 92L98 92L98 50Z'], ['u', 'truck', [.64, -.28, .28, .64, 2, 30]]]);
S('snowflake', 'Ice or snow', 'warn', 'winter,frost', [0, 60, 120].flatMap(a => { const m = (x, y) => M.p(M.ra(a, 50, 50), x, y).map(v => +v.toFixed(2)); return [ln([m(50, 3), m(50, 97)], 6.5, 'fg', 'b'), ln([m(37, 12), m(50, 25), m(63, 12)], 6, 'fg', 'b', 'm'), ln([m(37, 88), m(50, 75), m(63, 88)], 6, 'fg', 'b', 'm')]; }));
S('crosswind', 'Crosswind', 'warn', 'windsock', [['s', 'M14 98V8', 7], ['p', 'M18 14L34 17V49L18 52Z'], ['p', 'M42 18.5L56 21V45L42 47.5Z'], ['p', 'M64 22.5L78 25V41L64 43.5Z'], ['p', 'M86 26.5L97 28.5V37.5L86 39.5Z'], ['s', 'M18 15.5L96 29.5M18 50.5L96 36.5', 3]]);
S('low-aircraft', 'Low-flying aircraft', 'warn', 'plane', [['u', 'airport', [.62, -.78, .78, .62, -20, 58]]]);
S('signals', 'Traffic signals', 'warn', 'lights', [['r', 30, 1, 40, 98, 10], ['c', 50, 20, 12.5, 'R'], ['c', 50, 50, 12.5, 'Y'], ['c', 50, 80, 12.5, 'G']]);
S('queue', 'Traffic queues', 'warn', 'jam,congestion', [['u', 'car-back', [.5, 0, 0, .5, 40, -8]], ['u', 'car-back', [.62, 0, 0, .62, 2, 14]], ['u', 'car-back', [.78, 0, 0, .78, 24, 37]]]);
S('tunnel-portal', 'Tunnel', 'warn', 'portal', [['p', 'M4 94V50C4 22 24 4 50 4C76 4 96 22 96 50V94H76V52C76 36 66 24 50 24C34 24 24 36 24 52V94Z'], ['p', 'M47 46H53L54 58H46ZM45.5 66H54.5L56 80H44ZM43 87H57L57.6 94H42.4Z']]);
S('soft-verge', 'Soft verge', 'warn', 'shoulder', [['p', 'M2 74H60L72 84L98 88V98H2Z'], ['u', 'car-back', [.82, .3, -.3, .82, 34, -8]]]);
S('grounding', 'Risk of grounding', 'warn', 'low bridge,hump', [['p', 'M2 84C26 84 34 66 50 66C66 66 74 84 98 84V94H2Z'], ['p', 'M4 52H66V62H4ZM68 34H84L94 46V62H68Z'], ['c', 14, 68, 8], ['c', 84, 68, 8], ['p', 'M72 39H82L88 46H72Z', 'bg']]);
S('ford', 'Ford / flood', 'warn', 'water', [['u', 'car-back', [.95, 0, 0, .95, 2.5, -12]], ['s', 'M2 70q8-8 16 0t16 0 16 0 16 0 16 0 16 0', 6, 'fg', 'b'], ['s', 'M2 86q8-8 16 0t16 0 16 0 16 0 16 0 16 0', 6, 'fg', 'b']]);
S('quay-car', 'Quayside', 'warn', 'river bank,harbour', [['p', 'M2 54H40V96H2Z'], ['p', 'M33 22L58 10Q62 8 65 12L78 28L89 33Q93 35 92 39L89 50L80 52A9 9 0 0 1 64 59L52 46A9 9 0 0 1 36 36L31 34Q29 24 33 22Z'], ['p', 'M42 25L56 18L62 26L50 33ZM66 28L64 20L73 31L70 33Z', 'bg'], ['s', 'M46 74q7-7 14 0t14 0 14 0 14 0M46 90q7-7 14 0t14 0 14 0 14 0', 6, 'fg', 'b']]);
S('swing-bridge', 'Opening bridge', 'warn', 'drawbridge', [['p', 'M2 60H24V92H2ZM76 60H98V92H76Z'], ['s', 'M22 58L46 22', 10, 'fg', 'b'], ['s', 'M78 58L54 22', 10, 'fg', 'b'], ['s', 'M28 84q5.5-6 11 0t11 0 11 0 11 0', 5.5, 'fg', 'b']]);
S('fog', 'Fog', 'warn', 'mist', [['u', 'car-back', [.8, 0, 0, .8, 10, -10]], ['s', 'M8 60H62M76 60H94M20 74H92M6 88H40M54 88H82', 6.5, 'fg', 'r']]);
S('rain', 'Rain', 'warn', 'wet', [['p', 'M26 58A19 19 0 0 1 25 20A24 24 0 0 1 70 16A21 21 0 0 1 76 58Z'], ['s', 'M28 70L22 86M46 70L38 92M64 70L58 86M82 70L74 92', 6, 'fg', 'r']]);
S('high-voltage', 'High voltage', 'warn', 'electric', [['p', 'M58 2L20 56H44L34 98L80 38H54Z']]);
S('speed-camera', 'Speed camera', 'warn', 'radar', [['r', 22, 8, 62, 40, 5], ['c', 44, 28, 11, 'bg'], ['c', 44, 28, 5.5], ['r', 62, 16, 14, 8, 1.5, 'bg'], ['p', 'M48 48H58V98H48Z'], ['s', 'M18 20L2 12M16 30H0M18 40L2 48', 4.5, 'fg', 'r']]);

/* ---------- road layout */
S('bend-r', 'Bend to right', 'road', 'curve', [['s', 'M36 98V64C36 50 45 43 60 30', 16, 'fg', 'b'], ['p', headD(84, 5, 44, 16, 50)]]);
S('bends-r', 'Double bend, first right', 'road', 'curve', [['s', 'M36 99V82L62 60L38 38V28', 14, 'fg', 'b', 'r'], ['p', headD(38, 1, 0, 14, 42)]]);
S('turn-r', 'Sharp turn right', 'road', 'corner', [['s', 'M28 98V46Q28 36 38 36H62', 16, 'fg', 'b'], ['p', headD(98, 36, 90, 16, 48)]]);
S('turns-r', 'Reverse turn', 'road', 'corner', [['s', 'M28 99V76H62V30', 15, 'fg', 'b', 'm'], ['p', headD(62, 1, 0, 15, 44)]]);
S('winding-r', 'Winding road', 'road', 'curve', [['s', 'M40 99C40 88 62 86 62 74C62 62 38 62 38 48C38 38 50 38 50 28', 13, 'fg', 'b'], ['p', headD(50, 1, 0, 13, 40)]]);
S('hairpin-r', 'Hairpin', 'road', 'curve', [['s', 'M24 98V44C24 2 72 2 72 44V64', 15, 'fg', 'b'], ['p', headD(72, 97, 180, 15, 44)]]);
S('loop-r', '270 degree loop', 'road', 'ramp', [['s', 'M52 98V50C52 22 88 26 86 50C84 70 60 64 38 64H30', 13, 'fg', 'b'], ['p', headD(2, 64, -90, 13, 38)]]);
S('narrows', 'Road narrows', 'road', 'narrow', [['s', 'M22 99V74L38 52V1M78 99V74L62 52V1', 12, 'fg', 'b', 'm']]);
S('narrows-r', 'Narrows on right', 'road', 'narrow', [['s', 'M28 99V1M78 99V74L60 52V1', 12, 'fg', 'b', 'm']]);
S('widens', 'Road widens', 'road', '', [['s', 'M38 99V52L22 28V1M62 99V52L78 28V1', 12, 'fg', 'b', 'm']]);
S('lane-ends-r', 'Lane ends', 'road', 'merge', [['s', 'M24 99V1M80 99V74L60 46V1', 10, 'fg', 'b', 'm'], ['s', 'M46 99V84M46 74V60', 8, 'fg', 'b']]);
S('two-way', 'Two-way traffic', 'road', 'opposing', [['p', arrowD(28, 98, 180, 96, 16, 44, 'tri')], ['p', arrowD(72, 2, 0, 96, 16, 44, 'tri')]]);
S('divided', 'Divided road begins', 'road', 'median', [['p', 'M40 40Q50 26 60 40V99H40Z'], ['s', 'M26 99V62Q26 44 18 26', 10, 'fg', 'b'], ['p', headD(12, 8, -18, 10, 30)], ['s', 'M74 76V26', 10, 'fg', 'b'], ['p', headD(74, 6, 0, 10, 30)]]);
S('cross-plus', 'Crossroads', 'road', 'intersection', [['s', 'M50 2V98M2 50H98', 20, 'fg', 'b']]);
S('cross-x', 'Crossroads (give way)', 'road', 'intersection', [['s', 'M14 14L86 86M86 14L14 86', 17, 'fg', 'b']]);
S('cross-prio', 'Crossroads with priority', 'road', 'intersection', [['p', arrowD(50, 2, 0, 96, 19, 46, 'tri')], ['s', 'M6 66H94', 9, 'fg', 'b']]);
S('side-r', 'Side road right', 'road', 'junction', [['p', arrowD(42, 2, 0, 96, 19, 46, 'tri')], ['s', 'M42 66H92', 9, 'fg', 'b']]);
S('side-rd', 'Side road, angled', 'road', 'junction,merge', [['p', arrowD(42, 2, 0, 96, 19, 46, 'tri')], ['s', 'M42 58L80 92', 9, 'fg', 'b']]);
S('stagger', 'Staggered junction', 'road', 'intersection', [['p', arrowD(50, 2, 0, 96, 19, 46, 'tri')], ['s', 'M50 54H94M6 76H50', 9, 'fg', 'b']]);
S('tee', 'T-junction', 'road', 'intersection', [['s', 'M50 98V32', 20, 'fg', 'b'], ['s', 'M2 24H98', 20, 'fg', 'b']]);
S('side-plain-r', 'Side road (plain)', 'road', 'intersection', [['s', 'M38 2V98', 20, 'fg', 'b'], ['s', 'M38 52H96', 20, 'fg', 'b']]);
S('wye', 'Y-junction', 'road', 'intersection', [['s', 'M50 98V56M50 60L16 8M50 60L84 8', 19, 'fg', 'b', 'm']]);
S('merge-r', 'Merging traffic', 'road', 'join', [['p', arrowD(42, 2, 0, 96, 19, 46, 'tri')], ['s', 'M78 98V86C78 66 52 66 46 48', 10, 'fg', 'b']]);
S('roundabout-arrows', 'Roundabout', 'road', 'circle', [0, 120, 240].flatMap(a => { const R = M.ra(a, 50, 50), m = (x, y) => M.p(R, x, y).map(v => +v.toFixed(2)), p = t => { const q = t * Math.PI / 180; return [50 + 34 * Math.sin(q), 50 - 34 * Math.cos(q)]; }; const s = m(...p(94)), e = m(...p(22)); const tip = m(...p(-13)), bo = m(50 + 54 * Math.sin(.45), 50 - 54 * Math.cos(.45)), bi = m(50 + 15 * Math.sin(.45), 50 - 15 * Math.cos(.45)); return [['s', `M${s}A34 34 0 0 0 ${e}`, 14, 'fg', 'b'], ['p', `M${tip}L${bo}L${bi}Z`]]; }));
S('ring-arms', 'Roundabout plan', 'road', 'circle', [['e', circD(50, 50, 32) + circD(50, 50, 17)], ['s', 'M50 98V80M50 20V2M2 50H20M80 50H98', 15, 'fg', 'b']]);
S('exit-r', 'Exit', 'road', 'ausfahrt,sortie', [['s', 'M34 98V2', 16, 'fg', 'b'], ['s', 'M34 72C36 52 52 40 74 18', 14, 'fg', 'b']]);
S('exit-arrow-r', 'Exit (arrows)', 'road', 'ausfahrt,sortie', [['p', arrowD(28, 1, 0, 98, 15, 38, 'tri')], ['s', 'M28 92C30 76 46 68 73 51', 13, 'fg', 'b'], ['p', headD(94, 38, 58, 13, 38)]]);
S('ix-cross', 'Motorway interchange', 'road', 'kreuz,cloverleaf', [['s', 'M50 2V98M2 50H98', 13, 'fg', 'b'], ...[[30, 30], [70, 30], [30, 70], [70, 70]].map(q => ['s', circD(q[0], q[1], 16), 6.5])]);
S('ix-fork', 'Motorway fork', 'road', 'dreieck', [['s', 'M50 98V62C50 40 24 36 24 4M50 62C50 40 76 36 76 4', 16, 'fg', 'b']]);
S('motorway', 'Motorway', 'road', 'autobahn,autoroute', [['p', 'M26 99L40 48H47L46 99ZM74 99L60 48H53L54 99ZM42 40L46.5 4H48.800L47.6 40ZM58 40L53.5 4H51.200L52.4 40Z'], ['p', 'M2 34H98V47H88V56H78V47H22V56H12V47H2Z']]);
S('dead-end', 'No through road', 'road', 'cul-de-sac', [['r', 42, 30, 16, 68, 0], ['r', 18, 8, 64, 22, 0, 'R']]);
S('lane-closed', 'Lane closed', 'road', 'roadworks', [['r', 43, 26, 14, 74, 0], ['r', 24, 10, 52, 16, 0, 'R']]);
S('zebra', 'Zebra crossing', 'road', 'crosswalk', [['p', 'M6 98L16 62H28L22 98ZM32 98L36 62H47L45 98ZM55 98L53 62H64L68 98ZM78 98L72 62H84L94 98Z']]);

/* ---------- movements */
S('m-ahead', 'Ahead', 'move', 'straight', [['p', arrowD(50, 2, 0, 96, 20, 70)]]);
S('m-right', 'Right', 'move', '', [['p', arrowD(98, 50, 90, 96, 20, 70)]]);
S('m-left', 'Left', 'move', '', [['p', arrowD(2, 50, -90, 96, 20, 70)]]);
S('m-down', 'Down', 'move', '', [['p', arrowD(50, 98, 180, 96, 20, 70)]]);
S('m-keep-r', 'Keep right', 'move', 'pass', [['p', arrowD(86, 86, 135, 100, 20, 70)]]);
S('m-keep-l', 'Keep left', 'move', 'pass', [['p', arrowD(14, 86, 225, 100, 20, 70)]]);
S('m-upright', 'Up right', 'move', 'diagonal', [['p', arrowD(86, 14, 45, 100, 20, 70)]]);
S('m-upleft', 'Up left', 'move', 'diagonal', [['p', arrowD(14, 14, -45, 100, 20, 70)]]);
S('m-turn-r', 'Turn right', 'move', 'bend', [['s', 'M30 98V52Q30 38 44 38H74', 19, 'fg', 'b'], ['p', headD(98, 38, 90, 19, 62, 'perp')]]);
S('m-turn-l', 'Turn left', 'move', 'bend', [['s', 'M70 98V52Q70 38 56 38H26', 19, 'fg', 'b'], ['p', headD(2, 38, -90, 19, 62, 'perp')]]);
S('m-ahead-r', 'Ahead or right', 'move', '', [['p', arrowD(34, 1, 0, 97, 16, 52)], ['s', 'M34 74Q36 56 54 56H78', 15, 'fg', 'b'], ['p', headD(98, 56, 90, 15, 48, 'perp')]]);
S('m-ahead-l', 'Ahead or left', 'move', '', [['p', arrowD(66, 1, 0, 97, 16, 52)], ['s', 'M66 74Q64 56 46 56H22', 15, 'fg', 'b'], ['p', headD(2, 56, -90, 15, 48, 'perp')]]);
S('m-left-right', 'Left or right', 'move', '', [['s', 'M50 98V66Q50 48 68 46H78M50 66Q50 48 32 46H22', 15, 'fg', 'b'], ['p', headD(99, 46, 90, 15, 52, 'perp')], ['p', headD(1, 46, -90, 15, 52, 'perp')]]);
S('m-either', 'Pass either side', 'move', '', [['s', 'M50 8V34M50 30L24 70M50 30L76 70', 14, 'fg', 'b', 'r'], ['p', headD(12, 92, 213, 14, 44, 'perp')], ['p', headD(88, 92, 147, 14, 44, 'perp')]]);
S('m-uturn-l', 'U-turn', 'move', 'uturn', [['s', 'M72 98V40C72 8 28 8 28 40V74', 17, 'fg', 'b'], ['p', headD(28, 98, 180, 17, 54, 'perp')]]);
S('m-double', 'Two-way arrow', 'move', 'left right', [['p', 'M2 50L30 22L38 30L26 42H74L62 30L70 22L98 50L70 78L62 70L74 58H26L38 70L30 78Z']]);
S('m-updown', 'Up-down arrow', 'move', '', [['p', 'M50 2L78 30L70 38L58 26V74L70 62L78 70L50 98L22 70L30 62L42 74V26L30 38L22 30Z']]);
S('chevron', 'Chevron', 'move', 'curve marker', [['p', 'M14 2H50L88 50L50 98H14L52 50Z']]);
S('triangle-up', 'Triangle up', 'move', '', [['p', 'M50 8L96 90H4Z']]);
S('bullet-ring', 'City centre', 'city', 'centrum,centre,bullseye', [['e', circD(50, 50, 46) + circD(50, 50, 32)], ['c', 50, 50, 16]]);

/* ---------- people */
const WALK = [['c', 54, 10.5, 9], ln([[53, 29], [51, 51]], 16), ln([[51, 54], [44, 72], [30, 93]], 9.5), ln([[52, 54], [61, 73], [69, 94]], 9.5), ln([[50, 27], [37, 40], [27, 53]], 7), ln([[57, 27], [67, 41], [74, 53]], 7)];
S('walker', 'Pedestrian', 'people', 'walking', WALK);
S('crossing', 'Pedestrian crossing', 'people', 'zebra,crosswalk', [['u', 'walker', [.84, 0, 0, .84, 9, -2]], ['p', 'M2 99L10 84H20L14 99ZM24 99L29 84H39L36 99ZM46 99L48 84H58L58 99ZM68 99L67 84H77L80 99ZM90 99L86 84H95L100 99Z']]);
S('children', 'Children', 'people', 'school,kids', [['c', 69, 13, 8.5], ln([[68, 29], [64, 49]], 13), ln([[64, 52], [52, 62], [54, 82]], 8), ln([[65, 52], [74, 68], [90, 74]], 8), ln([[67, 28], [56, 39], [45, 39]], 6.5), ln([[70, 29], [81, 40], [92, 34]], 6.5), ['c', 27, 32, 7.5], ln([[27, 46], [25, 62]], 11.5), ln([[25, 64], [14, 74], [16, 92]], 7), ln([[26, 64], [35, 78], [47, 86]], 7), ln([[26, 45], [15, 54], [5, 50]], 5.5), ln([[29, 45], [38, 45], [45, 39]], 5.5)]);
S('worker', 'Road works', 'people', 'roadworks,digging,construction', [['c', 55, 12, 9], ln([[55, 31], [66, 52]], 16), ln([[67, 56], [55, 72], [58, 95]], 9.5), ln([[69, 56], [80, 74], [91, 95]], 9.5), ln([[53, 30], [52, 46], [41, 53]], 7), ln([[56, 32], [59, 47], [50, 52]], 6.5), ['s', 'M27 66L70 40', 5, 'fg', 'b'], ['p', 'M10 72L27 59L33 69L14 80Z'], ['p', 'M0 97C6 85 13 80 22 80C32 80 40 87 45 97Z']]);
S('elderly', 'Elderly people', 'people', 'old,frail', [['c', 30, 14, 8], ln([[32, 29], [36, 52]], 14), ln([[36, 54], [32, 74], [30, 95]], 8.5), ln([[37, 54], [44, 74], [44, 95]], 8.5), ln([[30, 30], [22, 46], [15, 52]], 6), ['s', 'M13 50V96', 4.5, 'fg', 'r'], ['c', 68, 22, 7.5], ln([[69, 36], [70, 54]], 13), ['p', 'M62 50H79L86 78H58Z'], ln([[66, 78], [64, 95]], 7.5), ln([[77, 78], [78, 95]], 7.5), ln([[67, 36], [57, 48], [50, 54]], 5.5), ['s', 'M49 53V96', 4, 'fg', 'r']]);
S('man', 'Man', 'people', 'toilet,wc', [['c', 50, 10, 9.5], ['p', 'M36 23H64Q72 23 72 31V58Q72 62 68 62T64 58V35H62.500V95Q62.5 99 57.5 99T52.5 95V62H47.500V95Q47.5 99 42.5 99T37.5 95V35H36V58Q36 62 32 62T28 58V31Q28 23 36 23Z']]);
S('woman', 'Woman', 'people', 'toilet,wc', [['c', 50, 10, 9.5], ['p', 'M41 23H59Q66 23 68 29L77 56Q78 60 74.5 61T70 58.500L62.5 36H61L73 70H62V95Q62 99 57 99T52.5 95V70H47.500V95Q47.5 99 43 99T38 95V70H27L39 36H37.500L30 58.500Q29 62 25.5 61T23 56L32 29Q34 23 41 23Z']]);
S('adult-child', 'Pedestrian zone', 'people', 'adult,child,footpath', [['c', 36, 10, 9], ['p', 'M25 22H47Q53 22 55 27L62 46Q64 50 61 52T56 50L49 36V95Q49 99 44 99T39 95V62H33V95Q33 99 28 99T23 95V36L19 53Q18 57 14.5 56T12 51L17 27Q19 22 25 22Z'], ['c', 73, 42, 7.5], ['p', 'M66 52H80Q85 52 86 56L90 72Q91 75 88 76T84 74L81 64V96Q81 99 77.5 99T74 96V80H72V96Q72 99 68.5 99T65 96V66L59 56Q56 52 59 50T64 52Z']]);
S('ped-cycle', 'Pedestrians and cycles', 'people', 'shared path', [['u', 'walker', [.56, 0, 0, .56, 20, -2]], ['s', 'M2 58H98', 4, 'fg', 'b'], ['u', 'bicycle', [.62, 0, 0, .62, 19, 44]]]);
S('ped-bike-split', 'Segregated path', 'people', 'separate', [['u', 'adult-child', [.52, 0, 0, .52, -4, 24]], ['s', 'M50 4V96', 4, 'fg', 'b'], ['u', 'bicycle', [.5, 0, 0, .5, 50, 25]]]);
S('run-exit', 'Emergency exit', 'people', 'escape,fire exit', [['c', 48, 14, 8.5], ln([[46, 30], [42, 50]], 14), ln([[42, 52], [30, 62], [33, 82]], 8.5), ln([[43, 52], [56, 64], [66, 86]], 8.5), ln([[44, 29], [31, 34], [26, 46]], 6.5), ln([[50, 30], [60, 42], [72, 40]], 6.5), ['s', 'M10 96V4H24', 5, 'fg', 'b', 'm'], ['p', 'M78 96L98 96L98 76Z']]);
S('rider', 'Horse rider', 'people', 'equestrian', [['u', 'horse-riding', [1, 0, 0, 1, 0, 0]]]);
S('school-cross', 'School crossing', 'people', 'children,us', [['c', 34, 12, 8.5], ['p', 'M26 24H42Q48 24 50 29L58 47L54 52L46 42V94H38V62H32L26 94H17L24 40L16 52L11 47L19 30Q21 24 26 24Z'], ['c', 70, 34, 7.5], ['p', 'M63 45H78Q82 45 84 49L91 64L87 68L79 59V72H84L80 95H74L73 76H70L66 95H59L64 72V58L58 66L53 62L59 49Q60 45 63 45Z']]);
S('skier', 'Skiers', 'people', 'ski', [['u', 'skiing', [1, 0, 0, 1, 0, 0]]]);

/* ---------- vehicles */
S('car-front', 'Car (front)', 'veh', 'motor vehicle', [['p', 'M18 46L28 24Q30 20 35 20H65Q70 20 72 24L82 46Q90 48 90 56V74Q90 76 88 76H86V82Q86 86 82 86H76Q72 86 72 82V76H28V82Q28 86 24 86H18Q14 86 14 82V76H12Q10 76 10 74V56Q10 48 18 46Z'], ['p', 'M27 45L34 28H66L73 45Z', 'bg'], ['c', 23, 60, 6, 'bg'], ['c', 77, 60, 6, 'bg'], ['r', 38, 60, 24, 6, 2, 'bg']]);
S('car-side', 'Car (side)', 'veh', 'motor vehicle', [['p', 'M2 66V56Q2 50 9 49L22 46L34 32Q38 28 45 28H66Q72 28 76 32L86 45L92 47Q98 49 98 56V66Q98 68 95 68H89A11.5 11.5 0 0 0 66 68H35A11.5 11.5 0 0 0 12 68H5Q2 68 2 66Z'], ['p', 'M31 45L40 35Q42 33 45 33H53V45ZM58 33H66Q69 33 71 35L78 45H58Z', 'bg'], ['c', 23.5, 68, 8.5], ['c', 77.5, 68, 8.5]]);
S('truck-side', 'Lorry', 'veh', 'truck,hgv', [['p', 'M36 18H98V68H91A10 10 0 0 0 71 68H36ZM8 36H32V68H30A10 10 0 0 0 10 68H2V52L6 38Q6.5 36 8 36Z'], ['p', 'M10.5 41H25V52H7.500Z', 'bg'], ['c', 20, 70, 7.5], ['c', 81, 70, 7.5], ['r', 30, 60, 8, 8, 0]]);
S('truck-back', 'Lorry (rear)', 'veh', 'truck,hgv', [['p', 'M24 6H76V72H74V82Q74 85 71 85H65Q62 85 62 82V76H38V82Q38 85 35 85H29Q26 85 26 82V72H24Z'], ['r', 48.8, 10, 2.4, 46, 0, 'bg'], ['r', 24, 56, 52, 3, 0, 'bg'], ['r', 28, 63, 9, 6, 1, 'bg'], ['r', 63, 63, 9, 6, 1, 'bg']]);
S('bus-side', 'Bus', 'veh', 'coach', [['p', 'M4 30Q4 22 12 22H92Q97 22 97 28V70H91A9.5 9.5 0 0 0 72 70H34A9.5 9.5 0 0 0 15 70H4Z'], ['p', 'M9 30H21V48H9ZM25 30H38V48H25ZM42 30H55V48H42ZM59 30H72V48H59ZM76 30H91V48H76Z', 'bg'], ['c', 24.5, 71, 7], ['c', 81.5, 71, 7]]);
S('moto-rider', 'Motorcycle with rider', 'veh', 'motorbike', [['e', circD(18, 74, 16) + circD(18, 74, 8.5)], ['e', circD(82, 74, 16) + circD(82, 74, 8.5)], ['p', 'M16 72L30 42L24 40V34H36L38 46Q48 40 58 46L72 48L90 46L92 52L76 56L80 72L70 78H42L36 60L22 78Z'], ['c', 48, 12, 8.5], ln([[52, 28], [62, 44]], 13), ln([[50, 28], [44, 40], [32, 40]], 6.5), ln([[62, 46], [48, 52], [52, 70]], 8)]);
S('tractor', 'Tractor', 'veh', 'agricultural', [['e', circD(70, 66, 25) + circD(70, 66, 10)], ['e', circD(20, 76, 15) + circD(20, 76, 5.5)], ['p', 'M6 42H44V16Q44 12 48 12H80Q84 12 84 16V38A31 31 0 0 0 40 70H36A18 18 0 0 0 4 60V46Q4 42 6 42Z'], ['p', 'M51 19H77V35Q62 34 51 42Z', 'bg'], ['r', 18, 22, 6, 22, 1]]);
S('trailer', 'Trailer', 'veh', '', [['r', 24, 26, 74, 40, 2], ['p', 'M2 60H26V66H2Z'], ['c', 62, 70, 11, 'bg'], ['c', 62, 70, 8.5], ['r', 6, 60, 5, 18, 0]]);
S('truck-trailer', 'Lorry with trailer', 'veh', 'road train', [['u', 'truck-side', [.56, 0, 0, .56, 0, 26]], ['u', 'trailer', [.5, 0, 0, .56, 50, 26]]]);
S('tanker', 'Tanker', 'veh', 'dangerous goods', [['p', 'M46 24H88A12 20 0 0 1 88 64H46A12 20 0 0 1 46 24ZM8 36H32V68H30A10 10 0 0 0 10 68H2V52L6 38Q6.5 36 8 36Z'], ['p', 'M10.5 41H25V52H7.500Z', 'bg'], ['r', 28, 62, 70, 6, 0], ['c', 20, 70, 8.5], ['c', 70, 71, 8.5], ['c', 88, 71, 8.5]]);
S('hazmat', 'Dangerous goods', 'veh', 'explosive,adr', [['p', 'M14 12H86V70H82V82Q82 86 78 86H70Q66 86 66 82V74H34V82Q34 86 30 86H22Q18 86 18 82V70H14Z'], ['p', 'M50 18L58 30L72 26L66 39L78 48L64 50L64 62L54 53L44 63L42 51L26 52L36 42L27 30L41 32Z', 'O']]);
S('pollute', 'Water-pollutant load', 'veh', 'water protection', [['p', 'M14 8H86V58H14Z'], ['p', 'M20 60H30V68H20ZM70 60H80V68H70Z'], ['p', 'M20 40q7-7 15 0t15 0 15 0 15 0V52H20Z', '#3b8fd1'], ['s', 'M4 82q8-8 16 0t16 0 16 0 16 0 16 0 16 0', 7, 'fg', 'b']]);
S('horse-cart', 'Horse-drawn cart', 'veh', 'animal', [['e', circD(80, 72, 17) + circD(80, 72, 11)], ['s', 'M80 56V88M64 72H96', 4], ['p', 'M54 40H98L94 58H60Z'], ['s', 'M56 54L28 60', 4.5, 'fg', 'b'], ['p', 'M4 38L10 26L14 20L17 24L22 34L40 36Q50 38 50 48V58L54 72L50 92H45L47 74L41 62L26 62L24 76L25 92H20L18 74L14 60L12 44L6 46Z']]);
S('handcart', 'Handcart', 'veh', '', [['p', 'M22 34H84L76 64H30Z'], ['s', 'M84 38L98 22', 6, 'fg', 'r'], ['c', 48, 76, 15, 'bg'], ['e', circD(48, 76, 14) + circD(48, 76, 7)], ['s', 'M72 64L78 90', 6, 'fg', 'r']]);
S('tow', 'Tow away', 'veh', 'removal', [['p', 'M2 42H14L22 54H46V70H41A8.5 8.5 0 0 0 24 70H18A8.5 8.5 0 0 0 2 66ZM7 46V54H16L11 46Z'], ['c', 10, 71, 6], ['c', 32.5, 71, 6], ['s', 'M42 56L58 24', 5, 'fg', 'b'], ['s', 'M58 24L62 48', 3], ['p', 'M52 60L62 46L72 34Q75 31 80 33L92 39Q96 41 97 46L99 60Q99 64 96 65L90 66A9 9 0 0 0 73 69L64 70A9 9 0 0 0 54 68Z'], ['p', 'M67 47L75 38L80 40V48ZM83 41L91 45L92 49L83 48Z', 'bg'], ['c', 82, 72, 7]]);
S('overtake', 'Overtaking cars', 'veh', 'no passing', [['u', 'car-back', [.84, 0, 0, .84, -18, 8], 'R'], ['u', 'car-back', [.84, 0, 0, .84, 34, 8]]]);
S('overtake-truck', 'Overtaking lorry', 'veh', 'no passing', [['u', 'truck-back', [.8, 0, 0, .8, -14, 12], 'R'], ['u', 'car-back', [.8, 0, 0, .8, 34, 14]]]);
S('escort', 'Snow plough', 'veh', 'winter service', [['p', 'M30 30H54V44H92V70H87A9 9 0 0 0 69 70H51A9 9 0 0 0 33 70H30Z'], ['p', 'M36 36H48V48H36Z', 'bg'], ['c', 42, 72, 7], ['c', 78, 72, 7], ['p', 'M4 44H12L20 84H2Z'], ['s', 'M14 62H32', 6, 'fg', 'b'], ['p', 'M54 24H92L84 40H62Z']]);

/* ---------- animals */
S('deer', 'Wild animals (deer)', 'animal', 'stag', [['p', 'M33 41C40 38 52 38 62 41C72 43 80 45 86 50L92 46L91 54C93 60 90 64 88 67C92 72 95 80 99 92L95 94C90 86 85 79 79 75C83 81 85 88 86 97L81 98C78 89 74 80 68 74C62 68 60 64 59 60C52 61 46 60 41 59C39 62 34 67 26 71C18 74 11 74 5 73L4 69C11 69 18 67 24 63C21 64 14 62 6 57L8 53C15 57 21 58 27 56C24 52 23 46 22 41L21 36C16 38 10 39 5 37C4 35 5 33 8 32L17 27C18 25 20 23 22 23L21 18L25 22C28 24 30 28 31 33Z'], ['s', 'M24 23C22 16 18 12 11 10M19 13.500L18 4M26 23C28 15 33 10 41 7M33 11.500L31 2M37 8.500L46 12', 3.2, 'fg', 'r']]);
S('cow', 'Cattle', 'animal', 'livestock', [['u', 'slaughterhouse', [1, 0, 0, 1, 0, 0]]]);
S('moose', 'Moose', 'animal', 'elk', [['p', 'M22 34C30 28 38 28 46 32C58 36 72 36 84 42C92 46 94 54 92 62L94 78L93 98H87L86 80L80 66L78 80L80 98H74L71 80L68 62C58 64 50 62 44 60L43 78L44 98H38L36 78L34 62L31 78L33 98H27L25 76L24 56C20 56 18 60 16 64L11 60C8 54 6 48 2 46C1 42 4 38 8 37L14 33Z'], ['p', 'M20 34C12 30 8 22 8 10L14 14L15 5L21 13L24 4L27 15L31 8L32 18C32 26 28 32 24 35Z']]);
S('kangaroo', 'Kangaroo', 'animal', 'australia', [['p', 'M16 20L19 8L23 15L27 7L29 18L36 24C36 28 32 30 28 30C32 38 42 38 52 44C62 50 68 60 70 70C78 78 88 80 98 80V86C86 88 74 86 66 80C64 84 60 87 56 88L40 90L22 96L20 92L40 84C46 82 48 78 46 74C42 72 38 68 37 63C33 60 32 54 33 50L24 58L12 60L11 56L21 53L28 44C22 40 20 34 20 30C16 28 14 24 16 20Z']]);
S('frog', 'Toads / frogs', 'animal', 'amphibian', [['p', 'M50 8C58 8 63 13 64 20C72 24 76 34 76 44C76 54 72 62 66 68L80 74L84 86L96 90L94 95L80 92L72 82L58 74C53 76 47 76 42 74L28 82L20 92L6 95L4 90L16 86L20 74L34 68C28 62 24 54 24 44C24 34 28 24 36 20C37 13 42 8 50 8Z'], ['s', 'M28 38L14 32L6 18M72 38L86 32L94 18', 6, 'fg', 'r'], ['c', 41, 17, 5.5], ['c', 59, 17, 5.5], ['c', 41, 17, 2.4, 'bg'], ['c', 59, 17, 2.4, 'bg']]);
S('sheep', 'Sheep', 'animal', 'livestock', [['p', 'M30 30A11 11 0 0 1 46 25A12 12 0 0 1 64 26A12 12 0 0 1 80 31A12 12 0 0 1 91 44A12 12 0 0 1 86 60A11 11 0 0 1 72 66A12 12 0 0 1 54 67A12 12 0 0 1 37 63A12 12 0 0 1 26 50A11 11 0 0 1 30 30Z'], ['p', 'M4 44L14 30Q18 25 25 28L30 34L26 52Q20 56 12 54Q4 52 4 44Z'], ['s', 'M40 62V94M52 64V94M72 62V94M82 58V94', 6.5, 'fg', 'b']]);
S('boar', 'Wild boar', 'animal', 'pig', [['p', 'M2 62L10 52L20 42L22 32L30 38C44 28 66 26 80 34C92 40 96 50 94 60L96 66L92 66L90 72L92 92H85L82 76L76 70L68 72L70 92H63L59 72H46L46 92H39L37 74L33 72L33 92H26L25 72C16 70 8 70 2 68Z'], ['c', 20, 52, 2.2, 'bg'], ['s', 'M9 66L6 58', 3, 'bg']]);
S('duck', 'Ducks', 'animal', 'birds', [['p', 'M34 8C44 8 50 15 49 24C48 32 44 36 46 42C56 44 72 42 82 30C86 46 84 62 72 72C66 77 58 79 50 79V92H58V97H42V79C28 76 20 66 22 54C23 46 30 42 29 34C26 34 20 33 16 30L4 30L14 23C20 20 20 8 34 8Z'], ['c', 34, 18, 3, 'bg']]);
S('squirrel', 'Squirrel', 'animal', '', [['p', 'M24 30C24 22 30 16 37 18L38 10L43 18C48 22 48 30 44 36C56 38 62 50 60 64C62 60 64 54 64 46C62 28 70 10 86 14C98 18 98 36 90 48C84 58 82 66 80 76C78 88 66 92 54 92H26V86L38 84C36 78 34 72 34 66L26 68L18 64L20 60L30 58L34 48C30 44 26 42 22 42C18 40 20 34 24 30Z'], ['c', 32, 27, 2.6, 'bg']]);
S('bear', 'Bear', 'animal', '', [['p', 'M2 50C4 44 8 42 12 38C12 32 16 28 20 30C24 26 32 26 38 30C52 24 72 24 84 34C96 44 96 60 94 72L98 88V92H84L80 74C74 76 66 76 60 74L62 88V92H48L44 74C40 74 36 73 33 71L32 88L33 92H20L18 66L12 60C8 60 2 58 2 50Z'], ['c', 16, 44, 2.2, 'bg']]);

/* ---------- rail & water */
S('gate', 'Level crossing with barrier', 'rail', 'fence', [['r', 4, 34, 92, 9, 0], ['r', 4, 62, 92, 9, 0], ...[10, 27, 45.5, 64, 81].map(x => ['p', `M${x} 18L${x + 4.5} 12L${x + 9} 18V88H${x}Z`])]);
S('steam', 'Level crossing, no barrier', 'rail', 'train,locomotive', [['p', 'M4 44Q4 40 8 40H58V22H54V14H96V22H92V70H96V76H6L0 92H14L18 76H4Z'], ['r', 64, 28, 20, 16, 1, 'bg'], ['p', 'M12 40V28L9 20H25L22 28V40Z'], ['p', 'M34 40V36A7 7 0 0 1 48 36V40Z'], ['c', 30, 82, 10.5], ['c', 54, 82, 10.5], ['c', 80, 82, 12.5], ['c', 30, 82, 4, 'bg'], ['c', 54, 82, 4, 'bg'], ['c', 80, 82, 5, 'bg'], ['p', 'M18 14A6 6 0 0 1 24 5A8 8 0 0 1 38 6A6 6 0 0 1 48 11A4.5 4.5 0 0 1 44 16Q30 12 18 14Z']]);
S('crossbuck', "St Andrew's cross", 'rail', 'railway', [['s', 'M6 26L94 74M94 26L6 74', 15, 'fg', 'b']]);
S('rxr', 'Railroad advance', 'rail', 'us', [['s', 'M8 8L92 92M92 8L8 92', 9, 'fg', 'b']]);
S('bed-h', 'Hospital H', 'service', 'hospital', [['p', 'M18 6H36V40H64V6H82V94H64V56H36V94H18Z']]);
S('parking-p', 'Parking P', 'service', 'car park', [['e', 'M24 4H54C74 4 84 16 84 34S74 64 54 64H42V96H24ZM42 20V48H52C62 48 66 42 66 34S62 20 52 20Z']]);
S('extinguisher', 'Fire extinguisher', 'service', 'fire', [['p', 'M36 34Q36 26 50 26T64 34V92Q64 98 58 98H42Q36 98 36 92Z'], ['r', 46, 14, 8, 14, 0], ['s', 'M50 16L74 6M50 18H28Q18 18 18 30V58', 6, 'fg', 'r'], ['p', 'M12 56H24V74H12Z'], ['r', 42, 48, 16, 22, 2, 'bg']]);
S('snow-chains', 'Snow chains', 'reg', 'winter', [['e', circD(50, 50, 47) + circD(50, 50, 35)], ['e', circD(50, 50, 28) + circD(50, 50, 10)], ...Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180, p = (r, o) => [50 + r * Math.sin(a + o), 50 - r * Math.cos(a + o)].map(v => v.toFixed(1)); return ['s', `M${p(24, -.12)}L${p(48.5, .12)}M${p(24, .12)}L${p(48.5, -.12)}`, 2.6, 'bg', 'b']; })]);
S('horn', 'Horn', 'reg', 'no sounding', [['p', 'M98 20V80L60 62H40V70Q40 78 32 78H22Q14 78 14 70V62H2V40H60ZM22 62V68Q22 70 24 70H30Q32 70 32 68V62Z']]);
S('axle', 'Axle', 'reg', 'weight limit', [['r', 16, 22, 14, 56, 4], ['r', 70, 22, 14, 56, 4], ['r', 28, 46, 44, 8, 0]]);
S('limit-w', 'Width limit marks', 'reg', 'width', [['p', 'M2 34L24 50L2 66ZM98 34L76 50L98 66Z']]);
S('limit-h', 'Height limit marks', 'reg', 'height', [['p', 'M34 2L50 24L66 2ZM34 98L50 76L66 98Z']]);
S('length-mark', 'Length limit', 'reg', 'length', [['u', 'truck-side', [.86, 0, 0, .86, 7, -8]], ['p', 'M2 88L16 80V85H84V80L98 88L84 96V91H16V96Z']]);
S('gap-mark', 'Minimum distance', 'reg', 'spacing', [['u', 'car-back', [.5, 0, 0, .5, -13, 28]], ['u', 'car-back', [.5, 0, 0, .5, 63, 28]], ['p', 'M26 84L36 78V82H64V78L74 84L64 90V86H36V90Z']]);
S('hand-stop', 'Stop hand', 'reg', '', [['u', 'hand', [1, 0, 0, 1, 0, 0]]]);
S('living', 'Living street', 'city', 'home zone,play', [['p', 'M2 96V40L24 18L46 40V96H30V70H18V96Z'], ['r', 14, 48, 8, 10, 0, 'bg'], ['r', 27, 48, 8, 10, 0, 'bg'], ['c', 66, 34, 6.5], ln([[66, 46], [65, 60]], 10), ln([[65, 62], [58, 74], [54, 90]], 6), ln([[66, 62], [74, 72], [82, 84]], 6), ln([[65, 45], [56, 52]], 5), ln([[68, 45], [78, 50], [86, 44]], 5), ['c', 92, 88, 6]]);
S('person-car', 'Car with two people', 'reg', 'hov,car pool', [['u', 'car-pool', [1, 0, 0, 1, 0, 0]]]);
S('diamond-lane', 'HOV diamond', 'reg', 'carpool', [['e', 'M50 2L80 50L50 98L20 50ZM50 22L34 50L50 78L66 50Z']]);
S('maple', 'Maple leaf', 'misc', 'canada', [['p', 'M50 2L58 18L67 13L63 36L74 26L77 33L90 30L85 43L96 49L78 62L81 72L53 68L54 98H46L47 68L19 72L22 62L4 49L15 43L10 30L23 33L26 26L37 36L33 13L42 18Z']]);
S('eu-stars', 'EU stars', 'misc', 'europe,border', Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return ['p', polyD(starPoly(5, 50 + 39 * Math.sin(a), 50 - 39 * Math.cos(a), 8.6, 3.35))]; }));
S('crown', 'Crown', 'misc', 'royal', [['p', 'M8 84L2 30L26 52L36 18L50 46L64 18L74 52L98 30L92 84Z'], ['c', 2.5, 25, 5], ['c', 36, 13, 5], ['c', 64, 13, 5], ['c', 97.5, 25, 5], ['r', 10, 88, 80, 9, 2]]);
S('no-entry-bar', 'Bar', 'reg', 'no entry', [['r', 8, 38, 84, 24, 0]]);
S('wifi', 'Wi-Fi', 'service', 'internet', [['c', 50, 84, 9], ['s', 'M29 64A30 30 0 0 1 71 64M14 48A51 51 0 0 1 86 48M0 31A71 71 0 0 1 100 31', 9, 'fg', 'b']]);
S('ev-pump', 'EV charging point', 'service', 'charger,electric', [['p', 'M14 12Q14 4 22 4H54Q62 4 62 12V90H66V98H10V90H14Z'], ['p', 'M40 18L24 50H36L32 76L52 40H40Z', 'bg'], ['s', 'M62 60H72V78Q72 86 79 86T86 78V44L92 34', 5.5, 'fg', 'b', 'r'], ['p', 'M82 16H87V26H92V16H97V30Q97 37 89.5 37T82 30Z']]);
S('hydrogen', 'Hydrogen', 'service', 'h2,fuel', [['p', 'M14 12Q14 4 22 4H54Q62 4 62 12V90H66V98H10V90H14Z'], ['p', 'M20 20H27V32H37V20H44V52H37V39H27V52H20ZM47 44Q48 39 53 39T58 44Q58 47 54 50L52 52H58V56H46V53L51 48Q53 46 53 45T52 43.500T50.5 45Z', 'bg'], ['s', 'M62 60H72V78Q72 86 79 86T86 78V40', 5.5, 'fg', 'b', 'r'], ['p', 'M80 24H92V42H80Z']]);
S('park-ride', 'Park and ride', 'service', 'p+r', [['u', 'parking-p', [.6, 0, 0, .6, -10, 0]], ['s', 'M50 30H74M62 18V42', 7], ['u', 'bus', [.5, 0, 0, .5, 48, 50]]]);
S('exit-box', 'Exit (box arrow)', 'road', 'sortie,uscita', [['e', 'M8 8H92V92H8ZM18 18V82H82V18Z'], ['p', arrowD(74, 26, 45, 54, 11, 38)]]);
S('viewpoint-rays', 'Viewpoint', 'culture', 'panorama', [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const R = M.ra(a, 50, 50), m = (x, y) => M.p(R, x, y).map(v => v.toFixed(1)).join(' '); return ['p', `M${m(50, 30)}L${m(58, 4)}L${m(42, 4)}Z`]; }));
S('knot', 'Place of interest', 'culture', 'sight,looped square', [['s', 'M32 32H68V68H32ZM32 32V20A12 12 0 1 0 20 32H32M68 32H80A12 12 0 1 0 68 20V32M68 68V80A12 12 0 1 0 80 68H68M32 68H20A12 12 0 1 0 32 80V68', 9, 'fg', 'b', 'm']]);
S('church', 'Church', 'culture', 'chapel', [['p', 'M22 2H28V10H36V16H28V26L42 48V56L70 48L98 62V98H2V48L22 26V16H14V10H22Z'], ['p', 'M18 60H32V76H18ZM58 68A8 8 0 0 1 74 68V99H58Z', 'bg']]);
S('castle-walls', 'Castle', 'culture', 'fortress', [['p', 'M2 20H10V28H16V20H24V28H30V20H36V46H44V40H50V46H56V40H62V46H64V4H72V12H78V4H86V12H92V4H98V98H62V76A10 10 0 0 0 42 76V98H2Z'], ['r', 15, 52, 8, 14, 0, 'bg'], ['r', 77, 36, 8, 14, 0, 'bg']]);

for (const q of CC0_ICONS) {
  const id = q[0] in SYM ? q[0] + '-i' : q[0];
  SYM[id] = { id, n: q[2], c: q[1], t: q[3], v: [[q[5] ? 'e' : 'p', q[4]]], vb: 1000 };
}

/* draw a pictogram into a size×size box at (x,y) */
function symDL(id, o) {
  const s = SYM[id]; if (!s) return [];
  const fg = o.fg || '#000', bg = o.bg || '#fff', size = o.size, out = [];
  const base = M.mul(M.t(o.x || 0, o.y || 0), o.flip ? [-1, 0, 0, 1, size, 0] : M.I);
  const go = (sym, m, f, depth) => {
    const col = c => !c || c === 'fg' ? f : c === 'bg' ? bg : c[0] === '#' ? c : (o.mono ? f : symCol[c] || f);
    for (const q of sym.v) {
      if (q[0] === 'p') out.push({ k: 'p', d: q[1], f: col(q[2]), m });
      else if (q[0] === 'e') out.push({ k: 'p', d: q[1], f: col(q[2]), er: 1, m });
      else if (q[0] === 's') out.push({ k: 'p', d: q[1], s: col(q[3]), sw: q[2], lc: q[4] === 'r' ? 'round' : q[4] === 's' ? 'square' : 'butt', lj: q[5] === 'm' ? 'miter' : q[5] === 'r' || q[4] === 'r' ? 'round' : 'miter', m });
      else if (q[0] === 'c') out.push({ k: 'p', d: circD(q[1], q[2], q[3]), f: col(q[4]), m });
      else if (q[0] === 'r') out.push({ k: 'p', d: rectD(q[1], q[2], q[3], q[4], q[5]), f: col(q[6]), m });
      else if (q[0] === 'u' && depth < 4) { const t = SYM[q[1]]; if (t) go(t, M.mul(m, M.mul(q[2], t.vb ? M.s(100 / t.vb) : M.I)), q[3] ? col(q[3]) : f, depth + 1); }
    }
  };
  go(s, M.mul(base, M.s(size / (s.vb || 100))), fg, 0);
  return out;
}
