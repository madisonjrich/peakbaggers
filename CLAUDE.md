# PEAK BAGGERS: notes for Claude

This file is the hand-off. Read it fully before doing anything. It records every decision made so far.
THIS REPO MAY BECOME PUBLIC. Never commit personal data: no names of the crew, no emails, no trip notes,
no dates of their hikes, no copy of the spreadsheet. All of that lives only in the private Google Sheet.

## What the app is
A phone-first web app for a crew of 7 friends to share one log of Adirondack 46 High Peaks hikes and
Stewart's hard ice cream ratings. Replaces/extends the owner's Google Sheet "ADK 46ers".
- Pages: Progress (fun per-person graphic), Log a hike, Map, Achievements, Ice Cream, Crew/profile.
- Each person fills in their own trail name (profile field, set by them, not by Claude).
- "Did you know?" facts about the high peaks and 46er culture, each one sourced. (Off screen since Dec 8 2026: owner will find a new place for them; data/facts.js is kept.)
- MUST NOT look AI-generated (one crew member is AI-skeptical): no purple gradients, no sparkle emoji, no generic
  hero copy, no "Elevate your journey" phrasing. Exception (owner, Dec 8 2026): the look is now the owner's Juice
  design as-is (css/juice.css: dark, Roboto, orange, frosted glass, rounded corners), chosen knowing it breaks
  the old no-glass / no-rounded rule. Change it only with the owner's OK. The Juice original: project files juice/.

## About the owner
- Civil engineer, beginner at coding. Explain plainly and define new terms; say where things are, with a link. Engineering analogies only now and then, not by default (owner, Dec 14 2026).
- Accuracy is critical. Don't guess; say when unsure; cite sources for facts shown in the app.
- Ask the owner about things humans judge better: feel on the real iPhone, taste, what actually happened on a hike.

## Architecture, data model, build order
See PLAN.md (Rev 1, reviewed by two independent agents). It supersedes earlier notes here.
Key points: Google Sheet stays the private master record behind an Apps Script web app; sign-in by emailed
one-time code + 90-day revocable session (Google Sign-In was dropped: unreliable in iPhone home-screen apps;
pending owner OK); one climb = one row (Climbs tab); public data (peaks, groups, facts, Stewart's list) lives in
the repo; js/data.js is the only backend door so Option C stays possible; no paid plan required long term.

## Rules
- Winter 46: Dec 21 through Mar 21 inclusive, fixed calendar dates. Verified Dec 2026 on the club's own site:
  https://adk46er.org/faqs/ : "climbed all 46 high peaks of the Adirondacks during the winter season
  (December 21 to March 21 inclusive)". Same wording on https://adk46er.org/how-to-join/ .
  Winter climbs also count toward the regular 46 (faqs page). Winter finishers get a "W" after their number.
- Repeat climbs count as climbs but a peak counts once toward a 46.
- Personal peak ratings: OFF for now.
- "Future Trips" tab in the sheet is scrap notes: ignore it.

## Working rules
- Keep files small and single-purpose, plain-English comments, tell the owner if a file passes ~300 lines.
- Keep README.md's file map and decisions log current with every change.
- Values typed by users are always escaped (textContent / escapeHTML), never inserted as raw HTML.
- Test at iPhone size with Playwright before saying something works.
- Map: Leaflet. Default background is the USGS topo map (owner, Dec 11 2026; aerial and OpenTopoMap are in the layer menu; all public domain except OpenTopoMap CC-BY-SA); trails/parking/lean-tos are NY DEC data in data/trails.js (rebuild with tools/build-trails.py). Show attribution.
- Corners: the Juice look is rounded on purpose (owner, Dec 8 2026). The older square-cornered skins were removed Dec 11 2026.
- Version number (owner, Dec 26 2026): every change raises `CACHE` in sw.js and `PB_VERSION` in js/update.js together, and a reply that says something is on the test app gives the number.
- Labels are written in sentence case ("Save trip"), shown as written.
- One look: css/juice.css holds every colour/font variable and the Juice shapes (skins and the #skins picker removed Dec 11 2026).
- Clean-ups that must not change the look: run `node tests/look-test.js save` on the old code, then `node tests/look-test.js`
  after (50 pixel-exact screenshots). Rare 1-level pixel noise on the + menu's frosted panel is rendering noise, not a change.
- Types: JSDoc + `npx tsc` (strict), no build step (owner's choice Dec 11 2026, over TypeScript files). Data model in
  types/model.d.ts. Every file in tsconfig.json is checked strictly (checkJs); keep `npx tsc` clean, and add new files to that list.
- Hidden rules and open problems found by tests: tests/INVARIANTS.md. `npm test` runs all tests (property tests need `npm install`).
- Blur area (owner, Dec 10 2026, a standing rule): no text or buttons in the iPhone's blur under the status bar. At rest,
  text and controls start at least env(safe-area-inset-top) + 16px from the top. Backgrounds, photos and the map may
  run up into that area (the map does: its header takes no room). The bottom row sits as low as the home bar allows (padding = env(safe-area-inset-bottom)).
  Check every new or changed screen for this (tests/ui-test.js checks it at iPhone size).
- 46er patches (the round 46-R patch, the winter rocker, any drawing of them) never go in the repo (owner, Dec 10 2026).
  They live in the owner's Drive and reach the app through the server's getPatch (Script Properties PATCH_46R,
  PATCH_WINTER, and PATCH_PEAKS_FOLDER for each peak's own patch on its peak card, owner Dec 11 2026; those are store
  photos, never commit them or their URLs). For local screenshots only, copies can sit in img/private/ (git-ignored).
- No explainer notes on screens (owner: design should be obvious). If one must stay, put it in `.fine` small print at the bottom.
- Colours: the ADK 46-R logo set (owner's design preference, Dec 8 2026; details in PRODUCT.md "Colours"):
  yellow #F8BA0F = accent (replaced orange; dark text on it), green #047A3B = bagged, stayed-at lean-tos/campsites brown #8a4b16 (others ghost grey; red #D21219 spare),
  winter blue #3A9FD8; map trails a hiker has used light green #8EE0A8, others ghost grey (owner, Dec 9 2026; js/trailuse.js). Pick new colours from this set first.
- Map peak icons: js/peakicon.js (green #047A3B from the ADK 46-R logo; winter = lighter blue #3A9FD8 + W; not yet bagged = smaller see-through "ghost" light grey #C9CCD1, faded as one pane (.leaflet-ghosts-pane, 55%) so overlaps don't darken; names full strength, white with a crisp dark edge; no map key; key-event star sits inside the icon at the top right and marks only the chosen hiker's own milestones and the Log-starred trips that name them (trip.keyFor; Rules.personKeyEvents), shown on the peak card too, owner Dec 8 2026). One peak card (js/screens/peakcard.js) is used everywhere a peak opens.
- Camera view (owner, Dec 26 2026; js/sight.js): names the 46 over the live camera picture. Must keep working with no signal (everything in sw.js FILES). webkitCompassHeading is MAGNETIC north; js/sightmath.js turns it to true north. Never send the picture or the GPS spot anywhere.
- Trips show a nickname (Trips `title` column, typed on the Log; owner Dec 9 2026) or else their peaks + date (U.tripTitle). Key events get a star.
- Peak art: js/peakart.js draws from data/profiles.js (USGS 3DEP). Peak photos: data/photos.js + img/peaks/, Wikimedia only, public domain / CC BY / CC BY-SA, credited on the card. Never add a photo without checking its license.
- Stewart's flavor pictures (data/flavor-photos.js) are LINKED from Stewart's image server, never copied into the repo (owner, Dec 8 2026).
- Crew 3D (owner, Dec 26 2026): the figures, their scene list, placed photos and their spots live only in the owner's Drive folder "Crew 3D"; the code that draws them is public, so never put a name, date, spot or clothing label in it.
- Crew photos (js/photos.js + apps-script/Photos.gs) live in the owner's Drive, never in the repo. Head cut-outs (peak "head") are see-through PNGs made with the iPhone's own cut-out; everything else is JPEG. getPhoto only serves files listed on the Photos tab.
- Design skill: `/impeccable` lives in .claude/skills/impeccable (third-party; don't edit its files, update by copying a newer release). Keep telemetry off in .impeccable/config.json. Its advice never overrides the owner's rule against an AI-made look. The current style choices (Juice look, no explainers) are open to change, but only with the owner's OK.
- Test site (owner, Dec 26 2026; docs/TEST-SITE.md): new features go on the test app for the owner to try before they are merged to `main`.
  Never point the test address at the live server, and never put `css/testsite.css` or `icons/test/` in the crew's app.
