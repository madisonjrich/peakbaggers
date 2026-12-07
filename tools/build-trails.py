# BUILD data/trails.js (one-time; run again only to refresh the trails).
# 1) Download three files into one folder (public NY DEC data; the USGS copy of the trails):
#    curl -G "https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer/37/query" \
#      --data-urlencode "geometry=-74.32,43.97,-73.60,44.47" --data-urlencode "geometryType=esriGeometryEnvelope" \
#      --data-urlencode "inSR=4326" --data-urlencode "outSR=4326" --data-urlencode "spatialRel=esriSpatialRelIntersects" \
#      --data-urlencode "outFields=name" --data-urlencode "f=geojson" -o usgs.json
#    Same query (outFields=NAME, where=1=1) against
#      https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_land_assets_parking/MapServer/0/query  -> parking.json
#      https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_land_assets_lean_to/MapServer/0/query  -> lean_to.json
# 2) From that folder: python3 /path/to/tools/build-trails.py /path/to/data/trails.js
# What it does: simplifies each trail line to about 4 m, keeps parking lots within 400 m of a trail end
# (skipping river/boat/fishing/picnic/campsite lots), keeps every lean-to.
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
trails = []
for f in json.load(open('usgs.json'))['features']:
    g = f['geometry']; name = (f['properties']['name'] or '').strip()
    lines = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
    for ln in lines:
        s = dp([(x, y) for x, y in ln], 0.00004)
        flat = []
        for x, y in s: flat += [round(y, 5), round(x, 5)]
        trails.append([name, flat])
ends = [(t[1][i], t[1][i+1]) for t in trails for i in (0, len(t[1])-2)]
def near_trail(lat, lon, m=400):
    return any(math.hypot((lat-a)*111000, (lon-b)*80000) < m for a, b in ends)
heads = []
for f in json.load(open('parking.json'))['features']:
    n = (f['properties']['NAME'] or '').strip(); lon, lat = f['geometry']['coordinates']
    if re.search('River Access|Boat Launch|Fishing|Water Access|Campsite|Picnic|Bridge', n, re.I): continue
    if not near_trail(lat, lon): continue
    heads.append([re.sub(r'\s+', ' ', n) or 'Parking', round(lat, 5), round(lon, 5)])
lean = [[re.sub(r'\s+', ' ', (f['properties']['NAME'] or 'Lean-to').strip()), round(f['geometry']['coordinates'][1], 5), round(f['geometry']['coordinates'][0], 5)]
        for f in json.load(open('lean_to.json'))['features']]
js = ("// TRAILS, TRAILHEAD PARKING and LEAN-TOS for the map. Made by a one-time script; don't edit by hand.\n"
      "// Source: NY DEC trail lines via the USGS National Map (public domain), and NY DEC land-asset points\n"
      "// (parking lots near a trail end, lean-tos). Trails simplified to about 4 m. Not for navigation.\n"
      "// Each trail: [name, [lat, lon, lat, lon, ...]]. Each point: [name, lat, lon].\n"
      "var TRAIL_SOURCE = \"NY DEC trails via USGS National Map; NY DEC parking and lean-to locations\";\n"
      "var TRAILS = " + json.dumps(trails, separators=(',', ':')) + ";\n"
      "var TRAILHEADS = " + json.dumps(heads, separators=(',', ':')) + ";\n"
      "var LEANTOS = " + json.dumps(lean, separators=(',', ':')) + ";\n")
open(OUT, 'w').write(js)
print(len(trails), 'trail lines,', len(heads), 'trailhead lots,', len(lean), 'lean-tos,', len(js)//1024, 'KB')
