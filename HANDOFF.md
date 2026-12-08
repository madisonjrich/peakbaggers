# Hand-off notes (for the next Claude session on this repo)

Read CLAUDE.md and README.md first. This file lists where the work stands. Update it at the end of a session.

## Done (Dec 2026)
- App draft: crew progress bars, passports (Stamps / Board / Patches, with times climbed), peak cards with photos,
  map (USGS aerial, DEC trails, parking, lean-tos, campsites), planner, Stewart's ratings, 7 skins.
- Owner's taste review (Dec 2026) done: square corners, no explainers, hiker tabs PEAKS/STATS/BADGES/PAST TRIPS,
  trips named by peaks + date with SORT / FILTER and key-event stars, map bagged-only + high-peak trails only,
  scoops rating lines.
- Crew photos (owner chose "shared with the crew"): apps-script/Photos.gs + js/photos.js. Not tested against real Google yet.
- Repo is public; GitHub Pages is on (branch main, root; renamed from claude/gracious-galileo-i6r46l Dec 2026). Old repo removed by the owner.
- Cloud environment "peakbaggers" made for this repo (separate from "rep-zone").
- Juice design built as-is (Dec 8 2026, branch claude/project-thread-f44nbq): "juice" skin is the default, Peaks home
  screen with photo cards, tabs Map/Peaks/Crew/Scoops, Log on the orange + button, sentence-case labels.

## Waiting on the owner
- Fixing entry errors in the old sheet. Then: build the PRIVATE import (never commit it). The owner has extra
  climbs to credit during the import: ask them for the details (they are personal data, so not written here).
- docs/SETUP.md steps 1-6 on a copy of the sheet, then the Web app URL goes into js/config.js.
- Check the stock photos (least sure: Wright, Colvin, Esther, Couchsachraga; Iroquois shows two hikers' faces).
- Approve the key-event list and badge names (PLAN.md); Haystack patch shape; Trail Marker colors.
- AllTrails round-trip miles for each group (goes in data/groups.js as `miles`).
- Final skin (js/config.js SKIN, now "juice"); a dark app icon to match it (icons/ are still brown). Whether to try privies from OpenStreetMap (DEC has none).
- Recheck on a real iPhone that Crew/Log no longer shift sideways.

## Not yet tested on real Google
- The Drive permission prompt and Photos.gs on a real deployment (DriveApp). Ask the owner to try one photo upload.
