# BUILD data/trails.js (one-time; run again only to refresh the trails).
# 1) Download three files into one folder (public NY DEC data; the USGS copy of the trails):
#    curl -G "https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer/37/query" \
#      --data-urlencode "geometry=-74.32,43.97,-73.60,44.47" --data-urlencode "geometryType=esriGeometryEnvelope" \
#      --data-urlencode "inSR=4326" --data-urlencode "outSR=4326" --data-urlencode "spatialRel=esriSpatialRelIntersects" \
#      --data-urlencode "outFields=name" --data-urlencode "f=geojson" -o usgs.json
#    Same query (outFields=NAME, where=1=1) against
#      https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_land_assets_parking/MapServer/0/query  -> parking.json
#      https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_land_assets_lean_to/MapServer/0/query  -> lean_to.json
#      https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_land_assets_prm_cmp/MapServer/0/query  -> campsite.json
# 2) From that folder: python3 /path/to/tools/build-trails.py /path/to/data/trails.js /path/to/data/peaks.js /path/to/data/groups.js
# What it does:
#  - joins all trail lines into one network (ends within 15 m of another trail count as connected)
#  - for each high peak, finds the shortest route on the network to each trailhead parking lot; keeps the
#    routes up to 1.5x the shortest one (and no longer than 20 km one way), plus the shortest trail between
#    peaks usually hiked together (data/groups.js). Every other trail is dropped.
#  - simplifies the kept lines to about 4 m
#  - keeps the trailheads, lean-tos and backcountry campsites within 400 m of a kept trail.
import json, math, re, sys
OUT = sys.argv[1]
def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dmax, idx = 0, 0
    ax, ay = a; bx, by = b; L = math.hypot(bx-ax, by-ay) or 1e-12
    for i in range(1, len(pts)-1):
        px, py = pts[i]
        d = abs((by-ay)*px - (bx-ax)*py + bx*ay - by*ax) / L if L > 1e-12 else math.hypot(px-ax, py-ay)
        if d > dmax: dmax, idx = d, i
    if dmax > tol: return dp(pts[:idx+1], tol)[:-1] + dp(pts[idx:], tol)
    return [a, b]
PEAKS = json.loads(re.search(r'var PEAKS = (\[.*?\n\]);', open(sys.argv[2]).read(), re.S).group(1))
GROUPS = json.loads(re.search(r'var GROUPS = (\[.*?\n\]);', open(sys.argv[3]).read(), re.S).group(1))
def meters(a, b):  # a, b = (lat, lon); flat-earth distance is fine at this size
    return math.hypot((a[0]-b[0]) * 111320, (a[1]-b[1]) * 111320 * math.cos(math.radians(44.1)))

# 1) Every trail line as a list of (lat, lon) points, and one network of points ("nodes") joined by line pieces ("edges").
lines = []
for f in json.load(open('usgs.json'))['features']:
    g = f['geometry']; name = (f['properties']['name'] or '').strip()
    for ln in (g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]):
        lines.append((name, [(round(y, 6), round(x, 6)) for x, y in ln]))
node_of, pts, adj = {}, [], []
def node(p):
    k = (round(p[0], 5), round(p[1], 5))  # about 1 m: points this close are the same place
    if k not in node_of: node_of[k] = len(pts); pts.append(p); adj.append({})
    return node_of[k]
line_nodes = []
for name, ln in lines:
    ids = [node(p) for p in ln]; line_nodes.append(ids)
    for a, b in zip(ids, ids[1:]):
        if a != b: d = meters(pts[a], pts[b]); adj[a][b] = d; adj[b][a] = d
# grid index for "nearest point" searches (cells about 200 m)
cell = lambda p: (int(p[0] / 0.0018), int(p[1] / 0.0025))
grid = {}
for i, p in enumerate(pts): grid.setdefault(cell(p), []).append(i)
def nearest(p, maxm):
    c = cell(p); best, bd = None, maxm
    r = int(maxm / 200) + 1
    for dx in range(-r, r + 1):
        for dy in range(-r, r + 1):
            for i in grid.get((c[0]+dx, c[1]+dy), []):
                d = meters(p, pts[i])
                if d < bd: best, bd = i, d
    return best
# trail ends that stop within 15 m of another trail are joined to it (the data doesn't always share the exact point)
for ids in line_nodes:
    for e in (ids[0], ids[-1]):
        c = cell(pts[e])
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for i in grid.get((c[0]+dx, c[1]+dy), []):
                    if i != e and i not in adj[e]:
                        d = meters(pts[e], pts[i])
                        if d < 15: adj[e][i] = d; adj[i][e] = d
# a dead end (a trail end touching nothing) within 300 m of another trail is joined to it too:
# the data has small gaps where trails meet a road or a herd path that isn't drawn
for ids in line_nodes:
    for e in (ids[0], ids[-1]):
        if len(adj[e]) != 1: continue
        mine = set(ids); best, bd = None, 300
        c = cell(pts[e])
        for dx in (-2, -1, 0, 1, 2):
            for dy in (-2, -1, 0, 1, 2):
                for i in grid.get((c[0]+dx, c[1]+dy), []):
                    if i in mine: continue
                    d = meters(pts[e], pts[i])
                    if d < bd: best, bd = i, d
        if best is not None: adj[e][best] = bd; adj[best][e] = bd
import heapq
def dijkstra(src, limit):
    dist, prev, q = {src: 0}, {}, [(0, src)]
    while q:
        d, u = heapq.heappop(q)
        if d > dist.get(u, 1e18) or d > limit: continue
        for v, w in adj[u].items():
            nd = d + w
            if nd < dist.get(v, 1e18) and nd <= limit: dist[v] = nd; prev[v] = u; heapq.heappush(q, (nd, v))
    return dist, prev
keep = set()
def keep_path(prev, t):
    while t in prev: keep.add(frozenset((t, prev[t]))); t = prev[t]

# 2) Trailheads: parking lots (not boat/river/picnic lots) near the network
heads, all_lots = [], []
for f in json.load(open('parking.json'))['features']:
    n = (f['properties']['NAME'] or '').strip(); lon, lat = f['geometry']['coordinates']
    if re.search('River Access|Boat Launch|Fishing|Water Access|Campsite|Picnic|Bridge', n, re.I): continue
    all_lots.append([n, lat, lon])
    nd = nearest((lat, lon), 400)
    if nd is not None: heads.append([re.sub(r'\s+', ' ', n) or 'Parking', round(lat, 5), round(lon, 5), nd])
# 3) Routes from each peak to its trailheads, and between peaks hiked together
peak_node = {p['id']: nearest((p['lat'], p['lon']), 3000) for p in PEAKS}
for p in PEAKS:
    src = peak_node[p['id']]
    if src is None: print('no trail near', p['id']); continue
    dist, prev = dijkstra(src, 20000)
    reach = sorted((dist[h[3]], h[3]) for h in heads if h[3] in dist)
    if not reach:  # no lot on this part of the network: use the trail point closest to a lot (if within 1.5 km)
        for h in all_lots:
            n, d = min(((i, meters((h[1], h[2]), pts[i])) for i in dist), key=lambda x: x[1])
            if d < 1500: reach.append((dist[n], n))
        reach.sort()
    if not reach: print('no trailhead reached from', p['id']); continue
    for d, t in reach:
        if d <= max(reach[0][0] * 1.5, reach[0][0] + 2000): keep_path(prev, t)
for g in GROUPS:
    for a in g['peaks']:
        for b in g['peaks']:
            if a < b and peak_node[a] is not None and peak_node[b] is not None:
                dist, prev = dijkstra(peak_node[a], 15000)
                if peak_node[b] in dist: keep_path(prev, peak_node[b])

# 4) Kept pieces of each line, joined back into runs, then simplified
trails = []
for (name, ln), ids in zip(lines, line_nodes):
    run = []
    for i in range(len(ids)):
        on = i + 1 < len(ids) and frozenset((ids[i], ids[i+1])) in keep
        if on or (run and frozenset((ids[i-1], ids[i])) in keep): run.append((ln[i][1], ln[i][0]))
        if not on and run:
            if len(run) > 1:
                flat = []
                for x, y in dp(run, 0.00004): flat += [round(y, 5), round(x, 5)]
                trails.append([name, flat])
            run = []
kept_pts = [(t[1][i], t[1][i+1]) for t in trails for i in range(0, len(t[1]), 2)]
kgrid = {}
for q in kept_pts: kgrid.setdefault(cell(q), []).append(q)
def near_kept(lat, lon, m=400):
    c = cell((lat, lon))
    return any(meters((lat, lon), q) < m for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2) for q in kgrid.get((c[0]+dx, c[1]+dy), []))
heads = [h[:3] for h in heads if near_kept(h[1], h[2])]
def points(fn, default):
    out = []
    for f in json.load(open(fn))['features']:
        lon, lat = f['geometry']['coordinates']
        if near_kept(lat, lon): out.append([re.sub(r'\s+', ' ', (f['properties'].get('NAME') or default).strip()) or default, round(lat, 5), round(lon, 5)])
    return out
lean = points('lean_to.json', 'Lean-to')
camps = points('campsite.json', 'Campsite')
js = ("// TRAILS, TRAILHEAD PARKING and LEAN-TOS for the map. Made by a one-time script; don't edit by hand.\n"
      "// Source: NY DEC trail lines via the USGS National Map (public domain), and NY DEC land-asset points\n"
      "// (parking, lean-tos, primitive campsites). Only trails on routes to the 46 high peaks are kept (see\n"
      "// tools/build-trails.py). Trails simplified to about 4 m. Not for navigation.\n"
      "// Each trail: [name, [lat, lon, lat, lon, ...]]. Each point: [name, lat, lon].\n"
      "var TRAIL_SOURCE = \"NY DEC trails via USGS National Map; NY DEC parking, lean-to and campsite locations\";\n"
      "/** @type {TrailLine[]} */\n"
      "var TRAILS = " + json.dumps(trails, separators=(',', ':')) + ";\n"
      "/** @type {MapPoint[]} */\n"
      "var TRAILHEADS = " + json.dumps(heads, separators=(',', ':')) + ";\n"
      "/** @type {MapPoint[]} */\n"
      "var LEANTOS = " + json.dumps(lean, separators=(',', ':')) + ";\n"
      "/** @type {MapPoint[]} */\n"
      "var CAMPSITES = " + json.dumps(camps, separators=(',', ':')) + ";\n")
open(OUT, 'w').write(js)
print(len(trails), 'trail lines,', len(heads), 'trailhead lots,', len(lean), 'lean-tos,', len(camps), 'campsites,', len(js)//1024, 'KB')
