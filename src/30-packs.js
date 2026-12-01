/* ------------------------------------------------------------------ country style packs
   Colours, lettering and layout habits for each country. Starting points for design,
   not a substitute for the national drawing standards. */
const RAL = [
  ['#0b4f9e', 'Traffic blue', 'RAL 5017'], ['#ffcc00', 'Traffic yellow', 'RAL 1023'], ['#c1121c', 'Traffic red', 'RAL 3020'], ['#00793d', 'Traffic green', 'RAL 6024'],
  ['#ffffff', 'Traffic white', 'RAL 9016'], ['#111111', 'Traffic black', 'RAL 9017'], ['#8f9695', 'Traffic grey A', 'RAL 7042'], ['#4e5452', 'Traffic grey B', 'RAL 7043'],
  ['#f08a00', 'Traffic orange', 'RAL 2009'], ['#7a4218', 'Tourist brown', 'RAL 8023'], ['#992572', 'Traffic purple', 'RAL 4006'], ['#b7e000', 'Fluorescent yellow-green', 'RAL 6038'],
  ['#006747', 'MUTCD green', 'PMS 342'], ['#003f87', 'MUTCD blue', 'PMS 294'], ['#603311', 'MUTCD brown', 'PMS 469'], ['#ffcd00', 'MUTCD yellow', 'PMS 116'], ['#ff7900', 'MUTCD orange', 'PMS 152'], ['#af1e2d', 'MUTCD red', 'PMS 187'],
];
const PACKS = {};
const K = '#111111', W = '#ffffff', RED = '#c1121c', YEL = '#ffcc00';
const mkCls = o => { const r = {}; for (const k in o) { const [n, bg, fg, bc] = o[k]; r[k] = { n, bg, fg, bc: bc || fg }; } return r; };
function pack(id, n, o) {
  const p = {
    id, n, side: 'R', dist: 'km', speed: 'km/h', u: 'mm', hm: 'cap',
    warn: { shape: 'tri', bg: W, bc: RED, fg: K }, reg: { bg: W, bc: RED, fg: K }, mand: { bg: '#0b4f9e', fg: W }, info: { bg: '#0b4f9e', fg: W },
    sh: [], town: { bg: W, fg: K, bc: K }, street: { bg: '#0b4f9e', fg: W, bc: W }, stop: 'STOP', fam: 'vienna',
    ...o,
  };
  p.f = { main: 'dinM', heavy: 'dinB', narrow: 'dinE', num: null, ...o.f }; p.f.num = p.f.num || p.f.main;
  p.H = { motorway: 350, primary: 175, local: 126, ...o.H };
  p.dir = { bw: .085, inset: .07, r: .42, px: .78, py: .68, gap: .66, arrow: 'perp', sep: .075, split: 'class', splitGap: 0, align: 'left', upper: false, ...o.dir };
  p.cls = mkCls(o.cls);
  PACKS[id] = p;
}
const BROWN = '#7a4218';
const EU_E = [/^E[\s-]*\d/, 'e'], JN = k => [/^#/, k];

pack('de', 'Germany', {
  dir: { bw: .07, inset: .1, r: .42, splitGap: .1 },
  cls: { motorway: ['Motorway', '#0b4f9e', W], primary: ['Main road', YEL, K], local: ['Local / in town', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K], cycle: ['Cycle route', W, '#00793d'], green: ['Green', '#00793d', W] },
  sh: [JN('de-x'), EU_E, [/^A\s*\d/, 'de-a'], [/^B\s*\d/, 'de-b']], town: { bg: YEL, fg: K, bc: K, kind: 'de' },
});
pack('at', 'Austria', {
  f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .1, r: .4 },
  cls: { motorway: ['Motorway', '#0a50a1', W], primary: ['Main road', W, K], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f7b500', K], green: ['Green', '#00793d', W] },
  sh: [JN('ghost'), EU_E, [/^[AS]\s*\d/, 'at-a'], [/^[BL]\s*\d/, 'at-b']], mand: { bg: '#0a50a1', fg: W }, info: { bg: '#0a50a1', fg: W }, town: { bg: W, fg: K, bc: '#0a50a1' }, street: { bg: '#0a50a1', fg: W, bc: W },
});
pack('ch', 'Switzerland', {
  f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .09, r: .35 },
  cls: { motorway: ['Motorway', '#00793d', W], primary: ['Main road', '#00519e', W], local: ['Minor road', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K], cycle: ['Cycle route', RED, W] },
  sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'ch-a'], [/^H?\s*\d/, 'ch-h']], mand: { bg: '#00519e', fg: W }, info: { bg: '#00519e', fg: W }, town: { bg: '#00519e', fg: W, bc: W }, street: { bg: '#00519e', fg: W, bc: W },
});
pack('gb', 'United Kingdom', {
  side: 'L', dist: 'mi', speed: 'mph', hm: 'x', f: { main: 'trnM', heavy: 'trnH', narrow: 'trnM' }, dir: { bw: .14, inset: 0, r: .4, px: .8, py: .72, gap: .72, arrow: 'axis', sep: .12, split: 'patch' },
  cls: { motorway: ['Motorway', '#0065b3', W], primary: ['Primary route', '#00703c', W], local: ['Non-primary', W, K], tourist: ['Tourist', '#6b3a1e', W], temp: ['Temporary', '#fdcb00', K], black: ['Goods vehicles', K, W], mod: ['Ministry of Defence', W, K, RED], cycle: ['Cycle / walking', '#0065b3', W] },
  sh: [JN('gb-j'), [/^J\s*\d/, 'gb-j'], [/^M\d|\(M\)/, 'gb-m'], [/^\(?A\s*\d/, 'gb-a'], [/^\(?B\s*\d/, 'gb-b'], EU_E], H: { motorway: 420, primary: 210, local: 140 }, mand: { bg: '#0065b3', fg: W }, info: { bg: '#0065b3', fg: W }, town: { bg: W, fg: K, bc: K, kind: 'gb' }, street: { bg: W, fg: K, bc: K, kind: 'gb' },
});
pack('ie', 'Ireland', {
  side: 'L', f: { main: 'trnM', heavy: 'trnH', narrow: 'trnM' }, dir: { bw: .12, inset: 0, r: .4, gap: .68, arrow: 'axis', split: 'patch' }, warn: { shape: 'diamond', bg: '#ffcd00', bc: K, fg: K },
  cls: { motorway: ['Motorway', '#0065b3', W], primary: ['National road', '#006b45', W], local: ['Regional / local', W, K], tourist: ['Tourist', '#6b3a1e', W], temp: ['Temporary', '#f08a00', K] },
  sh: [JN('gb-j'), [/^M\d/, 'ie-m'], [/^N\d/, 'ie-n'], [/^[RL]\d/, 'ie-r'], EU_E], H: { primary: 210, local: 140 }, mand: { bg: '#0065b3', fg: W }, info: { bg: '#0065b3', fg: W }, street: { bg: '#006b45', fg: W, bc: W },
});
pack('fr', 'France', {
  f: { main: 'hwyEM', heavy: 'hwyEM', narrow: 'hwyD' }, dir: { bw: .085, inset: .07, r: .3, px: .72, py: .6, gap: .58, upper: true, split: 'all', splitGap: .12 },
  cls: { motorway: ['Motorway', '#0a4c9c', W], primary: ['Main road', '#007a3d', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K], cycle: ['Cycle', W, '#007a3d'] },
  sh: [JN('fr-x'), EU_E, [/^A\s*\d/, 'fr-a'], [/^(N|RN)\s*\d/, 'fr-n'], [/^D\s*\d/, 'fr-d'], [/^M\s*\d/, 'fr-m'], [/^C\s*\d/, 'fr-c']], H: { motorway: 320, primary: 160, local: 125 }, town: { bg: W, fg: K, bc: RED }, street: { bg: '#0a3c8c', fg: W, bc: '#00704a', kind: 'fr' },
});
pack('it', 'Italy', {
  f: { main: 'trnH', heavy: 'trnH', narrow: 'trnM' }, dir: { bw: .085, inset: .07, r: .34, upper: true, gap: .6, split: 'all', splitGap: .1 },
  cls: { motorway: ['Motorway', '#006837', W], primary: ['Main road', '#0052a5', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K], industry: ['Industrial area', K, YEL] },
  sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'it-a'], [/^(SS|S\.S\.)\s*\d/, 'it-ss'], [/^(SP|SR)\s*\d/, 'it-sp']], H: { motorway: 300, primary: 150, local: 100 }, street: { bg: W, fg: '#0052a5', bc: '#0052a5' },
});
pack('es', 'Spain', {
  f: { main: 'trnH', heavy: 'trnH', narrow: 'trnM' }, dir: { bw: .07, inset: .08, r: .42, gap: .62 },
  cls: { motorway: ['Motorway', '#0055a4', W], primary: ['Main road', W, K], local: ['Urban', '#0055a4', W], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K], green: ['Green', '#007a3d', W] },
  sh: [JN('ghost'), EU_E, [/^(A|AP|R|M)-?\d{1,2}$/, 'es-a'], [/^N-/, 'es-n'], [/^[A-Z]{1,2}-\d{2}$/, 'es-1'], [/^[A-Z]{1,2}-\d{3}$/, 'es-2'], [/^[A-Z]{1,2}-\d{4}$/, 'es-3']], H: { motorway: 300, primary: 200, local: 125 }, town: { bg: W, fg: K, bc: RED }, street: { bg: '#0055a4', fg: W, bc: W },
});
pack('pt', 'Portugal', {
  f: { main: 'trnM', heavy: 'trnH', narrow: 'trnM' }, dir: { bw: .085, inset: .06, r: .36 },
  cls: { motorway: ['Motorway', '#0055a4', W], primary: ['Main road', '#007a3d', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K] },
  sh: [JN('ghost'), EU_E, [/^(A|IP|IC)\s*\d/, 'pt-a'], [/^(N|EN|R)\s*\d/, 'pt-n']],
});
pack('nl', 'Netherlands', {
  f: { main: 'hwyE', heavy: 'hwyEM', narrow: 'hwyD' }, dir: { bw: .07, inset: 0, r: .28, gap: .6, splitGap: .08 },
  cls: { motorway: ['Motorway', '#0a4c9c', W], primary: ['Main road', '#0a4c9c', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K], cycle: ['Cycle route', W, '#c8102e'] },
  sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'nl-a'], [/^N\s*\d/, 'nl-n'], [/^S\s*\d/, 'nl-s']], H: { primary: 200, local: 120 }, mand: { bg: '#0a4c9c', fg: W }, info: { bg: '#0a4c9c', fg: W }, town: { bg: '#0a4c9c', fg: W, bc: W }, street: { bg: '#0a4c9c', fg: W, bc: W },
});
pack('be', 'Belgium', {
  f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .08, r: .3 },
  cls: { motorway: ['On motorway', '#0a4c9c', W], green: ['To motorway', '#007a3d', W], primary: ['Main road', '#0a4c9c', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K] },
  sh: [JN('ghost'), [/^E\s*\d/, 'be-a'], [/^A\s*\d/, 'be-n'], [/^R\s*\d/, 'be-r'], [/^N\s*\d/, 'be-n']],
});
pack('dk', 'Denmark', {
  f: { main: 'trnM', heavy: 'trnH', narrow: 'trnM' }, dir: { bw: .07, inset: .08, r: .34, arrow: 'axis' },
  cls: { motorway: ['Off the motorway', '#0063a8', W], green: ['Via motorway', '#007a3d', W], primary: ['Overhead', '#0063a8', W], local: ['Ordinary road', W, K, RED], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K] },
  sh: [JN('ghost'), EU_E, [/^\d{1,2}$/, 'dk-1'], [/^\d{3}$/, 'dk-2']], mand: { bg: '#0063a8', fg: W }, info: { bg: '#0063a8', fg: W }, town: { bg: W, fg: K, bc: K, kind: 'skyline' },
});
pack('se', 'Sweden', {
  f: { main: 'hwyE', heavy: 'hwyEM', narrow: 'hwyD' }, dir: { bw: .07, inset: .07, r: .4 }, warn: { shape: 'tri', bg: '#ffd200', bc: RED, fg: K }, reg: { bg: '#ffd200', bc: RED, fg: K },
  cls: { motorway: ['Motorway', '#00804a', W], primary: ['Other roads', '#0057a8', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K], yellow: ['Private road', '#ffd200', K, RED] },
  sh: [JN('ghost'), EU_E, [/^\d/, 'se-n']], mand: { bg: '#0057a8', fg: W }, info: { bg: '#0057a8', fg: W }, town: { bg: '#0057a8', fg: W, bc: W, kind: 'skyline' }, street: { bg: W, fg: K, bc: K },
});
pack('no', 'Norway', {
  f: { main: 'hwyE', heavy: 'hwyEM', narrow: 'hwyD' }, dir: { bw: .07, inset: .07, r: .36 },
  cls: { motorway: ['Motorway', '#0057a8', W], primary: ['Other roads', YEL, K], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K] },
  sh: [JN('ghost'), EU_E, [/^\d{1,2}$/, 'no-r'], [/^\d{3}/, 'no-f']], mand: { bg: '#0057a8', fg: W }, info: { bg: '#0057a8', fg: W },
});
pack('fi', 'Finland', {
  f: { main: 'hwyE', heavy: 'hwyEM', narrow: 'hwyD' }, dir: { bw: .07, inset: .07, r: .34 }, warn: { shape: 'tri', bg: '#ffd200', bc: RED, fg: K }, reg: { bg: '#ffd200', bc: RED, fg: K },
  cls: { motorway: ['Motorway', '#00804a', W], primary: ['Other roads', '#0057a8', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K] },
  sh: [JN('ghost'), EU_E, [/^\d{1,2}$/, 'fi-v'], [/^\d{3}/, 'fi-s']], mand: { bg: '#0057a8', fg: W }, info: { bg: '#0057a8', fg: W }, town: { bg: '#0057a8', fg: W, bc: W, kind: 'skyline' },
});
pack('pl', 'Poland', {
  f: { main: 'hwyE', heavy: 'hwyEM', narrow: 'hwyD' }, dir: { bw: .07, inset: .07, r: .36 }, warn: { shape: 'tri', bg: '#ffd200', bc: RED, fg: K },
  cls: { motorway: ['Motorway', '#0052a5', W], primary: ['Main road', '#007a3d', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K] },
  sh: [JN('ghost'), EU_E, [/^[AS]\s*\d/, 'pl-a'], [/^\d{1,2}$/, 'pl-a'], [/^\d{3}/, 'pl-w']], mand: { bg: '#0052a5', fg: W }, info: { bg: '#0052a5', fg: W }, town: { bg: '#007a3d', fg: W, bc: W },
});
pack('cz', 'Czechia', {
  dir: { bw: .07, inset: .08, r: .36 },
  cls: { motorway: ['Motorway', '#007a3d', W], primary: ['Main road', '#0052a5', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K] },
  sh: [JN('ghost'), EU_E, [/^D\s*\d/, 'cz-d'], [/^\d/, 'cz-1']], mand: { bg: '#0052a5', fg: W }, info: { bg: '#0052a5', fg: W }, street: { bg: RED, fg: W, bc: W },
});
pack('sk', 'Slovakia', {
  f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .08, r: .36 },
  cls: { motorway: ['Motorway', '#007a3d', W], primary: ['Main road', '#0052a5', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K] },
  sh: [JN('ghost'), EU_E, [/^[DR]\s*\d/, 'cz-d'], [/^\d/, 'cz-1']], mand: { bg: '#0052a5', fg: W }, info: { bg: '#0052a5', fg: W },
});
pack('hu', 'Hungary', {
  dir: { bw: .07, inset: .08, r: .38 },
  cls: { motorway: ['Motorway', '#0b4f9e', W], primary: ['Main road', '#00793d', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K] },
  sh: [JN('ghost'), EU_E, [/^M\s*\d/, 'hu-m'], [/^\d/, 'hu-f']], street: { bg: W, fg: K, bc: K },
});
pack('ro', 'Romania', {
  f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .08, r: .36 },
  cls: { motorway: ['Motorway', '#007a3d', W], primary: ['Main road', '#0052a5', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K] },
  sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'green'], [/^(DN|DJ)\s*\d/, 'red']],
});
const YU = (n1, n2, n3) => ({ motorway: [n1, '#007a3d', W], express: [n2, '#0052a5', W], primary: [n3, YEL, K], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K] });
pack('hr', 'Croatia', { f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .08, r: .34 }, cls: YU('Motorway', 'Expressway', 'Main road'), sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'green'], [/^(D|B)\s*\d/, 'blue']], town: { bg: YEL, fg: K, bc: K } });
pack('si', 'Slovenia', { f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .08, r: .34 }, cls: YU('Motorway', 'Expressway', 'Main road'), sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'green'], [/^H\s*\d/, 'blue'], [/^\d/, 'yellow']], town: { bg: YEL, fg: K, bc: K } });
pack('rs', 'Serbia', { f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .08, r: .34 }, cls: YU('Motorway', 'Expressway', 'Main road'), sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'green'], [/^\d/, 'blue']], town: { bg: YEL, fg: K, bc: K } });
pack('gr', 'Greece', {
  f: { main: 'hum', heavy: 'hum', narrow: 'hwyC' }, dir: { bw: .07, inset: .07, r: .34 }, warn: { shape: 'tri', bg: '#ffd200', bc: RED, fg: K },
  cls: { motorway: ['Motorway', '#006837', W], primary: ['National road', '#0052a5', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', YEL, K] },
  sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'green'], [/^EO\s*\d/i, 'blue']], town: { bg: '#0052a5', fg: W, bc: W },
});
pack('tr', 'Turkey', {
  f: { main: 'hwyEM', heavy: 'hwyEM', narrow: 'hwyD' }, dir: { bw: .085, inset: .06, r: .5, arrow: 'barb' },
  cls: { motorway: ['Motorway', '#00693e', W], primary: ['Main road', '#0052a5', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#f08a00', K] },
  sh: [JN('ghost'), EU_E, [/^O-?\d/, 'tr-o'], [/^D/, 'tr-d']],
});
const US_CLS = { motorway: ['Guide', '#006747', W], service: ['Services', '#003f87', W], tourist: ['Recreation', '#603311', W], temp: ['Temporary', '#ff7900', K], warning: ['Warning', '#ffcd00', K], local: ['Regulatory', W, K], toll: ['Toll', '#6b2c7c', W], exit: ['Exit only', '#ffcd00', K], school: ['School', '#b7e000', K] };
const US_SH = [[/^I-?\s*\d/, 'us-i'], [/^(US|U\.S\.)[-\s]*\d/, 'us-us'], [/^CA-?\s*\d/, 'us-ca'], [/^NY-?\s*\d/, 'us-ny'], [/^PA-?\s*\d/, 'us-pa'], [/^OH-?\s*\d/, 'us-oh'], [/^TX-?\s*\d/, 'us-tx'], [/^FL-?\s*\d/, 'us-fl'], [/^WA-?\s*\d/, 'us-wa'], [/^UT-?\s*\d/, 'us-ut'], [/^GA-?\s*\d/, 'us-ga'], [/^AZ-?\s*\d/, 'us-az'], [/^CO-?\s*\d/, 'us-co'], [/^MN-?\s*\d/, 'us-mn'], [/^(CR|CTY)-?\s*\d/, 'us-cty'], [/^(SQ)-?\s*\d/, 'us-sq'], [/^[A-Z]{2}-?\s*\d/, 'us-st']];
const US_DIR = { bw: .11, inset: 0, r: .75, px: .85, py: .72, gap: .78, arrow: 'barb', align: 'center', split: 'band', sep: .1 };
const US_F = { main: 'hwyEM', heavy: 'hwyEM', narrow: 'hwyD', num: 'hwyE' };
const US_BASE = { fam: 'mutcd', f: US_F, dir: US_DIR, warn: { shape: 'diamond', bg: '#ffcd00', bc: K, fg: K }, reg: { bg: W, bc: K, fg: K }, mand: { bg: W, fg: K }, info: { bg: '#003f87', fg: W }, cls: US_CLS, town: { bg: '#006747', fg: W, bc: W, kind: 'us' }, street: { bg: '#006747', fg: W, bc: W } };
pack('us', 'United States', { ...US_BASE, dist: 'mi', speed: 'mph', u: 'in', sh: [JN('plain'), ...US_SH], H: { motorway: 406.4, service: 254, tourist: 254, temp: 203.2, local: 152.4 } });
pack('ca', 'Canada', { ...US_BASE, cls: { ...US_CLS, blue: ['Local (blue)', '#003f87', W] }, sh: [JN('plain'), [/^TCH/, 'ca-tch'], [/^ON-?\s*\d/, 'ca-on'], [/^QC-?\s*\d|^A-\d/, 'ca-qc'], ...US_SH], H: { motorway: 400, service: 250, tourist: 250, local: 150 } });
pack('mx', 'Mexico', { ...US_BASE, stop: 'ALTO', reg: { bg: W, bc: RED, fg: K }, sh: [JN('plain'), [/^(MEX|FED)-?\s*\d/i, 'mx-f']], H: { motorway: 400, service: 250, tourist: 250, local: 150 } });
pack('au', 'Australia', {
  ...US_BASE, fam: 'au', side: 'L', dir: { ...US_DIR, r: .55, bw: .1, align: 'left' }, reg: { bg: W, bc: RED, fg: K }, cls: { motorway: ['Freeway / direction', '#006747', W], local: ['Local', W, K], service: ['Services', '#003f87', W], tourist: ['Tourist', '#603311', W], temp: ['Temporary', '#ff7900', K], warning: ['Warning', '#ffcd00', K], toll: ['Toll road', '#003f87', '#ffcd00'], exit: ['Exit only', '#ffcd00', K] },
  sh: [JN('plain'), [/^[MABCD]\d/, 'au-m'], [/^\d/, 'au-n']], H: { motorway: 360, local: 140 },
});
pack('nz', 'New Zealand', {
  ...US_BASE, fam: 'au', side: 'L', dir: { ...US_DIR, r: .5, bw: .1, align: 'left' }, reg: { bg: W, bc: RED, fg: K }, cls: { motorway: ['State highway', '#00693e', W], local: ['Local', '#003f87', W], tourist: ['Tourist', '#603311', W], temp: ['Temporary', '#ff7900', K], warning: ['Warning', '#ffcd00', K], exit: ['Exit only', '#ffcd00', K] },
  sh: [JN('plain'), [/^(SH)?\s*\d/, 'nz-s']], H: { motorway: 360, local: 140 }, town: { bg: '#00693e', fg: W, bc: W, kind: 'us' }, street: { bg: '#003f87', fg: W, bc: W },
});
pack('jp', 'Japan', {
  fam: 'jp', side: 'L', stop: '止まれ', f: { main: 'hwyE', heavy: 'hwyEM', narrow: 'hwyD' }, dir: { bw: .07, inset: .08, r: .38, arrow: 'tri' },
  warn: { shape: 'diamond', bg: '#ffd200', bc: K, fg: K }, reg: { bg: W, bc: '#d5001f', fg: '#004098' }, mand: { bg: '#004098', fg: W }, info: { bg: '#004098', fg: W }, cls: { motorway: ['Expressway', '#00693e', W], primary: ['Ordinary road', '#004098', W], local: ['Local', W, K], tourist: ['Tourist', BROWN, W], temp: ['Temporary', '#ffd200', K] },
  sh: [JN('ghost'), [/^E\s*\d/, 'jp-e'], [/^P\s*\d/, 'jp-p'], [/^R?\s*\d/, 'jp-r']], H: { primary: 200, local: 120 }, town: { bg: '#004098', fg: W, bc: W }, street: { bg: '#004098', fg: W, bc: W },
});
pack('xx', 'Custom', {
  cls: { motorway: ['Style A', '#0b4f9e', W], primary: ['Style B', '#00793d', W], local: ['Style C', W, K], tourist: ['Style D', BROWN, W], temp: ['Style E', YEL, K], purple: ['Style F', '#992572', W], black: ['Style G', K, W] }, sh: [JN('ghost'), EU_E, [/^A\s*\d/, 'ghost']],
});
const packOf = id => PACKS[id] || PACKS.de;
const clsOf = (p, c) => p.cls[c] || p.cls.motorway;
const defH = (p, c) => p.H[c] || p.H.local || 126;
/* guess a shield from "[A3]" style text; "kind:text" forces one */
function guessShield(p, txt) {
  const m = txt.match(/^([a-z][\w-]*):(.*)$/); if (m && SHIELDS[m[1]]) return [m[1], m[2].trim()];
  for (const [re, kind] of p.sh) if (re.test(txt)) { const s = SHIELDS[kind]; return [kind, txt[0] === '#' ? txt.slice(1).trim() : s.txt ? s.txt(txt) : txt]; }
  return ['ghost', txt];
}
