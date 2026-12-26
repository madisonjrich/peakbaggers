#!/usr/bin/env python3
"""Builds data/skylines.json for the camera view (js/sight.js): the outline of the horizon from each of the 46 summits.
Run: python3 tools/build-skylines.py   (needs numpy and Pillow; a few minutes, mostly downloads)

Ground heights: "Terrain Tiles" on Amazon's open data store. Squares about 14 m across to 40 km out (USGS 3DEP heights), about
110 m across from there to 220 km. The far ones carry a few bad spots (spikes, pits); a spot far off its neighbours takes their height.
Where to stand, the peaks in sight and how high the trees reach come from data/summitview3/list.json (laser surveys).
For each peak: at = [longitude, latitude, metres]; see = High Peaks in sight over the ground; line = angle of the horizon every
quarter degree from north, clockwise; trees = angle the trees reach, every degree. Angles are two characters each:
(first x 64 + second) / 100 - 20 degrees, in the alphabet below. Counts the Earth's curve and the usual bending of light."""
import io, json, math, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
STANDS = json.load(open(os.path.join(ROOT, "data/summitview3/list.json")))
NEAR, FAR = 40000, 220000
lats, lons = [s["at"][1] for s in STANDS.values()], [s["at"][0] for s in STANDS.values()]

def pixel(lat, lon, z):
    n = 256 * 2 ** z
    return (np.asarray(lon) + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n

class Ground:
    def __init__(self, z, reach, clean):
        dlat, dlon, self.z = reach / 111195, reach / 111195 / math.cos(math.radians(max(lats) + reach / 111195)), z
        (x0, x1), (y1, y0) = pixel([min(lats) - dlat, max(lats) + dlat], [min(lons) - dlon, max(lons) + dlon], z)
        self.x0, self.y0, nx, ny = int(x0) // 256, int(y0) // 256, int(x1) // 256 - int(x0) // 256 + 1, int(y1) // 256 - int(y0) // 256 + 1
        self.h = np.zeros((ny * 256, nx * 256), np.float32)
        def fetch(t):
            i, j = t
            url = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png" % (z, self.x0 + i, self.y0 + j)
            for tries in range(4):
                try: raw = urllib.request.urlopen(url, timeout=30).read(); break
                except Exception:
                    if tries == 3: raise
            a = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), np.float32)
            self.h[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        with ThreadPoolExecutor(16) as ex: list(ex.map(fetch, [(i, j) for i in range(nx) for j in range(ny)]))
        if clean:
            ring = np.sort(np.stack([np.roll(self.h, s, (0, 1)) for s in ((-4, 0), (4, 0), (0, -4), (0, 4), (-3, -3), (-3, 3), (3, -3), (3, 3))]), 0)
            fair = (ring[3] + ring[4]) / 2
            bad = (abs(self.h - fair) > 400) | (self.h - ring[7] > 180) | (ring[0] - self.h > 180) | (self.h > 1950) | (self.h < -60)
            print("zoom", z, "bad spots evened out:", int(bad.sum())); self.h[bad] = np.maximum(-60, fair[bad])
    def at(self, lat, lon):
        x, y = pixel(lat, lon, self.z)
        x, y = x - self.x0 * 256 - .5, y - self.y0 * 256 - .5
        i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; h = self.h
        return (h[j, i] * (1 - u) + h[j, i + 1] * u) * (1 - v) + (h[j + 1, i] * (1 - u) + h[j + 1, i + 1] * u) * v

near, far = Ground(13, NEAR, False), Ground(10, FAR, True)
steps = [40.0]
while steps[-1] < FAR: steps.append(steps[-1] + max(8, steps[-1] * .0015))
d = np.array(steps[:-1]); way = np.radians(np.arange(1440) / 4)[:, None]
text = lambda a: "".join(ABC[v >> 6] + ABC[v & 63] for v in np.clip(np.rint((np.asarray(a) + 20) * 100), 0, 4095).astype(int))

out = {}
for pid, s in STANDS.items():
    lon, lat, alt = s["at"]; eye = alt + 1.6
    # true directions and distances on the globe
    a, la = d / 6371008.8, math.radians(lat)
    lat2 = np.arcsin(math.sin(la) * np.cos(a) + math.cos(la) * np.sin(a) * np.cos(way))
    lon2 = lon + np.degrees(np.arctan2(np.sin(way) * np.sin(a) * math.cos(la), np.cos(a) - math.sin(la) * np.sin(lat2))); lat2 = np.degrees(lat2)
    k = int((d < NEAR).sum())
    h = np.concatenate([near.at(lat2[:, :k], lon2[:, :k]), far.at(lat2[:, k:], lon2[:, k:])], 1)
    up = np.degrees(np.arctan2(h - eye - d * d / 14900000.0, d)); best = up.argmax(1)
    out[pid] = {"at": s["at"], "see": s["see"], "line": text(up.max(1)), "trees": text(np.array(s["cover"]) / 4)}
    print("%-12s horizon %.1f to %.1f degrees, farthest %d km" % (pid, up.max(1).min(), up.max(1).max(), d[best].max() / 1000))
with open(os.path.join(ROOT, "data/skylines.json"), "w") as f: json.dump(out, f, separators=(",", ":"))
