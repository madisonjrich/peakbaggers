# Peak Baggers

A phone app for a small crew of friends climbing the Adirondack 46 High Peaks:
a shared hike log, passports, a map, badges, a trip planner, and Stewart's ice cream ratings.

- **Front end:** plain HTML, CSS and JavaScript in this repo. There's no build step. It's hosted on GitHub Pages.
- **Back end:** a private Google Sheet plus a Google Apps Script web app (`apps-script/`).
- **Sign-in:** a 6-digit code sent by email, and only emails on the sheet's Roster tab can sign in.
- **No real data in this repo.** With no `API_URL` in `js/config.js`, the app runs in DEMO mode with made-up hikers.

Setup steps are in [docs/SETUP.md](docs/SETUP.md), and the full plan is in [PLAN.md](PLAN.md).

## File map (one job per file)

| File | Job |
|---|---|
| `index.html` | The one page. Loads every script in order. It also sets the Content Security Policy, which only allows our own files to run. |
| `manifest.json`, `icons/` | Home-screen name and icon. |
| `sw.js` | Service worker: keeps a copy of the files on the phone so the app opens with no signal. **Bump `CACHE` when any file changes.** |
| `css/fonts.css`, `fonts/` | Fonts stored in the repo (National Park, Bitter, Courier Prime). They're never loaded from Google. |
| `css/base.css` | Layout: screens, tab bar, buttons, form fields, bottom sheets. |
| `css/theme.css` | The shared look. All colors and fonts are variables at the top; the default skin is the trail-sign look. |
| `css/skins/*.css` | The other skins (Topo Quad, Park Poster, Field Notebook, Headlamp, Ski Lodge '74). Each only changes colors, fonts and a few touches. |
| `vendor/leaflet/` | The Leaflet map library (version 1.9.4) with its licence and the layer-button images. |
| `data/peaks.js` | The 46 peaks: elevation, coordinates, difficulty, ascent, miles, hours, and the sources for those numbers. |
| `data/groups.js` | Usual day-hike groupings ("Cliff and Redfield"...), used by Log and Plan. |
| `data/flavors.js` | Stewart's flavor list (the names as Stewart's writes them), plus older flavors. |
| `data/facts.js` | "Did you know?" facts, each with its source link. |
| `data/trails.js` | Trail lines, trailhead parking and lean-tos for the map (NY DEC data). Made by `tools/build-trails.py`. |
| `js/config.js` | `API_URL` (the Apps Script address) and the team name. |
| `js/rules.js` | All the counting rules: winter dates, passports, team 46, badges, key events, planner ranking, flavor scores. Has no screen code, so it can be tested on its own. |
| `js/skins.js` | The skin list, the "Change look" screen, and remembering the choice on this phone. |
| `js/util.js` | Small helpers. `U.h()` builds page elements from text only, so anything a person types can never run as code. |
| `js/data.js` | Talks to the server, keeps a copy on the phone, and queues changes made offline (the "outbox"). |
| `js/demo-data.js` | Made-up hikers for DEMO mode and the tests. |
| `js/signin.js` | The email-code sign-in screen and the "someone already logged this trip, join it?" panel. |
| `js/app.js` | Start-up, the tab bar, switching screens, bottom sheets and toasts. |
| `js/start.js` | One line that starts the app. It's a separate file because the security policy blocks inline scripts. |
| `js/screens/crew.js` | Home: one sign per hiker with 46 dots (tallest peak first). Touch or slide along the dots to see each peak. |
| `js/screens/person.js` | One person's passport (46 stamps), trail name and finishing peak. |
| `js/screens/log.js` | Log or edit a trip. |
| `js/screens/plan.js` | Planner: the best hike groups for whoever's going. |
| `js/screens/map.js` | The map: aerial photo or topo background, trails, parking, lean-tos, named peak pins, key-event stars. |
| `js/screens/badges.js` | Badges, team goals and key events. |
| `js/screens/scoops.js` | Rate Stewart's flavors from 1 to 46. |
| `apps-script/*.gs` | The server code. You copy it into the sheet's Apps Script editor (see SETUP). `Code.gs` handles requests. `Store.gs` reads and writes tabs. `Auth.gs` handles sign-in. `Check.gs` checks input. `Writes.gs` saves things (saveTrip, joinTrip, ...). `Setup.gs` holds the one-time setup. |
| `tools/build-trails.py` | One-time script that made `data/trails.js` (steps written at the top). |
| `tests/rules-test.js` | Checks the counting rules. Run with `node tests/rules-test.js`. |
| `tests/server-test.js` | Runs the server code against a fake spreadsheet. |
| `tests/ui-test.js` | Clicks through every screen at three iPhone sizes and saves screenshots to `tests/screenshots/`. |

## Decisions log

| Date | Decision | Why |
|---|---|---|
| 2026-12 | Google Sheet + Apps Script as the back end (option A) | Free, the crew already uses the sheet, and the app can move to another back end later without a paywall. |
| 2026-12 | Email code sign-in with a Roster allowlist | The owner preferred it to Google sign-in. Only emails listed in the Roster tab can get in. |
| 2026-12 | Winter = Dec 21 to Mar 21 inclusive (fixed dates) | The 46ers' own FAQ (adk46er.org/faqs), and the last page of their winter hiking guide ("the 46-Rs official winter season runs from December 21 to March 21"). A month-only date counts as winter only for Jan or Feb. |
| 2026-12 | One climb = one row | Makes counts, team 46 and "who did which peak" simple and exact. |
| 2026-12 | Ice cream scored 1 to 46 (or blank, to score later) and tied to a trip | The owner's choice. |
| 2026-12 | Public repo with no personal data | Code can be public. The crew's names, emails, notes and dates stay in the private sheet. |
| 2026-12 | Difficulty, miles and hours from adirondack.net | They match the old sheet's numbers exactly. |
| 2026-12 | No partial or "attempt" climbs, and no personal peak ratings | Kept out of the first draft. |
| 2026-12 | "Join a trip" only ADDS your own climbs (server action `joinTrip`) | The adversarial review showed the first version could wipe a trip's details. |
| 2026-12 | A climb id belongs to one trip forever; an edit can only remove climbs the editor's phone showed | Stops anyone moving or erasing someone else's climbs, even by accident from an old copy. |
| 2026-12 | Offline queue keeps a change until the server says "saved" or "no, for good" | A server hiccup used to drop the change. |
| 2026-12 | Sign-in limits per email per day: 8 codes, 8 wrong guesses; 60 code emails a day in total | Makes guessing a code impractical and stays under Google's daily email limit. Strangers get the same answers as crew. |
| 2026-12 | Crew-added flavors get ids starting `f-crew-` | So they can never replace a Stewart's flavor. |
| 2026-12 | Fresh public repo with one clean commit | The first repo's history had crew names in it. |
| 2026-12 | Six skins, chosen per phone (LOOK button, top right) | Owner asked for more looks, including non-Adirondack ones. |
| 2026-12 | Map: USGS aerial photo by default (USGS topo and OpenTopoMap as options) | Owner asked for aerial. USGS imagery is public domain and free. |
| 2026-12 | Trails, parking and lean-tos from NY DEC, stored in the repo | Works offline, official source. Gaps: non-DEC trailheads (e.g. Adirondack Loj, the Garden) and unofficial herd paths are not in it. |
| 2026-12 | Peak names on the map; overlapping names hide until you zoom in | Owner: the dots didn't say which peak they were. |

## Before every push
```
node tests/rules-test.js     # must print ALL GOOD
node tests/server-test.js    # must print ALL GOOD
node tests/ui-test.js        # must print ALL GOOD; look at tests/screenshots/
```
