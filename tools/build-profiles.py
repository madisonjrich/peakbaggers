# Builds the peak outlines in data/profiles.js from USGS 3DEP elevation (public domain).
# For each peak: find the highest point near the listed summit, then sample 61 points along a 5 km line through it
# at 12 directions, and keep the direction that looks most like a mountain (high middle, low ends).
# Run: python3 tools/build-profiles.py   (writes profiles.json; can be stopped and restarted; then writes data/profiles.js)
# Takes about half an hour (about 600 requests).
import json, math, ssl, urllib.request, urllib.parse, re, sys, time, os
HERE = os.path.dirname(os.path.abspath(__file__))
ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE"))
src = open(os.path.join(HERE, "..", "data", "peaks.js")).read()
peaks = json.loads(re.search(r'var PEAKS = (\[.*?\n\]);', src, re.S).group(1))
URL = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples"
def samples(pts):
    q = urllib.parse.urlencode({"geometry": json.dumps({"points": pts, "spatialReference": {"wkid": 4326}}),
        "geometryType": "esriGeometryMultipoint", "returnFirstValueOnly": "true", "f": "json"})
    for k in range(4):
        try:
            d = json.load(urllib.request.urlopen(URL + "?" + q, context=ctx, timeout=60))
            s = sorted(d["samples"], key=lambda x: x["locationId"]); return [float(x["value"]) for x in s]
        except Exception as e:
            print('retry', e, flush=True); time.sleep(2 + k * 3)
    raise SystemExit("failed")
def off(lat, lon, dn, de):  # meters north/east
    return [lon + de / (111320 * math.cos(math.radians(lat))), lat + dn / 111320]
import os
out = json.load(open('profiles.json')) if os.path.exists('profiles.json') else {}
for p in peaks:
    if p['id'] in out: continue
    lat, lon = p["lat"], p["lon"]
    grid = [off(lat, lon, dn, de) for dn in range(-150, 151, 30) for de in range(-150, 151, 30)]
    v = samples(grid); i = v.index(max(v)); slon, slat = grid[i]
    best = None
    for b in range(0, 180, 15):
        r = math.radians(b); n = 61; half = 2500
        pts = [off(slat, slon, math.cos(r) * d, math.sin(r) * d) for d in [-half + 2 * half * k / (n - 1) for k in range(n)]]
        z = samples(pts); c = z[n // 2]
        over = max(0, max(z) - c - 3)
        score = c - (sum(z) / n) - 3 * over
        if best is None or score > best[0]: best = (score, b, z, c)
    out[p["id"]] = {"bearing": best[1], "summit_m": round(best[3], 1), "z": [round(x * 3.28084) for x in best[2]]}
    json.dump(out, open("profiles.json", "w"))
    print(p["id"], best[1], round(best[3] * 3.28084), "official", p["elev"], flush=True)
json.dump(out, open("profiles.json", "w"))
with open(os.path.join(HERE, "..", "data", "profiles.js"), "w") as f:
    f.write("// Peak outlines: ground elevation (feet) at 61 points along a 5 km line through each summit,\n"
            "// from the USGS 3D Elevation Program (3DEP, public domain), read Dec 2026 with tools/build-profiles.py.\n"
            "// For each peak, the line's direction was chosen to show the most mountain-like shape. Used only for drawings.\n"
            "/** @type {Record<string, number[]>} */\nvar PROFILES = {\n" + ",\n".join(' "%s": %s' % (k, json.dumps(v["z"], separators=(",", ":"))) for k, v in out.items()) + "\n};\n")
