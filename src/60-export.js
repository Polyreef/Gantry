/* ------------------------------------------------------------------ exporters
   All of them walk the same display list, so every format shows the same sign. */
const te = new TextEncoder();
/* bytes builder */
function cat8(parts) { const L = parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(L); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; }
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
/* stored (uncompressed) zip */
function makeZip(files) {
  const loc = [], cen = []; let off = 0; const u = (n, b) => { const o = new Uint8Array(b); for (let i = 0; i < b; i++) o[i] = n >>> (8 * i) & 255; return o; };
  const d = new Date(), tm = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dt = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate(), used = {};
  for (const f of files) {
    let nm = f.name; if (used[nm]) { const k = nm.lastIndexOf('.'); nm = nm.slice(0, k) + '-' + (++used[f.name]) + nm.slice(k); } else used[nm] = 1;
    const data = typeof f.data === 'string' ? te.encode(f.data) : f.data, name = te.encode(nm), crc = crc32(data);
    const head = [u(20, 2), u(0x0800, 2), u(0, 2), u(tm, 2), u(dt, 2), u(crc, 4), u(data.length, 4), u(data.length, 4), u(name.length, 2), u(0, 2)];
    loc.push(u(0x04034b50, 4), ...head, name, data); cen.push(u(0x02014b50, 4), u(20, 2), ...head, u(0, 2), u(0, 2), u(0, 2), u(0, 4), u(off, 4), name);
    off += 30 + name.length + data.length;
  }
  const c = cat8(cen); return cat8([...loc, c, u(0x06054b50, 4), u(0, 2), u(0, 2), u(files.length, 2), u(files.length, 2), u(c.length, 4), u(off, 4), u(0, 2)]);
}
async function deflate(b) {
  if (typeof CompressionStream === 'undefined') return null;
  const s = new Blob([b]).stream().pipeThrough(new CompressionStream('deflate')); return new Uint8Array(await new Response(s).arrayBuffer());
}

/* ---------- raster */
function rasterize(nodes, box, pxW, bg, maxSide = 12000) {
  const w = box[2] - box[0], hh = box[3] - box[1]; let k = pxW / w; k = Math.min(k, maxSide / w, maxSide / hh);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hh * k));
  const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); }
  g.scale(k, k); g.translate(-box[0], -box[1]); dlCanvas(g, nodes); return c;
}
const canvasBlob = (c, type, q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('The image is too large for this browser. Choose a smaller width.')), type, q));
/* add a pHYs chunk so print programs pick up the real size */
async function pngDpi(blob, ppm) {
  const b = new Uint8Array(await blob.arrayBuffer()), u4 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
  const body = new Uint8Array([0x70, 0x48, 0x59, 0x73, ...u4(ppm), ...u4(ppm), 1]), chunk = new Uint8Array([0, 0, 0, 9, ...body, ...u4(crc32(body))]);
  return new Blob([b.slice(0, 33), chunk, b.slice(33)], { type: 'image/png' });
}

/* ---------- PDF */
const p3 = v => { const r = Math.round(v * 1000) / 1000; return String(Object.is(r, -0) ? 0 : r); };
function pdfPath(d) { let s = ''; for (const q of parsePath(d)) { if (q[0] === 'M') s += p3(q[1]) + ' ' + p3(q[2]) + ' m\n'; else if (q[0] === 'L') s += p3(q[1]) + ' ' + p3(q[2]) + ' l\n'; else if (q[0] === 'C') s += q.slice(1).map(p3).join(' ') + ' c\n'; else s += 'h\n'; } return s; }
const pdfCol = (c, op) => hexRgb(c).map(v => p3(v / 255)).join(' ') + ' ' + op + '\n';
/* pages: [{w,h (mm on paper), nodes, scale, dx, dy}] in display-list coordinates */
async function makePdf(pages, meta = {}) {
  const K_ = 72 / 25.4, objs = [], add = s => { objs.push(s); return objs.length; }, gsMap = new Map(), imgs = new Map(), xobj = [];
  const rootId = add(null), pagesId = add(null), kids = [];
  const gs = o => { const k = p3(o); if (!gsMap.has(k)) gsMap.set(k, 'G' + gsMap.size); return gsMap.get(k); };
  const imageOf = async cv => { const id = 'I' + xobj.length; const g = cv.getContext('2d'), px = g.getImageData(0, 0, cv.width, cv.height).data, n = cv.width * cv.height, rgb = new Uint8Array(n * 3), al = new Uint8Array(n); let op = true; for (let i = 0; i < n; i++) { rgb[i * 3] = px[i * 4]; rgb[i * 3 + 1] = px[i * 4 + 1]; rgb[i * 3 + 2] = px[i * 4 + 2]; al[i] = px[i * 4 + 3]; if (al[i] < 255) op = false; } xobj.push({ id, w: cv.width, h: cv.height, rgb, al: op ? null : al }); return id; };
  for (const pg of pages) {
    let s = `${p3(K_)} 0 0 ${p3(-K_)} 0 ${p3(pg.h * K_)} cm\n`; const used = new Set();
    if (pg.bg) s += pdfCol(pg.bg, 'rg') + `0 0 ${p3(pg.w)} ${p3(pg.h)} re f\n`;
    const emit = async (nodes, o) => {
      for (const n of nodes) {
        const oo = o * (n.o == null ? 1 : n.o); s += 'q\n'; if (n.m) s += n.m.map(p3).join(' ') + ' cm\n';
        if (oo < 1) { s += '/' + gs(oo) + ' gs\n'; }
        if (n.k === 'p' && n.d && (n.f || n.s)) {
          if (n.f) s += pdfCol(n.f, 'rg'); if (n.s) { s += pdfCol(n.s, 'RG') + p3(n.sw) + ' w ' + ({ round: 1, square: 2 }[n.lc] || 0) + ' J ' + ({ round: 1, bevel: 2 }[n.lj] || 0) + ' j 10 M '; s += n.da ? '[' + n.da.map(p3).join(' ') + '] 0 d\n' : '[] 0 d\n'; }
          s += pdfPath(n.d) + (n.f && n.s ? (n.er ? 'B*' : 'B') : n.f ? (n.er ? 'f*' : 'f') : 'S') + '\n';
        } else if (n.k === 't') {
          const cv = document.createElement('canvas'), q = 160 / n.fs; cv.width = Math.ceil(n.w * q) + 8; cv.height = Math.ceil(n.fs * q * 1.35); const g = cv.getContext('2d'); g.fillStyle = n.f; g.font = `700 160px ${SYS_FONT}`; g.textBaseline = 'alphabetic'; g.fillText(n.t, 4, 160, n.w * q);
          const id = await imageOf(cv); used.add(id); s += `${p3(cv.width / q)} 0 0 ${p3(-cv.height / q)} ${p3(n.x - 4 / q)} ${p3(n.y - 160 / q + cv.height / q)} cm /${id} Do\n`;
        } else if (n.k === 'i') {
          const im = dlImage(n.href); if (im.complete && im.naturalWidth) { let id = imgs.get(n.href); if (!id) { const cv = document.createElement('canvas'), r = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)); cv.width = Math.max(1, im.naturalWidth * r | 0); cv.height = Math.max(1, im.naturalHeight * r | 0); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); id = await imageOf(cv); imgs.set(n.href, id); } used.add(id); s += `${p3(n.w)} 0 0 ${p3(-n.h)} 0 ${p3(n.h)} cm /${id} Do\n`; }
        } else if (n.k === 'g') { if (n.clip) s += pdfPath(n.clip) + (n.clipEr ? 'W* n\n' : 'W n\n'); await emit(n.c, oo); }
        s += 'Q\n';
      }
    };
    s += `q ${p3(pg.scale)} 0 0 ${p3(pg.scale)} ${p3(pg.dx)} ${p3(pg.dy)} cm\n`; await emit(pg.nodes, 1); s += 'Q\n';
    pg._s = s; pg._used = used;
  }
  const bin = [];
  const stream = async (dict, bytes) => { const z = await deflate(bytes), b = z || bytes; return { head: `<< ${dict}${z ? ' /Filter /FlateDecode' : ''} /Length ${b.length} >>`, b }; };
  const gsIds = {}; for (const [o, nm] of gsMap) gsIds[nm] = add(`<< /Type /ExtGState /ca ${o} /CA ${o} >>`);
  const xid = {}; for (const x of xobj) { let sm = ''; if (x.al) { const id = add(await stream(`/Type /XObject /Subtype /Image /Width ${x.w} /Height ${x.h} /ColorSpace /DeviceGray /BitsPerComponent 8`, x.al)); sm = ` /SMask ${id} 0 R`; } xid[x.id] = add(await stream(`/Type /XObject /Subtype /Image /Width ${x.w} /Height ${x.h} /ColorSpace /DeviceRGB /BitsPerComponent 8${sm}`, x.rgb)); }
  for (const pg of pages) {
    const cid = add(await stream('', te.encode(pg._s))), res = `<< /ExtGState << ${Object.entries(gsIds).map(([k, v]) => `/${k} ${v} 0 R`).join(' ')} >> /XObject << ${[...pg._used].map(k => `/${k} ${xid[k]} 0 R`).join(' ')} >> >>`;
    const w = pg.w * K_, hh = pg.h * K_, uu = Math.max(1, Math.ceil(Math.max(w, hh) / 14400)); // PDF pages stop at 200 in: use UserUnit beyond that
    let content = `${cid} 0 R`; if (uu > 1) { const pre = add(await stream('', te.encode(`${p3(1 / uu)} 0 0 ${p3(1 / uu)} 0 0 cm\n`))); content = `[${pre} 0 R ${cid} 0 R]`; }
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${p3(w / uu)} ${p3(hh / uu)}]${uu > 1 ? ` /UserUnit ${uu}` : ''} /Resources ${res} /Contents ${content} >>`));
  }
  objs[rootId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`; objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
  const esc = t => String(t).replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&'), infoId = add(`<< /Title (${esc(meta.title || 'Sign')}) /Creator (Gantry road sign studio) >>`);
  const parts = [te.encode('%PDF-1.6\n%\xe2\xe3\xcf\xd3\n')]; let off = parts[0].length; const xr = [];
  objs.forEach((o, i) => { xr.push(off); const a = te.encode(`${i + 1} 0 obj\n`); const body = typeof o === 'string' ? [te.encode(o)] : [te.encode(o.head + '\nstream\n'), o.b, te.encode('\nendstream')]; for (const q of [a, ...body, te.encode('\nendobj\n')]) { parts.push(q); off += q.length; } });
  parts.push(te.encode(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + xr.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root ${rootId} 0 R /Info ${infoId} 0 R >>\nstartxref\n${off}\n%%EOF\n`));
  return cat8(parts);
}

/* ---------- EPS */
function makeEps(nodes, box, title) {
  const k = 72 / 25.4, w = (box[2] - box[0]) * k, hh = (box[3] - box[1]) * k; let s = `%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 ${Math.ceil(w)} ${Math.ceil(hh)}\n%%HiResBoundingBox: 0 0 ${p3(w)} ${p3(hh)}\n%%Title: ${slug(title)}\n%%Creator: Gantry\n%%LanguageLevel: 2\n%%EndComments\n/m{moveto}bind def/l{lineto}bind def/c{curveto}bind def/h{closepath}bind def/rg{setrgbcolor}bind def\n${p3(k)} ${p3(-k)} scale ${p3(-box[0])} ${p3(-box[3])} translate\n`;
  const emit = ns => { for (const n of ns) { s += 'gsave\n'; if (n.m) s += '[' + n.m.map(p3).join(' ') + '] concat\n'; if (n.k === 'p' && n.d) { s += 'newpath\n' + pdfPath(n.d); if (n.f) s += (n.s ? 'gsave ' : '') + hexRgb(n.f).map(v => p3(v / 255)).join(' ') + ' rg ' + (n.er ? 'eofill' : 'fill') + (n.s ? ' grestore' : '') + '\n'; if (n.s) s += hexRgb(n.s).map(v => p3(v / 255)).join(' ') + ` rg ${p3(n.sw)} setlinewidth ${{ round: 1, square: 2 }[n.lc] || 0} setlinecap ${{ round: 1, bevel: 2 }[n.lj] || 0} setlinejoin [${(n.da || []).map(p3).join(' ')}] 0 setdash stroke\n`; } else if (n.k === 'g') { if (n.clip) s += 'newpath\n' + pdfPath(n.clip) + (n.clipEr ? 'eoclip' : 'clip') + ' newpath\n'; emit(n.c); } s += 'grestore\n'; } };
  emit(nodes); return s + 'showpage\n%%EOF\n';
}

/* ---------- cutting geometry: visible colour regions as clean polygons */
const CL = 1000;
const toC = pl => pl.map(([x, y]) => ({ X: Math.round(x * CL), Y: Math.round(y * CL) }));
function clipOp(type, subj, clip, fillS, fillC) {
  const c = new ClipperLib.Clipper(); if (subj.length) c.AddPaths(subj, ClipperLib.PolyType.ptSubject, true); if (clip.length) c.AddPaths(clip, ClipperLib.PolyType.ptClip, true);
  const out = new ClipperLib.Paths(); c.Execute(type, out, fillS ?? ClipperLib.PolyFillType.pftNonZero, fillC ?? ClipperLib.PolyFillType.pftNonZero); return out;
}
const cUnion = (a, er) => clipOp(ClipperLib.ClipType.ctUnion, a, [], er ? ClipperLib.PolyFillType.pftEvenOdd : ClipperLib.PolyFillType.pftNonZero);
function strokePolys(n, m, tol) {
  const k = M.scale(m), co = new ClipperLib.ClipperOffset(8, tol * CL), JT = ClipperLib.JoinType, ET = ClipperLib.EndType, jt = n.lj === 'round' ? JT.jtRound : n.lj === 'bevel' ? JT.jtSquare : JT.jtMiter;
  for (const pl of flatten(n.d, tol, m)) {
    if (n.da) { let on = true, i = 0, left = n.da[0] * k, cur = [pl.pts[0]]; const segs = [], flush = () => { if (cur.length) segs.push(cur); cur = []; }; for (let a = 0; a < pl.pts.length - 1; a++) { let [x, y] = pl.pts[a]; const [X, Y] = pl.pts[a + 1]; let L = Math.hypot(X - x, Y - y); if (!L) continue; const ux = (X - x) / L, uy = (Y - y) / L; while (L > 1e-9) { const s = Math.min(L, left); x += ux * s; y += uy * s; L -= s; left -= s; if (on) cur.push([x, y]); if (left <= 1e-9) { if (on) flush(); on = !on; i++; left = n.da[i % n.da.length] * k; if (on) cur = [[x, y]]; if (left <= 0) { if (on) { segs.push([[x, y], [x + .001, y]]); cur = []; } on = !on; i++; left = n.da[i % n.da.length] * k; } if (i > 200000) return []; } } } if (on) flush(); for (const q of segs) co.AddPath(toC(q), jt, n.lc === 'round' ? ET.etOpenRound : n.lc === 'square' ? ET.etOpenSquare : ET.etOpenButt); }
    else co.AddPath(toC(pl.pts), jt, pl.closed ? ET.etClosedLine : n.lc === 'round' ? ET.etOpenRound : n.lc === 'square' ? ET.etOpenSquare : ET.etOpenButt);
  }
  const out = new ClipperLib.Paths(); co.Execute(out, n.sw * k * CL / 2); return out;
}
/* → [{color, paths}] where upper colours have been cut out of lower ones */
function colourRegions(nodes, tol = .2, knock = true) {
  const layers = [];
  dlWalk(nodes, (n, m, ctx) => {
    if (n.k !== 'p' || !n.d) return; const parts = [];
    if (n.f) parts.push([n.f, cUnion(flatten(n.d, tol, m).map(p => toC(p.pts)), n.er)]);
    if (n.s) parts.push([n.s, strokePolys(n, m, tol)]);
    for (let [col, paths] of parts) { col = hex6(col); for (let c = ctx.clip; c; c = c.up) paths = clipOp(ClipperLib.ClipType.ctIntersection, paths, flatten(c.d, tol, c.m).map(p => toC(p.pts))); if (paths.length) layers.push([col, paths]); }
  });
  const reg = new Map(); let cover = [];
  for (let i = layers.length - 1; i >= 0; i--) { const [col, paths] = layers[i]; let vis = paths; if (knock && cover.length) vis = clipOp(ClipperLib.ClipType.ctDifference, paths, cover); if (vis.length) reg.set(col, clipOp(ClipperLib.ClipType.ctUnion, reg.get(col) || [], vis)); if (knock) cover = cover.length ? clipOp(ClipperLib.ClipType.ctUnion, cover, paths) : paths; }
  return [...reg].map(([color, paths]) => ({ color, paths: ClipperLib.Clipper.CleanPolygons(paths, .05 * CL * tol) })).filter(r => r.paths.length);
}
function regionArea(paths) { return paths.reduce((a, p) => a + ClipperLib.Clipper.Area(p), 0) / CL / CL; }
const regionD = paths => paths.map(p => 'M' + p.map(q => fx(q.X / CL) + ' ' + fx(q.Y / CL)).join('L') + 'Z').join('');
const hex6 = c => c.length === 4 ? '#' + c.slice(1).replace(/./g, '$&$&').toLowerCase() : c.toLowerCase();
const ralNear = c => { c = hex6(c); const a = hexRgb(c); let best = null; for (const r of RAL) { if (r[1].startsWith('MUTCD') && r[0] !== c) continue; const b = hexRgb(r[0]), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < 46 && (!best || d < best[0])) best = [d, r]; } return best && best[1]; };
const colName = c => { const r = RAL.find(q => q[0].toLowerCase() === hex6(c)); return r ? r[1] : c.toUpperCase(); };
function makeDxf(nodes, box, opt = {}) {
  const regs = opt.regs || colourRegions(nodes, opt.tol || .2, opt.knock !== false), y1 = box[3]; let s = '';
  const g = (c, v) => { s += c + '\n' + v + '\n'; }, nm = c => slug(colName(c)).toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
  g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1015'); g(9, '$INSUNITS'); g(70, 4); g(9, '$EXTMIN'); g(10, 0); g(20, 0); g(30, 0); g(9, '$EXTMAX'); g(10, fx(box[2] - box[0])); g(20, fx(box[3] - box[1])); g(30, 0); g(0, 'ENDSEC');
  const aci = c => { const [r, gg, b] = hexRgb(c), T_ = [[1, 255, 0, 0], [2, 255, 255, 0], [3, 0, 255, 0], [4, 0, 255, 255], [5, 0, 0, 255], [6, 255, 0, 255], [7, 255, 255, 255], [8, 65, 65, 65], [30, 255, 127, 0], [34, 127, 63, 0]]; return T_.reduce((a, q) => { const d = (q[1] - r) ** 2 + (q[2] - gg) ** 2 + (q[3] - b) ** 2; return d < a[1] ? [q[0], d] : a; }, [7, 1e9])[0]; };
  g(0, 'SECTION'); g(2, 'TABLES'); g(0, 'TABLE'); g(2, 'LAYER'); g(70, regs.length + 1); for (const r of regs) { g(0, 'LAYER'); g(100, 'AcDbSymbolTableRecord'); g(100, 'AcDbLayerTableRecord'); g(2, nm(r.color)); g(70, 0); g(62, aci(r.color)); g(6, 'CONTINUOUS'); } g(0, 'ENDTAB'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES');
  for (const r of regs) for (const p of r.paths) { if (p.length < 3) continue; g(0, 'LWPOLYLINE'); g(100, 'AcDbEntity'); g(8, nm(r.color)); g(62, 256); g(100, 'AcDbPolyline'); g(90, p.length); g(70, 1); for (const q of p) { g(10, fx(q.X / CL - box[0])); g(20, fx(y1 - q.Y / CL)); } }
  g(0, 'ENDSEC'); g(0, 'EOF'); return s;
}
/* HPGL for vinyl cutters: 40 plotter units per mm */
function makePlt(nodes, box, opt = {}) {
  const regs = opt.regs || colourRegions(nodes, opt.tol || .2, opt.knock !== false); let s = 'IN;PA;\n'; const X = v => Math.round((v / CL - box[0]) * 40), Y = v => Math.round((box[3] - v / CL) * 40);
  regs.forEach((r, i) => { if (opt.only && r.color !== opt.only) return; s += `SP${i % 8 + 1};\n`; for (const p of r.paths) { if (p.length < 3) continue; s += `PU${X(p[0].X)},${Y(p[0].Y)};PD` + [...p.slice(1), p[0]].map(q => X(q.X) + ',' + Y(q.Y)).join(',') + ';\n'; } });
  return s + 'PU;SP0;\n';
}

/* ---------- SVG import: paths, basic shapes, groups, transforms, inline style */
function importSvg(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), root = doc.documentElement; if (!root || root.nodeName.toLowerCase() !== 'svg') throw new Error('This file is not an SVG drawing.');
  const out = [], css = {}; let skipped = 0;
  for (const st of root.querySelectorAll('style')) for (const m of (st.textContent || '').matchAll(/([^{}]+)\{([^}]*)\}/g)) for (const sel of m[1].split(',')) { const k = sel.trim(); css[k] = (css[k] || '') + m[2] + ';'; }
  const col = v => { if (!v) return undefined; v = v.trim(); if (v === 'none' || v === 'transparent') return null; if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v.slice(1).replace(/./g, '$&$&'); if (/^#[0-9a-f]{6}/i.test(v)) return v.slice(0, 7); const m = v.match(/rgba?\(([^)]+)\)/); if (m) { const q = m[1].split(/[,\s/]+/).map(x => x.endsWith('%') ? parseFloat(x) * 2.55 : parseFloat(x)); return rgbHex(q[0], q[1], q[2]); } if (/^url/.test(v)) return '#888888'; if (v === 'currentColor') return '#111111'; const c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#010203'; c.fillStyle = v; return c.fillStyle === '#010203' ? undefined : c.fillStyle; };
  const tf = s => { let m = M.I; for (const q of (s || '').matchAll(/(\w+)\s*\(([^)]*)\)/g)) { const a = q[2].split(/[\s,]+/).filter(Boolean).map(Number), t = q[1]; m = M.mul(m, t === 'matrix' ? a : t === 'translate' ? M.t(a[0], a[1] || 0) : t === 'scale' ? M.s(a[0], a[1] ?? a[0]) : t === 'rotate' ? (a.length > 2 ? M.ra(a[0], a[1], a[2]) : M.r(a[0])) : t === 'skewX' ? [1, 0, Math.tan(a[0] * Math.PI / 180), 1, 0, 0] : t === 'skewY' ? [1, Math.tan(a[0] * Math.PI / 180), 0, 1, 0, 0] : M.I); } return m; };
  const walk = (e, m, inh) => {
    const t = e.nodeName.toLowerCase().replace(/^.*:/, ''); if (['defs', 'style', 'title', 'desc', 'metadata', 'clippath', 'mask', 'symbol', 'marker', 'pattern', 'script', 'lineargradient', 'radialgradient', 'filter'].includes(t)) return;
    const st = {}; const eat = s => { for (const q of (s || '').split(';')) { const i = q.indexOf(':'); if (i > 0) st[q.slice(0, i).trim()] = q.slice(i + 1).trim(); } };
    for (const a of ['fill', 'stroke', 'stroke-width', 'fill-rule', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'display']) { const v = e.getAttribute(a); if (v != null) st[a] = v; }
    eat(css[t]); for (const c of (e.getAttribute('class') || '').split(/\s+/)) if (c) eat(css['.' + c]); if (e.id) eat(css['#' + e.id]); eat(e.getAttribute('style'));
    if (st.display === 'none') return; const s = { ...inh, ...st }, mm = M.mul(m, tf(e.getAttribute('transform'))), n = a => parseFloat(e.getAttribute(a)) || 0; let d = null;
    if (t === 'path') d = e.getAttribute('d'); else if (t === 'rect') { const rx = n('rx') || n('ry'); d = rectD(n('x'), n('y'), n('width'), n('height'), rx); } else if (t === 'circle') d = circD(n('cx'), n('cy'), n('r')); else if (t === 'ellipse') d = circD(n('cx'), n('cy'), n('rx'), n('ry'));
    else if (t === 'line') d = `M${n('x1')} ${n('y1')}L${n('x2')} ${n('y2')}`; else if (t === 'polygon' || t === 'polyline') d = 'M' + (e.getAttribute('points') || '').trim().replace(/[\s,]+/g, ' ') + (t === 'polygon' ? 'Z' : ''); else if (t === 'text' || t === 'image' || t === 'use') skipped++;
    if (d && parsePath(d).length) { const f = col(s.fill), sk = col(s.stroke); out.push({ k: 'p', d: xfPath(d, mm), f: f === undefined ? (t === 'line' ? null : '#000000') : f, s: sk || null, sw: (parseFloat(s['stroke-width']) || 1) * M.scale(mm), lc: s['stroke-linecap'], lj: s['stroke-linejoin'], er: s['fill-rule'] === 'evenodd' ? 1 : undefined, o: s.opacity ? +s.opacity : undefined }); }
    for (const c of e.children) walk(c, mm, s);
  };
  walk(root, M.I, {}); if (!out.length) throw new Error('No drawable shapes were found in this SVG.');
  return { nodes: out, skipped };
}
