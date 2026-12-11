#!/usr/bin/env python3
"""One-time script that made data/simpoints.js: where each summit, lean-to and named place sits along the crew's
19 routes, for the Hiking Simulator (owner, Dec 11 2026: "Add leantos and other known points").

Steps:
  1. Put the private routes file (peak-baggers-routes.json from the owner's Drive) at img/private/routes.json.
     It never goes in the repo; only the share of the way along each route (0 to 1) comes out of it.
  2. python3 tools/build-simpoints.py   (fetches USGS GNIS names from carto.nationalmap.gov and ground heights from
     the USGS 3DEP elevation service, elevation.nationalmap.gov)

Side-view profile (owner, Dec 11 2026: "Build the real profiles"): the ground height every 1/400 of the way along each
track (about 50 to 140 m apart), read from USGS 3DEP (mostly 1 m lidar), each a median of the 5 nearest samples taken
every 10 m (so a boulder or a GPS wobble off the trail doesn't make a spike), in whole feet. Only these heights and
the shares of the way come out of the private tracks.

What counts as "on the route" (Claude's thresholds, owner can change):
  - summits of the group's own peaks: the closest pass within 300 m (data/peaks.js points are USGS high points)
  - DEC lean-tos (data/trails.js LEANTOS): within 80 m
  - USGS GNIS falls: 150 m; gaps (passes): 200 m; named rocks (pillars, like Slant Rock): 150 m; other summits
    (not one of the 46, not a whole range): 100 m; lakes and ponds: 350 m (a pond's point is its middle, so the
    trail can be well away from it)
A place passed twice (out and back) is listed twice. A summit of the group counts the first time the track comes
within 50 m of its closest approach.
Known gaps: GNIS has no point for Lake Colden or Marcy Dam itself (the Marcy Dam lean-tos stand in for it).
"""
import json, math, re, urllib.parse, urllib.request, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def js_array(path, name):
    text = open(os.path.join(ROOT, path)).read()
    m = re.search(r"var " + name + r" = (\[.*?\]);\n", text, re.S)
    return json.loads(m.group(1))

def metres(a, b):
    dy = (a[0] - b[0]) * 111320
    dx = (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0]))
    return math.hypot(dx, dy)

def gnis(layer):
    q = urllib.parse.urlencode({"where": "1=1", "geometry": "-74.35,43.95,-73.6,44.45", "geometryType": "esriGeometryEnvelope",
        "inSR": 4326, "outSR": 4326, "outFields": "gaz_name,gaz_featureclass", "f": "json", "resultRecordCount": 5000})
    url = "https://carto.nationalmap.gov/arcgis/rest/services/geonames/MapServer/%d/query?%s" % (layer, q)
    for attempt in range(5):  # the service sometimes answers 502; try again
        try:
            d = json.load(urllib.request.urlopen(url, timeout=60)); break
        except Exception:
            if attempt == 4: raise
            import time; time.sleep(5 * (attempt + 1))
    out = []
    for f in d["features"]:
        g = f["geometry"]
        pts = g.get("points") or [[g["x"], g["y"]]]
        out.append((f["attributes"]["gaz_name"], f["attributes"]["gaz_featureclass"], pts[0][1], pts[0][0]))
    return out

def heights(points):
    """Ground heights (m) from USGS 3DEP for a list of (lat, lon), 400 at a time, 6 requests at once."""
    from concurrent.futures import ThreadPoolExecutor
    def one(chunk):
        geom = json.dumps({"points": [[lo, la] for la, lo in chunk], "spatialReference": {"wkid": 4326}})
        body = urllib.parse.urlencode({"geometry": geom, "geometryType": "esriGeometryMultipoint", "returnFirstValueOnly": "true", "f": "json"}).encode()
        for attempt in range(6):
            try:
                d = json.load(urllib.request.urlopen("https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples", body, timeout=60))
                vals = {x["locationId"]: float(x["value"]) for x in d["samples"]}
                return [vals[k] for k in range(len(chunk))]
            except Exception:
                if attempt == 5: raise
                import time; time.sleep(3 * (attempt + 1))
    chunks = [points[i:i + 400] for i in range(0, len(points), 400)]
    with ThreadPoolExecutor(6) as ex: parts = list(ex.map(one, chunks))
    return [v for part in parts for v in part]

def at_dist(track, cum, dist):
    """The (lat, lon) `dist` metres along the track."""
    lo, hi = 0, len(cum) - 1
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if cum[mid] <= dist: lo = mid
        else: hi = mid
    f = 0 if cum[hi] == cum[lo] else (dist - cum[lo]) / (cum[hi] - cum[lo])
    return (track[lo][0] + f * (track[hi][0] - track[lo][0]), track[lo][1] + f * (track[hi][1] - track[lo][1]))

def profile(track, cum, n=400):
    """Ground height in feet at n+1 even shares of the way, each the median of 5 samples 10 m apart."""
    total, pts = cum[-1], []
    for i in range(n + 1):
        for o in (-20, -10, 0, 10, 20):
            pts.append(at_dist(track, cum, min(total, max(0, total * i / n + o))))
    m = heights(pts)
    return [round(sorted(m[5 * i:5 * i + 5])[2] * 3.28084) for i in range(n + 1)]

def passes(track, cum, p, limit):
    """Each separate pass of the track within `limit` m of p: (share of the way, distance)."""
    runs, cur = [], None
    for i, q in enumerate(track):
        d = metres(p, q)
        if d <= limit:
            if cur and cum[i] - cum[cur[-1][0]] < 500: cur.append((i, d))
            else:
                cur = [(i, d)]; runs.append(cur)
    total = cum[-1]
    return [(round(cum[i] / total, 4), d) for i, d in (min(r, key=lambda x: x[1]) for r in runs)]

def main():
    routes = json.load(open(os.path.join(ROOT, "img/private/routes.json")))["routes"]
    peaks = {p["id"]: p for p in json.loads(re.search(r"var PEAKS = (\[.*?\]);", open(os.path.join(ROOT, "data/peaks.js")).read(), re.S).group(1))}
    groups = {g["id"]: g for g in json.loads(re.search(r"var GROUPS = (\[.*?\]);", open(os.path.join(ROOT, "data/groups.js")).read(), re.S).group(1))}
    leantos = [(n, "Lean-to", la, lo) for n, la, lo in js_array("data/trails.js", "LEANTOS")]
    names = gnis(5) + gnis(7)
    print("names", len(names), flush=True)
    keep = {"Falls": ("falls", 150), "Gap": ("gap", 200), "Pillar": ("rock", 150), "Summit": ("summit", 100), "Lake": ("pond", 350), "Reservoir": ("pond", 350)}
    fix = {"Lower Asuable Lake": "Lower Ausable Lake"}  # GNIS spelling slip
    out = {}
    for r in routes:
        print("route", r["group"], flush=True)
        flat = r["lines"][0]
        track = [(flat[i], flat[i + 1]) for i in range(0, len(flat), 2)]
        cum = [0.0]
        for a, b in zip(track, track[1:]): cum.append(cum[-1] + metres(a, b))
        g = groups[r["group"]]
        tops = []
        for pid in g["peaks"]:
            p = peaks[pid]
            ps = passes(track, cum, (p["lat"], p["lon"]), 300)
            if not ps: raise SystemExit("summit not on route: " + pid + " " + r["group"])
            best = min(d for f, d in ps)
            tops.append(min(f for f, d in ps if d <= best + 50))
        spots = []
        for n, la, lo in [(x[0], x[2], x[3]) for x in leantos]:
            n = n.replace("Lean-To", "Lean-to") if "Lean" in n else n + " Lean-to"
            for f, d in passes(track, cum, (la, lo), 80): spots.append([f, "leanto", n])
        for n, cls, la, lo in names:
            if cls not in keep: continue
            if cls == "Summit" and (re.search(r"Mountains|Range$", n) or any(metres((la, lo), (p["lat"], p["lon"])) < 400 for p in peaks.values())): continue
            n = fix.get(n, n)
            kind, lim = keep[cls]
            for f, d in passes(track, cum, (la, lo), lim): spots.append([f, kind, n])
        spots.sort()
        out[r["group"]] = {"km": round(cum[-1] / 1000, 2), "tops": tops, "spots": spots, "ft": profile(track, cum)}
    head = ("// @ts-check\n// HIKING SIMULATOR PLACES: where each summit, lean-to and named place sits along the crew's 19 routes, as a share of\n"
            "// the way (0 = trailhead, 1 = back at the car). Made by tools/build-simpoints.py from the crew's private route tracks\n"
            "// (only these shares come out of them), NY DEC lean-to points and USGS GNIS place names (public domain). Don't edit by hand.\n"
            "// km = the track's own length (the sheet's miles are used for the game). kinds: leanto, falls, gap, rock, summit, pond.\n"
            "// ft = ground height (feet, USGS 3DEP) at 401 even shares of the way, trailhead to car: the side view.\n")
    body = "/** @type {Record<string, { km: number, tops: number[], spots: [number, string, string][], ft: number[] }>} */\nvar SIM_POINTS = " + json.dumps(out, separators=(",", ":")).replace('},"', '},\n  "') + ";\n"
    open(os.path.join(ROOT, "data/simpoints.js"), "w").write(head + body)
    for k, v in out.items():
        up = sum(max(0, b - a) for a, b in zip(v["ft"], v["ft"][1:]))
        print(k, v["km"], v["tops"], "start", v["ft"][0], "top", max(v["ft"]), "climb", up)
        for s in v["spots"]: print("   ", s)

main()
