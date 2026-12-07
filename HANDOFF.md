# Hand-off notes (for the next Claude session on this repo)

Read CLAUDE.md and README.md first. This file lists where the work stands. Update it at the end of a session.

## Done (Dec 2026)
- App draft: crew progress bars, passports (Stamps / Board / Patches, with times climbed), peak cards with photos,
  map (USGS aerial, DEC trails, parking, lean-tos), badges, planner, Stewart's ratings, 7 skins.
- Crew photos (owner chose "shared with the crew"): apps-script/Photos.gs + js/photos.js. Not tested against real Google yet.
- Repo is public; GitHub Pages is on (branch claude/gracious-galileo-i6r46l, root). Old repo removed by the owner.
- Cloud environment "peakbaggers" made for this repo (separate from "rep-zone").

## Waiting on the owner
- Fixing entry errors in the old sheet. Then: build the PRIVATE import (never commit it). The owner has extra
  climbs to credit during the import: ask them for the details (they are personal data, so not written here).
- docs/SETUP.md steps 1-6 on a copy of the sheet, then the Web app URL goes into js/config.js.
- Check the stock photos (least sure: Wright, Colvin, Esther, Couchsachraga; Iroquois shows two hikers' faces).
- Approve the key-event list and badge names (PLAN.md); Haystack patch shape; Trail Marker colors.

## Not yet tested on real Google
- The Drive permission prompt and Photos.gs on a real deployment (DriveApp). Ask the owner to try one photo upload.
