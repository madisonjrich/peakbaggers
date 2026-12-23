#!/bin/bash
# Installs the app in an iPhone simulator, starts a hike through the Record screen, walks it over Cascade's summit
# at 4 m/s, switches to another app for a minute, and checks the recording has no hole. Run by .github/workflows/ios-test.yml.
set -euo pipefail
say() { echo "$(date +%T) $*"; }
# No simulator command should take this long. macOS has no "timeout", so Perl does it.
sim() { say "simctl $1 ${*:3}"; perl -e 'alarm 240; exec @ARGV' xcrun simctl "$@"; }
APP="$1"; ID=app.peakbaggers.crew; mkdir -p out
DEV=$(xcrun simctl list devices available -j | python3 -c 'import json,sys
d=json.load(sys.stdin)["devices"]
print([x["udid"] for k in sorted(d) if "iOS" in k for x in d[k] if x["name"].startswith("iPhone")][-1])')
sim boot "$DEV"; sim bootstatus "$DEV" -b >/dev/null
sim install "$DEV" "$APP"
sim privacy "$DEV" grant location "$ID"
sim location "$DEV" set 44.2186,-73.8700
sim launch "$DEV" "$ID" -HikeTest
sleep 12
sim location "$DEV" start --speed=4 --interval=1 44.2186,-73.8700 44.2186,-73.8604 44.2210,-73.8570
sleep 30; sim io "$DEV" screenshot out/1-recording.png
AWAY=$(date +%s); sim launch "$DEV" com.apple.Preferences; sleep 60
sim io "$DEV" screenshot out/2-other-app.png; BACK=$(date +%s)
sim launch "$DEV" "$ID"; sleep 100; sim io "$DEV" screenshot out/3-back.png
cp "$(xcrun simctl get_app_container "$DEV" "$ID" data)/Library/Application Support/hikes/"*.jsonl out/hike.jsonl
python3 - "$AWAY" "$BACK" <<'PY'
import json, sys
away, back = int(sys.argv[1]), int(sys.argv[2])
rows = [json.loads(l) for l in open("out/hike.jsonl")]
pts = [r for r in rows if r]
inside = [p for p in pts if away + 5 <= p[0] / 1000 <= back - 2]
times = [away + 5] + [p[0] / 1000 for p in inside] + [back - 2]
hole = max(b - a for a, b in zip(times, times[1:]))
print(f"{len(pts)} points, {len(rows) - len(pts)} gaps marked; {len(inside)} saved in the minute another app was open; longest wait {hole:.1f} s")
if len(inside) < 20 or hole > 10: sys.exit("FAIL: the recording stopped in the background")
PY
