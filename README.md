# Peak Baggers

A phone app for a small crew of friends climbing the Adirondack 46 High Peaks:
a shared hike log, passports with stats and badges, a map, a trip planner, and Stewart's ice cream ratings.

- **Front end:** plain HTML, CSS and JavaScript in this repo. There's no build step. It's hosted on GitHub Pages.
- **Back end:** a private Google Sheet plus a Google Apps Script web app (`apps-script/`).
- **Sign-in:** a 6-digit code sent by email, and only emails on the sheet's Roster tab can sign in.
- **No real data in this repo.** With no `API_URL` in `js/config.js`, the app runs in DEMO mode with made-up hikers.

Setup steps are in [docs/SETUP.md](docs/SETUP.md), and the full plan is in [PLAN.md](PLAN.md).

## File map (one job per file)

| File | Job |
|---|---|
| `HANDOFF.md` | Where the work stands and what's waiting on the owner (for the next work session). |
| `index.html` | The one page. Loads every script in order. It also sets the Content Security Policy, which only allows our own files to run. |
| `manifest.json`, `icons/` | Home-screen name and icon. |
| `sw.js` | Service worker: keeps a copy of the files on the phone so the app opens with no signal. **Bump `CACHE` when any file changes.** |
| `css/fonts.css`, `fonts/` | Fonts stored in the repo (Roboto, National Park, Bitter, Courier Prime; all SIL Open Font License). They're never loaded from Google. |
| `css/base.css` | Layout: screens, tab bar, buttons, form fields, bottom sheets. |
| `css/theme.css` | The shared look. All colors and fonts are variables at the top (the trail-sign look when no skin is set). Capitals for the sign-style skins come from CSS here. |
| `css/peaks.css` | The Peaks screen's photo cards and the peak panel. |
| `css/passport.css` | The passport's view switch, board tiles, round patches, and the photo at the top of a peak card. |
| `css/skins/juice.css` | The Juice skin, everyone's look since Dec 8 2026: dark, Roboto Light, orange, frosted panels, rounded corners. Copied from the owner's Juice design. Changes shapes too, not only colours. |
| `css/skins/*.css` (others) | The older skins for DEMO mode (Topo Quad, Park Poster, Field Notebook, Headlamp, Ski Lodge '74, Trail Marker; Trailhead is theme.css). Each only changes colors, fonts and a few touches. |
| `vendor/leaflet/` | The Leaflet map library (version 1.9.4) with its licence and the layer-button images. |
| `data/peaks.js` | The 46 peaks: elevation, coordinates, difficulty, ascent, miles, hours, and the sources for those numbers. |
| `data/groups.js` | Usual day-hike groupings ("Cliff and Redfield"...), used by Log and Plan. A group can carry `miles` (round trip, from AllTrails), shown on Plan. |
| `data/flavors.js` | Stewart's flavor list (the names as Stewart's writes them), plus older flavors. |
| `img/crew-demo/` | Placeholder stock photos (CC0) for the made-up DEMO hikers' Crew tiles; sources in its CREDITS.md. |
| `data/flavor-photos.js` | Links to Stewart's own picture of each flavor (shown behind its Scoops button), stand-ins for retired flavors, and where to centre a few. Linked, not copied. |
| `data/facts.js` | "Did you know?" facts, each with its source link. Not shown anywhere since Dec 8 2026 (owner will pick a new place). |
| `data/profiles.js` | Each peak's outline: ground heights along a 5 km line through the summit (USGS 3DEP). Made by `tools/build-profiles.py`. |
| `img/badges/patch-46r.svg` | The owner's 46-R patch drawing, shown on the Crew tile of anyone who has all 46. |
| `data/photos.js`, `img/peaks/` | Peak photos from Wikimedia Commons (public domain or Creative Commons only) and who to credit for each. |
| `data/trails.js` | Trail lines used to reach a high peak, trailhead parking, lean-tos and backcountry campsites for the map (NY DEC data). Made by `tools/build-trails.py`. |
| `js/config.js` | `API_URL` (the Apps Script address), the team name, and `SKIN` (the look everyone gets). |
| `js/rules.js` | All the counting rules: winter dates, passports, team 46, badges, key events, planner ranking, flavor scores. Has no screen code, so it can be tested on its own. |
| `js/faces.js` | Little round head icons and the bigger crew-tile pictures: the hiker's profile photo, else a demo stock photo, else colour + initial. |
| `js/photos.js` | The crew's own peak photos: shrinks a photo on the phone, sends it, keeps a copy on the phone, removes it. |
| `js/peakicon.js` | The map's peak icons: green mountain (bagged), blue mountain with a W (winter), smaller see-through light grey "ghost" mountain (not yet bagged), star overlapping the top right of a key-event mountain. |
| `js/peakart.js` | Draws the little peak pictures (board tiles, round patches, the big outline on a peak card) from `data/profiles.js`. |
| `js/skins.js` | The skin list and the "Change look" screen. The LOOK button only shows in DEMO mode; the real app uses `PB_CONFIG.SKIN`. |
| `js/util.js` | Small helpers. `U.h()` builds page elements from text only, so anything a person types can never run as code. `U.tripTitle()` names a trip by its peaks and date. `U.star()` draws the key-event star. |
| `js/data.js` | Talks to the server, keeps a copy on the phone, and queues changes made offline (the "outbox"). |
| `js/demo-data.js` | Made-up hikers for DEMO mode and the tests. |
| `js/signin.js` | The email-code sign-in screen and the "someone already logged this trip, join it?" panel. |
| `js/app.js` | Start-up, the bottom row (Map, Trips, yellow +, Crew, Scoops; the + opens Plan / Log / Scoops), the header (no title on the four main screens), switching screens, bottom sheets and toasts. |
| `js/start.js` | One line that starts the app. It's a separate file because the security policy blocks inline scripts. |
| `js/screens/peaks.js` | A hiker's bagged peaks as photo cards (their Peaks page, #person/ID/peaks): last climbed and number of climbs; tap for the peak card. |
| `js/screens/crew.js` | Crew (the starting page): one tile per hiker, two columns, placeholder picture (colour + initial) until profile photos are added; tap to open their page. |
| `js/screens/person.js` | A hiker's page: trail name, count and Stats, with Peaks / Past trips / Badges buttons across the bottom (sub-pages; Badges = the board of 46 above the badges). |
| `js/screens/peakcard.js` | The one peak card, opened from Peaks, the Map and passports: photo filling the card, elevation, ascent, height rank, the hiker's climbs, crew who have it, the trips, add-your-own-photo buttons, credit in small print. |
| `js/screens/stats.js` | The STATS tab: counts and firsts, all worked out from logged climbs, plus a by-year bar, and the couple's shared goal for its two members. |
| `js/screens/trips.js` | The Trips screen (bottom row: every trip as a photo card, newest first), one trip as a card, and a hiker's Past trips list with Sort / filter. |
| `js/screens/log.js` | Log or edit a trip: peaks A to Z, who did which, star for a key event. The trip is named by its peaks and date. |
| `js/screens/plan.js` | Planner (button at the bottom of Crew): the best hike groups for whoever's going. |
| `js/screens/map.js` | The map: aerial photo or topo background, the chosen hiker's bagged peaks, key-event stars; trails, parking, lean-tos and campsites appear when zoomed in. |
| `js/screens/badges.js` | The BADGES tab on a hiker's page. |
| `js/screens/scoops.js` | Rate Stewart's flavors from 1 to 46: progress bar, one line per flavor, ADD A FLAVOR. |
| `apps-script/*.gs` | The server code. You copy it into the sheet's Apps Script editor (see SETUP). `Code.gs` handles requests. `Store.gs` reads and writes tabs. `Auth.gs` handles sign-in. `Check.gs` checks input. `Writes.gs` saves things (saveTrip, joinTrip, ...). `Photos.gs` saves crew photos to a private Drive folder. `Setup.gs` holds the one-time setup. |
| `tools/build-trails.py` | One-time script that made `data/trails.js` (steps written at the top). |
| `tools/build-profiles.py` | One-time script that made `data/profiles.js` from USGS elevation data. |
| `tests/rules-test.js` | Checks the counting rules. Run with `node tests/rules-test.js`. |
| `tests/server-test.js` | Runs the server code against a fake spreadsheet. |
| `tests/ui-test.js` | Clicks through every screen at three iPhone sizes and saves screenshots to `tests/screenshots/`. |
| `.claude/skills/impeccable/` | The Impeccable design skill (third-party, Apache 2.0, version 4.13.1, from github.com/pbakaus/impeccable), so every Claude session on this repo has `/impeccable`. Its engine is a program downloaded on first use and checked against fixed fingerprints (`scripts/engine-checksums.txt`). |
| `.impeccable/config.json` | Impeccable settings for this project. Telemetry is off. |
| `PRODUCT.md` | Who the app is for, what it must do, and the rules design work must keep (made with `/impeccable init`). Style choices listed there are current, not fixed. |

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
| 2026-12 | Home screen: progress bars instead of dots, sorted most peaks first | Owner wanted to compare progress; individual peaks live on each passport. |
| 2026-12 | Passport has three views (Stamps, Board, Patches), remembered per phone, and shows times climbed (×2, plus W for winter) | Owner asked for a tally and a small picture per peak. |
| 2026-12 | Peak pictures are drawn from real USGS elevation (one outline per peak, all on the same vertical scale) | Original artwork, so nothing is copied from the products the owner liked. |
| 2026-12 | Peak card photos only from Wikimedia, public domain or CC BY / CC BY-SA, credited on the card; peaks without one show their outline | Free to reuse with credit. Photos are saved on the phone the first time they're opened, not all at install. |
| 2026-12 | Crew photos replace the stock photo on your own passport card; shared with the crew through a private Drive folder in the owner's account (option A) | Owner's choice. You can add photos for yourself and anyone you log for. Photos never go in the repo. |
| 2026-12 | Photos skip the offline outbox and need signal | A photo is too big to keep in the phone's small outbox storage. |
| 2026-12 | Square corners on every button, field, card and sign, in every skin (only stamps, patches, pins and dots are round) | Owner: rounded buttons are a giveaway of an AI-made app. tests/ui-test.js checks it. |
| 2026-12 | Trail Marker skin: bagged = marker blue, winter = marker red, yellow for highlights | Owner asked for the modern trail-marker colors. |
| 2026-12 | No explainer notes on screens; any that stay are small print at the bottom | Owner: the design should explain itself. |
| 2026-12 | One look for everyone (`PB_CONFIG.SKIN`); LOOK button only in DEMO mode | Owner's choice for the final app. |
| 2026-12 | Bottom tabs: CREW, LOG, MAP, SCOOPS. Badges moved onto each hiker's page (PEAKS, STATS, BADGES, PAST TRIPS) | Owner's request. |
| 2026-12 | A trip's name is its peaks (tallest first) and date; no typed titles | Owner's request. Older typed titles are kept in the sheet but not shown. |
| 2026-12 | Key-event star: set by hand when logging, or found by the rules (first peak, 46th, ...) | Owner's request. |
| 2026-12 | Planner shows no difficulty; miles only when entered from AllTrails | Owner's request. |
| 2026-12 | Map shows only the chosen hiker's bagged peaks; trails, parking, lean-tos and campsites only once zoomed in; only trails on a route from a trailhead to a high peak | Owner: less clutter. Route rule is in `tools/build-trails.py`. DEC has no privy data, so privies aren't shown. Donaldson and Emmons show no trail (their herd paths aren't in state data). |
| 2026-12 | Scoops: "Rating: 32/46 Scoops"; tried but unscored shows ?/46 in red; never tried shows _/46 in grey | Owner's request. RATE LATER removed. |
| 2026-12 | Stock photo credit kept in small print at the bottom of the peak card | Creative Commons BY and BY-SA licenses require credit, so it can't be removed. |
| 2026-12 | tests/ui-test.js checks that every script is valid and that the service worker installs; the service worker downloads fresh files on each update | A typo in sw.js (Dec 2026) stopped phones from getting updates for two releases without any test noticing. |
| 2026-12 | Square corners softened from a rule to the current choice; the rule is "no rounded AI-app look" | Owner: square edges aren't the goal, avoiding the overused rounded corners of AI apps is. Style choices in PRODUCT.md are open to change. |
| 2026-12 | Impeccable design skill added to the repo, telemetry off | Owner wanted it in every session (cloud and computer). Telemetry off because the repo is public and the app holds crew data; the project's files are never sent either way, per the author. |
| 2026-12 | SAVE TRIP waits at most 8 s for the server, then moves on (the trip is already safe on the phone and keeps sending in the background). Each server request gives up after 30 s (photos: 2 min) | Design critique F1: on weak signal the button used to stay greyed out with no end, and one stuck request blocked the whole outbox. Resending is safe because every change has its own id. |
| 2026-12 | A new trip that isn't saved yet is kept on the phone (`pb.draft`) for up to 3 days, with a START OVER button. Editing an existing trip isn't kept | Design critique F3: switching tabs or iOS reloading the app wiped the form. Owner confirmed 3 days (Dec 2026). |
| 2026-12 | "N CHANGES NOT SENT YET · SEND NOW" strip under the header on every screen (replaces the note on Crew only) | Design critique F12: unsent trips were only visible on Crew. It is status, not an explainer. |
| 2026-12 | Log screen: picked peaks shown in one box at the top; hike groups show pressed (all picked) or half-pressed (some picked); single peaks in the A to Z list (shown by default, owner Dec 2026; can be hidden) or found by typing (old names like "South Dix" work); tan "some picked" colour OK'd by owner; SAVE stays pinned above the tab bar with any problem shown right above it; Log buttons 44 px tall | Design critique F2, F4, F14: the 67-button wall put SAVE 3.6 screens down on an iPhone SE, and group buttons never showed what they had picked. |
| 2026-12 | Polish pass: every button and chip at least 44 px tall (map zoom too); quiet text (small print, not-tried flavors, empty stamps, map legend) uses one solid colour `--quiet` (a mix of text and page colours, at least 5:1 in all 7 skins) instead of see-through text; links styled as buttons have no underline; the person page shows the name once (header) with the trail name below; the peak card photo is a full-strength band at the top | Design critique F7, F13, F16, F24, F25. The peak photos had also never loaded in Chrome: a relative `url()` inside a CSS variable is read relative to `css/`, so peakcard.js now passes the full address. |
| 2026-12 | Scoops: saving a rating keeps your place in the list, briefly highlights the row and shows a short "Flavor: 41/46" message; "Find a flavor" search; the Stewart's button after saving a trip opens `#scoops/<trip>`, which names the trip in the header and picks it for new ratings (otherwise today's trip if there is one) | Design critique F8, F10, F11. The "Rating: _/46 Scoops" wording (owner's earlier request) is unchanged. |
| 2026-12 | Default branch renamed to `main` (was `claude/gracious-galileo-i6r46l`); GitHub Pages serves `main`, root | Owner wanted a clearer repo. New work goes on a branch and merges into `main` by PR. |
| 2026-12 | The look is now the owner's Juice design ("juice" skin, default for everyone): dark, Roboto Light, orange accent, frosted panels, rounded corners. New Peaks home screen with photo cards; tabs are Map, Peaks, Crew, Scoops; Log moved to an orange + in the header; labels in sentence case | Owner chose "build it as-is" on Dec 8 2026 after being told it conflicts with the old no-glass / no-rounded rule. Kept from the app, not the Juice page: real peaks and crew (the page had sample Colorado peaks and made-up names), Wikimedia photos (the page's photos are hosted by Juice, license unknown), Roboto stored in the repo (the page loaded it from Google, which the security policy blocks), no fake phone status bar. Peak panel shows elevation and ascent only: per-peak miles and hours were left off because the owner earlier asked for no difficulty and AllTrails miles only on Plan. |
| 2026-12 | Map: peaks are small mountains (js/peakicon.js) in the ADK 46-R patch green #007A3D; winter peaks a lighter blue #3A9FD8 with a white W; a key event puts a star on its mountain (no separate star markers); names sit just right of the icon and hide when they'd cover another icon or name; trails light grey; lean-tos and campsites the chosen hiker stayed at turn orange (trip "Stayed at" matched to the DEC name; Log suggests DEC names). One peak card (js/screens/peakcard.js) for Peaks, Map and passports, with the photo filling the card. Photos added for Gray, Allen, Emmons, Donaldson, Sawteeth, Blake, Grace, Tabletop (licences checked on Commons) | Owner's requests, Dec 8 2026. Owner picked "Blue + W" from four winter options and asked for a lighter blue than the patch's #007E90 to stand apart from the green. Still no Commons photo of Redfield, Marshall, Phelps or Cliff themselves; those show the peak outline. |
| 2026-12 | Map: the key-event star now sits inside the mountain icon, overlapping its top right corner. All 46 peaks are drawn; ones the chosen hiker has not bagged are see-through light grey "ghost" mountains (#C9CCD1 at 55% opacity, names at full strength), sit under the coloured ones, and their names give way to bagged names when they would overlap | Owner request, Dec 8 2026 (the star used to sit beside the icon and read as a separate place). |
| 2026-12 | Map clean-up: ghost peaks smaller (20x17) and faded as one layer so overlaps don't darken; peak names white with a crisp 1px dark edge instead of a soft white glow; no map key; credit line 9px with no white box; zoom buttons see-through frosted | Owner requests, Dec 8 2026 (owner found the glow fuzzy and the key self-explanatory). Owner picked label style B (white, crisp dark edge) from options A/B/C. |
| 2026-12 | Map stars only the chosen hiker's own key events (first high peak, 46th, first winter peak, winter 46; Rules.personKeyEvents), on the exact peak. The peak card shows a "Key event" row saying what it was. A trip starred on the Log says whose key event it is ("Whose key event" chips, everyone who went picked to start; Trips tab column keyFor, person ids); only those hikers get the star. An older starred trip with no names counts for everyone on it | Owner request, Dec 8 2026; owner chose "let the star say whose it is" over leaving starred trips off the map or starring everyone on the trip. setupSheets now adds new columns to an existing tab. |
| 2026-12 | Main screens (Map, Peaks, Crew, Scoops) show no title: the bottom row already says where you are. The orange + moved to the middle of the bottom row and opens a menu: Plan a trip, Log a hike, Log some Stewart's Scoops. Map names share the width across the top (wrap to a second row before scrolling or cutting a name). The couple no longer has a page or a bar on Crew: their shared goal ("Together with ...", summer and winter) shows on each of their Stats tabs; who's a couple stays a one-time setting (Roster "team" column), no way to make couples in the app. Plan a trip left the Crew screen (it's in the + menu) | Owner requests, Dec 8 2026. The crew key-events list that was on the couple's page went with it; stars still show in trips lists, the map and peak cards. |
| 2026-12 | LOOK button removed (the #skins picker still works by address in DEMO mode). The four main screens have no header at all, just room for the phone's status bar, so each starts at the top. The Peaks name filter fits across like the Map's names (12px, wraps before it would scroll) | Owner, Dec 8 2026: happy with the Juice look and will ask for changes from here. |
| 2026-12 | ADK 46-R logo colours throughout (yellow #F8BA0F, green #047A3B, red #D21219, sampled from adk46er.org's logo): yellow replaces the Juice orange (dark text on it), green for bagged peaks, red for stayed-at lean-tos and campsites, star in the logo yellow. Peaks cards: dot in the map's green / winter blue, "Last climbed ... · N climbs" instead of names (names stay on the peak card). Main screens start 16px below the status bar to clear iOS's blur there | Owner requests, Dec 8 2026; colours saved as a design preference in PRODUCT.md and CLAUDE.md. Red for stayed sites is Claude's pick (orange was retired); owner to confirm. |
| 2026-12 | Crew is the starting page: one tile per hiker, two columns (placeholder colour + initial until the owner picks profile photos). Fun facts removed for now. Bottom row: Trips (every trip as a photo card) replaced Peaks. A hiker's page shows Stats, with Peaks / Past trips / Badges buttons across the bottom; Peaks (photo cards) moved there; Badges shows the board of 46 above the badges; stamps and patches views removed. Bagged peaks on the board are the logo green | Owner's layout, Dec 8 2026. The tile grid fits however many hikers are on the Roster (owner said 6 tiles). |
| 2026-12 | Crew page shows the app name "Peak Baggers" at the top; tiles stretch down to the bottom row; demo note removed. Scoops: each flavor button shows Stewart's own picture of it, zoomed in, linked from Stewart's image server (e2rvpv7nqoq.exactdn.com, allowed in the page's CSP) and never copied into this public repo; pictures stay in colour even for untried flavors (owner, Dec 9; untried still shows "_/46"); retired flavors get Stewart's own older picture where its media library has one, else the closest current flavor's picture as a stand-in (owner asked for a best guess, Dec 9); a lighter dark wash keeps the photos bright; a picture that fails to load leaves the plain button | Owner requests, Dec 8 2026. Owner's call on the Stewart's pictures (editorial product review, fair use). Owner keeps a backup copy outside the repo. Demo hikers' tiles show CC0 stock photos of hikers seen from behind (img/crew-demo/CREDITS.md) until real profile photos come from the owner's Drive. |
| 2026-12 | Round 12. Scoops: small cone beside each rating. Map: lean-tos and campsites the hiker stayed at are brown #8a4b16, the rest ghost grey. Trips tab and a hiker's Past trips are one list (js/screens/trips.js) with the same Sort / filter; each trip shows every peak name (wrapped), head icons for who went, and a star (key event) and snowflake (winter) at the top right. Trip card is the full peak-card size: nickname at the top (Trips `title` column; pun names in the demo, typed on the Log), peaks, dates, who went, where they stayed, notes, numbers, trip photos as the background (else the tallest peak's photo) and Add photos. Opened from a hiker's Past trips it shows only that hiker's notes and numbers. Crew tiles show trail names and "N/46 Peaks"; a long press opens Change picture. Peaks list: all 46 as flavour-style photo rows, not-yet peaks in greyscale, show and sort chips at the top. Badges are round trail patches with a small scene each | Owner requests, Dec 9 2026. Photos.gs accepts trip photos and profile pictures; the Apps Script must be redeployed when going live. iCloud: pick photos from the Shared Albums tab of the iPhone photo picker (no direct album link). |
| 2026-12 | 46-R patch (the owner's own SVG drawing) in the top right corner of a hiker's Crew tile once they have all 46. | Owner request, Dec 9 2026. |
| 2026-12 | Scoops: rows show "Crew rating: N/46 Scoops" (the crew average) with the bottom bar's Scoops icon after it; search bar removed. Scoop card: the flavor's picture behind; one block per crew member ("Ash's rating: _/46 Scoops", their review under it, the trip only if there is one, by its peaks and date); tap your own rating for a 0 to 46 slider (0 = no score yet, the sheet still stores 1 to 46). Crew: "Peak Baggers" logo in the National Park letters under a yellow ridge line, centred. Trips: new six-arm snowflake; date and marks sit on the photo with no shaded box, date bigger; key events listed on the trip button (only the hiker's own on Past trips). Head cut-outs: press and hold a Crew tile, "Add a head cut-out" takes a see-through PNG made with the iPhone's own cut-out; it floats with no circle wherever heads show | Owner requests, Dec 9 2026. Owner chose the iPhone cut-out over an in-app cut-out model. Photos.gs accepts PNG only for peak "head"; redeploy the Apps Script when going live. |
| 2026-12 | Scoops pictures load only as their rows come near the screen (about 250 KB on opening instead of 1.5 MB for all 68), and the phone opens its connection to Stewart's image server early. Still linked, nothing copied into the repo | Owner chose "shrink and cache the links" over copying (Dec 9 2026). Stewart's pictures are already only about 300 px wide, so there was no smaller version worth using; repeat visits rely on the browser's normal cache. |

## Before every push
```
node tests/rules-test.js     # must print ALL GOOD
node tests/server-test.js    # must print ALL GOOD
node tests/ui-test.js        # must print ALL GOOD; look at tests/screenshots/
```
