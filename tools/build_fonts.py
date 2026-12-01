#!/usr/bin/env python3
"""Convert open-licence fonts into the compact outline format Gantry embeds.

Only needed if you want to change which lettering ships with the app; the
generated src/10-fonts.js is already included.

Needs: fontTools + brotli, and a folder with the source fonts (all SIL OFL 1.1):
  Overpass-VF.ttf, BarlowSemiCondensed-SemiBold.ttf, BarlowCondensed-SemiBold.ttf,
  DINish-VF.ttf, Hanken-VF.ttf, FiraSans-Medium.ttf

usage: build_fonts.py <font folder> <output js>
"""
import sys, os, json, base64, io, unicodedata
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools import subset

SRC, OUT = sys.argv[1], sys.argv[2]

# id, label, file, axes, source family, default tracking (1/1000 em)
FACES = [
    ("hwyEM", "Highway style E-Modified", "Overpass-VF.ttf", {"wght": 775}, "Overpass", 0),
    ("hwyE", "Highway style E", "Overpass-VF.ttf", {"wght": 620}, "Overpass", 0),
    ("hwyD", "Highway style D/C", "BarlowSemiCondensed-SemiBold.ttf", None, "Barlow Semi Condensed", 22),
    ("hwyC", "Highway style C/B", "BarlowCondensed-SemiBold.ttf", None, "Barlow Condensed", 24),
    ("dinM", "DIN style Mittelschrift", "DINish-VF.ttf", {"wght": 533, "wdth": 100, "slnt": 0}, "DINish", 6),
    ("dinE", "DIN style Engschrift", "DINish-VF.ttf", {"wght": 562, "wdth": 75, "slnt": 0}, "DINish", 10),
    ("dinB", "DIN style Bold", "DINish-VF.ttf", {"wght": 780, "wdth": 100, "slnt": 0}, "DINish", 6),
    ("trnM", "Transport style Medium", "Hanken-VF.ttf", {"wght": 640}, "Hanken Grotesk", 22),
    ("trnH", "Transport style Heavy", "Hanken-VF.ttf", {"wght": 770}, "Hanken Grotesk", 18),
    ("hum", "Humanist", "FiraSans-Medium.ttf", None, "Fira Sans", 8),
]

def rng(a, b): return list(range(a, b + 1))
CHARS = (rng(0x20, 0x7E) + rng(0xA0, 0x17F) + [0x192, 0x218, 0x219, 0x21A, 0x21B, 0x1E80, 0x1E81, 0x1E82, 0x1E83,
         0x1E84, 0x1E85, 0x1E9E, 0x1EF2, 0x1EF3, 0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2018, 0x2019, 0x201A,
         0x201C, 0x201D, 0x201E, 0x2020, 0x2022, 0x2026, 0x2030, 0x2032, 0x2033, 0x2039, 0x203A, 0x2044, 0x20AC,
         0x20B4, 0x20BA, 0x20BD, 0x2116, 0x2122, 0x2126, 0x2153, 0x2154, 0x215B, 0x215C, 0x215D, 0x215E,
         0x2190, 0x2191, 0x2192, 0x2193, 0x2196, 0x2197, 0x2198, 0x2199, 0x2202, 0x2212, 0x221E, 0x2248, 0x2260,
         0x2264, 0x2265, 0x25CF]
         + rng(0x384, 0x3CE) + rng(0x400, 0x45F) + [0x490, 0x491])
CHARS = [c for c in CHARS if c != 0xAD]

KERN_BASE = [ord(c) for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,-'’/:"]

class RelPen(BasePen):
    """Collects contours as rounded absolute segments (y flipped to point down)."""
    def __init__(self, gs, sx):
        super().__init__(gs); self.s = sx; self.ops = []
    def p(self, pt): return (round(pt[0] * self.s), round(-pt[1] * self.s))
    def _moveTo(self, p): self.ops.append(("M", [self.p(p)]))
    def _lineTo(self, p): self.ops.append(("L", [self.p(p)]))
    def _qCurveToOne(self, c, p): self.ops.append(("Q", [self.p(c), self.p(p)]))
    def _curveToOne(self, a, b, c): self.ops.append(("C", [self.p(a), self.p(b), self.p(c)]))
    def _closePath(self): self.ops.append(("Z", []))
    def _endPath(self): self.ops.append(("Z", []))

def num(n, out):
    s = str(n)
    if out and out[-1:] not in "MmLlHhVvQqCcZz" and not s.startswith("-"):
        return " " + s
    return s

def encode(ops):
    out = ""; cx = cy = sx = sy = 0; last = None
    def emit(cmd, vals):
        nonlocal out, last
        if cmd != last or cmd in "mz":
            out += cmd; last = cmd
        for v in vals: out += num(v, out)
    for op, pts in ops:
        if op == "M":
            (x, y), = pts; emit("M", [x, y]); last = "M"; cx, cy = x, y; sx, sy = x, y
        elif op == "L":
            (x, y), = pts; dx, dy = x - cx, y - cy
            if dx == 0 and dy == 0: continue
            if dy == 0: emit("h", [dx])
            elif dx == 0: emit("v", [dy])
            else: emit("l", [dx, dy])
            cx, cy = x, y
        elif op == "Q":
            (a, b), (x, y) = pts; emit("q", [a - cx, b - cy, x - cx, y - cy]); cx, cy = x, y
        elif op == "C":
            (a, b), (c, d), (x, y) = pts; emit("c", [a - cx, b - cy, c - cx, d - cy, x - cx, y - cy]); cx, cy = x, y
        elif op == "Z":
            out += "z"; last = "z"; cx, cy = sx, sy
    return out

def kern_table(t, cmap):
    """Resolve GPOS pair kerning for the base alphabet only."""
    if "GPOS" not in t: return {}
    gpos = t["GPOS"].table
    idx = set()
    for fr in gpos.FeatureList.FeatureRecord:
        if fr.FeatureTag == "kern": idx.update(fr.Feature.LookupListIndex)
    names = {cmap[c]: c for c in KERN_BASE if c in cmap}
    res = {}
    for li in sorted(idx):
        lk = gpos.LookupList.Lookup[li]; seen = set()
        for st in lk.SubTable:
            if st.LookupType == 9: st = st.ExtSubTable
            if st.LookupType != 2: continue
            cov = set(st.Coverage.glyphs)
            if st.Format == 1:
                order = st.Coverage.glyphs
                for i, g in enumerate(order):
                    if g not in names: continue
                    for pv in st.PairSet[i].PairValueRecord:
                        if pv.SecondGlyph in names:
                            key = (g, pv.SecondGlyph)
                            if key in seen: continue
                            seen.add(key); v = pv.Value1.XAdvance if pv.Value1 and hasattr(pv.Value1, "XAdvance") else 0
                            res[key] = res.get(key, 0) + v
            else:
                c1, c2 = st.ClassDef1.classDefs, st.ClassDef2.classDefs
                for g in names:
                    if g not in cov: continue
                    rec = st.Class1Record[c1.get(g, 0)]
                    for h in names:
                        key = (g, h)
                        if key in seen: continue
                        v1 = rec.Class2Record[c2.get(h, 0)].Value1
                        v = v1.XAdvance if v1 and hasattr(v1, "XAdvance") else 0
                        seen.add(key)
                        if v: res[key] = res.get(key, 0) + v
    return {(chr(names[a]), chr(names[b])): v for (a, b), v in res.items()}

faces = {}
for fid, label, fn, axes, src, track in FACES:
    t = TTFont(os.path.join(SRC, fn))
    if axes: t = instantiateVariableFont(t, axes)
    cmap = t.getBestCmap(); gs = t.getGlyphSet(); upm = t["head"].unitsPerEm; s = 1000 / upm
    glyf = t["glyf"] if "glyf" in t else None
    def bounds(ch):
        bp = BoundsPen(gs); gs[cmap[ord(ch)]].draw(bp); return bp.bounds
    G = {}; parts = {}; partid = {}
    name2char = {}
    for c in CHARS:
        if c in cmap: name2char.setdefault(cmap[c], chr(c))
    def simple(name):
        pen = RelPen(gs, s); gs[name].draw(pen); return encode(pen.ops)
    def ref(name):
        if name in name2char: return name2char[name]
        if name not in partid:
            partid[name] = ""[0:0] + chr(0xE000 + len(partid)); parts[partid[name]] = simple(name)
        return partid[name]
    for c in CHARS:
        if c not in cmap: continue
        n = cmap[c]; adv = round(t["hmtx"][n][0] * s)
        g = glyf[n] if glyf else None
        if g is not None and g.isComposite() and all(
                getattr(k, "transform", [[1, 0], [0, 1]]) == [[1, 0], [0, 1]] and hasattr(k, "x") for k in g.components):
            def ok(nm, depth=0):
                q = glyf[nm]
                return not q.isComposite() or nm in name2char
            if all(ok(k.glyphName) for k in g.components):
                G[chr(c)] = [adv, [[ref(k.glyphName), round(k.x * s), round(-k.y * s)] for k in g.components]]; continue
        G[chr(c)] = [adv, simple(n)]
    k = {}
    for (a, b), v in kern_table(t, cmap).items():
        v = round(v * s)
        if abs(v) >= 8: k.setdefault(a, {})[b] = v
    H, x, I = bounds("H"), bounds("x"), bounds("I")
    ink_top = max(bounds(c)[3] for c in "ÁÅŐ" if ord(c) in cmap); ink_bot = min(bounds(c)[1] for c in "gpyj")
    faces[fid] = dict(name=label, src=src, cap=round(H[3] * s), xh=round(x[3] * s), asc=round(ink_top * s), desc=round(-ink_bot * s),
                      stem=round((I[2] - I[0]) * s), track=track, g=G, p=parts, k=k)
    print("%-6s %-22s glyphs %4d parts %3d kern %4d cap %d xh %d stem/cap %.3f" % (fid, label, len(G), len(parts), sum(len(v) for v in k.values()), faces[fid]["cap"], faces[fid]["xh"], faces[fid]["stem"] / faces[fid]["cap"]))

# UI webfont: DINish subset as WOFF2
def ui(wght):
    t = instantiateVariableFont(TTFont(os.path.join(SRC, "DINish-VF.ttf")), {"wght": wght, "wdth": 100, "slnt": 0})
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["kern", "liga", "tnum", "ccmp", "mark"]; o.hinting = False; o.name_IDs = []; o.notdef_outline = True
    sb = subset.Subsetter(o); sb.populate(unicodes=rng(0x20, 0x7E) + rng(0xA0, 0x17F) + [0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2032, 0x2033, 0x20AC, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x00D7, 0x2248, 0x2264, 0x2265, 0x221E])
    sb.subset(t); t.flavor = "woff2"; b = io.BytesIO(); t.save(b); return base64.b64encode(b.getvalue()).decode()
uif = {"400": ui(430), "600": ui(640)}
with open(OUT, "w", encoding="utf-8") as f:
    f.write("/* Generated by tools/build_fonts.py. Outlines from SIL Open Font License 1.1 families:\n   Overpass, Barlow Semi Condensed, Barlow Condensed, DINish, Hanken Grotesk, Fira Sans. */\n")
    f.write("const FONT_DATA=" + json.dumps(faces, ensure_ascii=False, separators=(",", ":")) + ";\n")
    f.write("const UI_FONT=" + json.dumps(uif) + ";\n")
print("wrote", OUT, os.path.getsize(OUT) // 1024, "KB; ui fonts", [len(v) // 1024 for v in uif.values()], "KB b64")
