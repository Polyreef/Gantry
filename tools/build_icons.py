#!/usr/bin/env python3
"""Convert selected CC0 icons (Maki by Mapbox, Temaki by the Rapid team) to compact
outlines for Gantry's service / tourist symbol library.

usage: build_icons.py <maki icons dir> <temaki icons dir> <output js>
"""
import sys, os, re, json
from lxml import etree
from fontTools.svgLib.path import parse_path
from fontTools.pens.basePen import BasePen
from fontTools.pens.transformPen import TransformPen

MAKI, TEMAKI, OUT = sys.argv[1:4]
LIST = """
# service
m:fuel|service|Fuel station|petrol,gas,benzin,tankstelle
m:charging-station|service|Charging (bolt)|ev,electric
t:electronic|service|EV plug|ev,charging,electric
t:propane_tank|service|LPG|gas,autogas
m:car-repair|service|Car repair|garage,workshop,werkstatt
m:hardware|service|Wrench|workshop,repair
t:tools|service|Tools|workshop
m:telephone|service|Telephone|phone
m:emergency-phone|service|Emergency phone|sos
m:mobile-phone|service|Mobile phone|cell
m:information|service|Information|info,tourist
t:info_board|service|Information board|info
m:toilet|service|Toilets|wc,restroom
t:shower|service|Shower|
m:drinking-water|service|Drinking water|tap
t:water_tap|service|Water tap|
m:laundry|service|Laundry|
m:waste-basket|service|Litter bin|trash
m:recycling|service|Recycling|
m:hospital|service|Hospital cross|medical,cross
m:defibrillator|service|Defibrillator|aed
m:pharmacy|service|Pharmacy|mortar,apotheke
m:doctor|service|Doctor|
m:dentist|service|Dentist|
t:pharmacy|service|Pill|medicine
m:veterinary|service|Paw|pet,dog
t:veterinary_care|service|Vet|
m:police|service|Police|
m:fire-station|service|Fire|flame
t:fire_hydrant|service|Fire hydrant|
m:post|service|Post|mail,letter
m:bank|service|Bank note|money
t:atm|service|Cash machine|atm
m:toll|service|Toll booth|maut
t:toll_gantry|service|Toll gantry|
t:tire|service|Tyre|
t:vacuum_station|service|Vacuum cleaner|
t:car_wash|service|Car wash|
m:car-rental|service|Car rental|
t:car_pool|service|Car pool|carpool,hov
m:wheelchair|service|Wheelchair (active)|accessible,disabled
t:wheelchair|service|Wheelchair|accessible,disabled
t:hearing_aid|service|Hearing loop|
t:blind|service|Blind person|
m:elevator|service|Lift|elevator
m:entrance|service|Escalator|
m:suitcase|service|Luggage|baggage
t:suitcase_key|service|Luggage lockers|
t:lock|service|Lock|
t:ticket|service|Ticket|
t:clock|service|Clock|time
t:security_camera|service|Camera surveillance|cctv
m:attraction|service|Photo camera|photo
t:radio|service|Radio|
t:passport_checkpoint|service|Passport control|border
t:social_facility|service|Social facility|
t:bench|service|Bench|
t:hand|service|Hand|stop
t:shield|service|Shield|
t:dog_shelter|service|Dog shelter|
m:animal-shelter|service|Cat|
# food
m:restaurant|food|Restaurant|knife,fork
m:fast-food|food|Fast food|burger
t:food|food|Burger and drink|
m:cafe|food|Cafe|coffee,cup
m:bar|food|Bar|cocktail
m:beer|food|Beer|pub
m:bakery|food|Bakery|
m:ice-cream|food|Ice cream|
m:teahouse|food|Teahouse|
m:restaurant-pizza|food|Pizza|
m:restaurant-noodle|food|Noodles|
m:restaurant-seafood|food|Seafood|crab
m:bbq|food|Barbecue|
m:lodging|food|Hotel|bed,motel,sleep
t:bunk_beds|food|Hostel|youth hostel
t:cabin|food|Cabin|
m:campsite|food|Campsite|tent,camping
t:tents|food|Tents|camping
t:camper_trailer|food|Caravan|camping,trailer
t:campfire|food|Campfire|
m:picnic-site|food|Picnic site|table
t:picnic_shelter|food|Picnic shelter|
m:highway-rest-area|food|Rest area|tree,table
t:tree_and_bench|food|Rest place|
m:shelter|food|Shelter|hut
m:alcohol-shop|food|Wine|
t:grapes|food|Vineyard|wine route
m:grocery|food|Supermarket|trolley,cart,shopping
m:shop|food|Shopping basket|
t:shopping_mall|food|Shopping|mall
m:clothing-store|food|Clothing|outlet
m:gift|food|Gift shop|
# transport
m:airport|transport|Airport|plane,aeroport
m:airfield|transport|Airfield|
m:heliport|transport|Heliport|helicopter
t:jetplane_front|transport|Aircraft front|
t:hangar|transport|Hangar|
m:harbor|transport|Harbour|port,anchor
m:ferry|transport|Ferry|ship,boat
t:ferry|transport|Ferry (front)|
t:boat_tour|transport|Boat tour|
t:boat_ramp|transport|Boat ramp|slipway
m:bus|transport|Bus|
t:bus|transport|Bus (front)|
t:school_bus|transport|School bus|
t:trolleybus|transport|Trolleybus|
t:transit_shelter|transport|Bus stop|
m:rail|transport|Train|station,railway
m:rail-light|transport|Light rail|tram
m:rail-metro|transport|Metro|subway,underground
t:tram|transport|Tram|
t:tram_side|transport|Tram (side)|
t:train_steam|transport|Steam train|heritage railway
t:train_bullet|transport|High-speed train|
t:train_diesel|transport|Diesel train|
t:subway|transport|Subway|
t:monorail|transport|Monorail|
t:freight_car|transport|Freight wagon|
t:railway_track|transport|Railway track|
m:aerialway|transport|Cable car|
t:gondola_lift|transport|Gondola lift|
t:chairlift|transport|Chairlift|
m:taxi|transport|Taxi|
t:taxi_stand|transport|Taxi rank|
m:car|transport|Car (front)|
t:truck|transport|Lorry|truck,hgv
t:bulldozer|transport|Bulldozer|
m:scooter|transport|Scooter|moped
t:motorcycle|transport|Motorcycle|
m:bicycle|transport|Bicycle|cycle
m:bicycle-share|transport|Bike share|
t:bicycle_parked|transport|Cycle parking|
t:bicycle_rental|transport|Cycle hire|
t:bicycle_repair|transport|Cycle repair|
m:parking|transport|Parking letter|
m:parking-garage|transport|Covered parking|
t:pedestrian|transport|Pedestrian|walking
t:pedestrian_and_cyclist|transport|Pedestrian and cyclist|
t:pedestrian_crosswalk|transport|Crosswalk|
t:cyclist_crosswalk|transport|Cyclist crossing|
m:tunnel|transport|Tunnel|
m:bridge|transport|Bridge|
t:windsock|transport|Windsock|
m:snowmobile|transport|Snowmobile|
m:lighthouse|transport|Lighthouse|
# culture
m:museum|culture|Museum|
m:art-gallery|culture|Art gallery|
m:theatre|culture|Theatre|
m:cinema|culture|Cinema|
m:library|culture|Library|
m:music|culture|Music|concert
m:castle|culture|Castle tower|
t:ruins|culture|Ruins|
t:natural_arch|culture|Natural arch|
m:monument|culture|Monument|
t:obelisk|culture|Obelisk|
m:landmark|culture|Landmark|
m:historic|culture|Historic site|
m:place-of-worship|culture|Place of worship|
m:religious-christian|culture|Church cross|
m:religious-muslim|culture|Mosque|
m:religious-jewish|culture|Synagogue|
m:religious-buddhist|culture|Buddhist temple|
m:religious-shinto|culture|Shinto shrine|
t:hinduism|culture|Hindu temple|
m:cemetery|culture|Cemetery|
m:windmill|culture|Windmill|
m:watermill|culture|Watermill|
m:observation-tower|culture|Observation tower|
m:farm|culture|Farm|
t:barn|culture|Barn|farm shop
m:garden|culture|Garden|tulip
t:fountain|culture|Fountain|
t:statue|culture|Statue|
t:pick_hammer|culture|Mine|mining
t:oil_well|culture|Oil well|
m:globe|culture|Globe|
t:compass|culture|Compass|
# sport
m:stadium|sport|Stadium|
m:soccer|sport|Football|soccer
m:american-football|sport|American football|
m:basketball|sport|Basketball|
m:baseball|sport|Baseball|
m:tennis|sport|Tennis|
m:golf|sport|Golf|
t:golf_green|sport|Golf green|
m:swimming|sport|Swimming|
t:diving|sport|Diving|
t:scuba_diving|sport|Scuba diving|
t:skiing|sport|Skiing|
t:cross_country_skiing|sport|Cross-country skiing|
t:ski_jumping|sport|Ski jump|
t:snowboarding|sport|Snowboarding|
t:sledding|sport|Sledding|
t:ice_skating|sport|Ice skating|
m:skateboard|sport|Skateboard|
t:skateboarding|sport|Skateboarding|
t:inline_skating|sport|Inline skating|
m:horse-riding|sport|Horse riding|
m:racetrack|sport|Race flag|motorsport
t:climbing|sport|Climbing|
t:archery|sport|Archery|
m:fitness-centre|sport|Fitness|gym
m:bowling-alley|sport|Bowling|
t:hang_gliding|sport|Hang gliding|
t:sailing|sport|Sailing|
t:sailboat|sport|Sailboat|marina
t:canoe|sport|Canoe|
t:kayaking|sport|Kayak|
t:surfing|sport|Surfing|
t:wind_surfing|sport|Windsurfing|
t:waterskiing|sport|Water-skiing|
t:fishing_pier|sport|Fishing|angling
t:whale_watching|sport|Whale watching|
m:playground|sport|Playground|swing
t:play_structure|sport|Play area|
m:amusement-park|sport|Amusement park|ferris wheel
t:roller_coaster|sport|Roller coaster|
m:aquarium|sport|Aquarium|fish
m:zoo|sport|Zoo|lion
t:zoo|sport|Zoo (giraffe)|
m:casino|sport|Casino|
t:spa|sport|Spa|massage
m:hot-spring|sport|Hot spring|thermal
t:zip_wire|sport|Zip wire|
t:swing|sport|Swing|
m:dog-park|sport|Dog|
t:binoculars|sport|Binoculars|
# nature
m:mountain|nature|Mountain|
t:mountain_range|nature|Mountain range|
m:volcano|nature|Volcano|
m:waterfall|nature|Waterfall|
m:beach|nature|Beach|parasol
m:natural|nature|Nature|
m:park|nature|Tree|park
m:park-alt1|nature|Conifer|forest
t:tree_palm|nature|Palm|
t:tree_row|nature|Tree row|avenue
t:cape_landform|nature|Coast|
m:wetland|nature|Wetland|
t:viewpoint|nature|Viewpoint (map)|
m:viewpoint|nature|Viewpoint|panorama
t:snow|nature|Snowflake|winter
t:windmill|nature|Old windmill|
t:wind_turbine|nature|Wind turbine|
m:water|nature|Water drop|
t:cliff_falling_rocks|nature|Falling rocks (cliff)|
m:slaughterhouse|nature|Cow|cattle
t:horse_shelter|nature|Stable|
t:plant|nature|Grain|
# city
m:city|city|City|
m:town|city|Town|
m:village|city|Village|
m:home|city|Home|
m:town-hall|city|Town hall|
t:courthouse|city|Court|gavel
m:commercial|city|Shops|
m:industry|city|Industry|factory
m:warehouse|city|Warehouse|logistics
t:crane|city|Crane|
m:school|city|School|
t:school|city|School (notebook)|
m:college|city|University|college
m:embassy|city|Flag|
m:prison|city|Prison|
t:military|city|Military|
t:power_tower|city|Power line|pylon
t:power|city|High voltage|bolt
t:water_tower|city|Water tower|
m:communications-tower|city|Radio mast|
t:radiation|city|Radiation|
m:dam|city|Dam|
m:garden-centre|city|Garden centre|
t:military_checkpoint|city|Checkpoint|
# works
m:construction|works|Traffic cone|roadworks
m:roadblock|works|Road blocked|
m:barrier|works|Barrier|
m:danger|works|Skull|poison
m:lift-gate|works|Lift gate|
t:lift_gate|works|Barrier arm|
t:cattle_grid|works|Cattle grid|
t:speed_bump|works|Speed bump|
t:speed_hump|works|Speed hump|
t:speed_table|works|Speed table|
t:rumble_strip|works|Rumble strip|
t:guard_rail|works|Guard rail|
t:traffic_signals|works|Traffic signals (plain)|
t:chicane_arrow|works|Chicane|
t:quay|works|Quay|
t:gas|works|Flame|gas
t:crossing_rail_road|works|Rail crossing plan|
t:milestone|works|Milestone|
m:road-accident|works|Accident|crash
t:junk_car|works|Wreck|
# misc
m:star|misc|Star|
m:heart|misc|Heart|
m:marker|misc|Map pin|
m:triangle|misc|Triangle|
m:diamond|misc|Diamond|
m:rocket|misc|Rocket|
m:caution|misc|Caution triangle|
t:asterisk|misc|Asterisk|
"""

class Rel(BasePen):
    def __init__(self, s): super().__init__(None); self.s = s; self.ops = []
    def p(self, pt): return (round(pt[0] * self.s), round(pt[1] * self.s))
    def _moveTo(self, p): self.ops.append(("M", [self.p(p)]))
    def _lineTo(self, p): self.ops.append(("L", [self.p(p)]))
    def _qCurveToOne(self, c, p): self.ops.append(("Q", [self.p(c), self.p(p)]))
    def _curveToOne(self, a, b, c): self.ops.append(("C", [self.p(a), self.p(b), self.p(c)]))
    def _closePath(self): self.ops.append(("Z", []))
    def _endPath(self): self.ops.append(("Z", []))

def num(n, out):
    s = str(n)
    return " " + s if out and out[-1] not in "MlhvqczZ" and not s.startswith("-") else s

def encode(ops):
    out = ""; cx = cy = sx = sy = 0; last = None
    def emit(c, vals):
        nonlocal out, last
        if c != last or c in "Mz": out += c; last = c
        for v in vals: out += num(v, out)
    for op, pts in ops:
        if op == "M": (x, y), = pts; emit("M", [x, y]); cx, cy = sx, sy = x, y
        elif op == "L":
            (x, y), = pts; dx, dy = x - cx, y - cy
            if not dx and not dy: continue
            emit("h", [dx]) if dy == 0 else emit("v", [dy]) if dx == 0 else emit("l", [dx, dy]); cx, cy = x, y
        elif op == "Q": (a, b), (x, y) = pts; emit("q", [a - cx, b - cy, x - cx, y - cy]); cx, cy = x, y
        elif op == "C": (a, b), (c, d), (x, y) = pts; emit("c", [a - cx, b - cy, c - cx, d - cy, x - cx, y - cy]); cx, cy = x, y
        else: out += "z"; last = "z"; cx, cy = sx, sy
    return out

def f(e, k, d=0.0): return float(re.sub("px$", "", e.get(k) or str(d)))
def to_d(e):
    t = etree.QName(e).localname
    if t == "path": return e.get("d")
    if t in ("circle", "ellipse"):
        cx, cy = f(e, "cx"), f(e, "cy"); rx, ry = (f(e, "r"),) * 2 if t == "circle" else (f(e, "rx"), f(e, "ry"))
        return f"M{cx-rx} {cy}A{rx} {ry} 0 1 1 {cx+rx} {cy}A{rx} {ry} 0 1 1 {cx-rx} {cy}Z"
    if t == "rect":
        x, y, w, h = f(e, "x"), f(e, "y"), f(e, "width"), f(e, "height"); r = f(e, "rx", f(e, "ry"))
        if r: return f"M{x+r} {y}H{x+w-r}A{r} {r} 0 0 1 {x+w} {y+r}V{y+h-r}A{r} {r} 0 0 1 {x+w-r} {y+h}H{x+r}A{r} {r} 0 0 1 {x} {y+h-r}V{y+r}A{r} {r} 0 0 1 {x+r} {y}Z"
        return f"M{x} {y}H{x+w}V{y+h}H{x}Z"
    if t in ("polygon", "polyline"): return "M" + e.get("points").strip() + "Z"
    return None

out = []; seen = set(); skipped = []
for line in LIST.strip().splitlines():
    if line.startswith("#") or not line.strip(): continue
    key, cat, label, tags = line.split("|")
    src, name = key.split(":")
    root = etree.parse(os.path.join(MAKI if src == "m" else TEMAKI, name + ".svg")).getroot()
    vb = [float(v) for v in re.split(r"[ ,]+", root.get("viewBox").strip())]
    pen = Rel(1000 / max(vb[2], vb[3])); eo = False; bad = False
    for e in root.iter():
        if not isinstance(e.tag, str): continue
        t = etree.QName(e).localname
        if t in ("svg", "g", "title", "desc", "defs", "metadata", "style"):
            if e.get("transform"): bad = True
            continue
        d = to_d(e)
        if not d: continue
        if e.get("transform") or (e.get("fill") in ("none",)) : bad = True
        if "evenodd" in (e.get("fill-rule") or "") + (e.get("style") or ""): eo = True
        parse_path(d, pen)
    if bad: skipped.append(key); continue
    sid = name.replace("_", "-") if src == "m" else name.replace("_", "-")
    if sid in seen: sid += "-2"
    seen.add(sid)
    out.append([sid, cat, label, tags, encode(pen.ops)] + ([1] if eo else []))
with open(OUT, "w") as fo:
    fo.write("/* Generated by tools/build_icons.py. Icons from Maki (Mapbox) and Temaki (Rapid), both CC0 1.0 public domain. Grid 1000x1000. */\n")
    fo.write("const CC0_ICONS=" + json.dumps(out, separators=(",", ":"), ensure_ascii=False).replace("],[", "],\n[") + ";\n")
print(len(out), "icons,", os.path.getsize(OUT) // 1024, "KB; skipped", skipped)
