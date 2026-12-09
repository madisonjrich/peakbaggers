# Peak Baggers: build plan (Rev 1)

Read CLAUDE.md first. No personal data in this repo, ever (no names, emails, notes, hike dates).
Rev 0 was reviewed by two independent agents (technical/security and product/usability). Section 11 lists
what changed and why.

## 0. Goal and success test
A phone-first web app where the crew each sign in, log hikes and ice cream into one shared record, and see
progress, a map, achievements and a trip planner. Done means:
1. Each crew member can sign in on their own iPhone home-screen app and stays signed in for weeks.
   Anyone not on the roster sees only the sign-in screen.
2. All climbs from the existing sheet are in the app, reviewed by the owner, and per-person totals match the
   sheet (after one formula fix).
3. Logging a hike for several people takes under a minute and works with no signal (queued, sent later).
4. The owner can open the Google Sheet and read or fix any record by hand.

## 1. Architecture (Option A)
```
 iPhone (home-screen web app)                    Google (owner's account)
 ┌───────────────────────────────┐   HTTPS     ┌──────────────────────────────────┐
 │ GitHub Pages: HTML/CSS/JS     │──POST──────▶│ Apps Script web app              │
 │  public data: peaks, groups,  │ text/plain  │  1. check session token          │
 │  facts, Stewart's list (JS)   │  JSON body  │  2. check Roster every call      │
 │  js/data.js = only door       │◀──JSON──────│  3. validate, lock, read/write   │
 │  cache + outbox (offline)     │  {ok,error} │  ┌ Google Sheet (private) ────┐  │
 └───────────────────────────────┘             │  │ Roster Sessions Trips      │  │
                                               │  │ Climbs Notes Ratings ...   │  │
                                               └──┴────────────────────────────┴──┘
```
- Front end: plain HTML/CSS/JS, no build step, GitHub Pages. Leaflet and fonts vendored (no CDN at run time
  except map tiles). Content-Security-Policy meta tag limits scripts to our own files.
- **Public, non-personal data lives in the repo as JS files** (reviewable, works offline): 46 peaks with
  verified coordinates, hike groups, sourced facts, Stewart's seed flavor list.
- **Private data lives in the sheet** (roster, trips, climbs, notes, ratings, crew-added flavors).
- `js/data.js` is the only file that talks to the backend. Moving to Option C later = rewrite this file plus a
  one-time export.

### Sign-in (changed after review: Google Sign-In does not reliably work in iPhone home-screen apps)
Google's own docs list Safari as unsupported for One Tap and require redirect mode on iOS, which needs a
server page GitHub Pages can't provide; the 1-hour Google token would also expire before a trailhead outbox
syncs. So:
- **Primary: emailed one-time code.** Type your email -> Apps Script checks the Roster -> emails a 6-digit code
  (MailApp) -> type the code -> app receives a **session token** good for 90 days.
  - Code expires in 10 min, 5 wrong tries locks it, codes stored hashed.
  - No Google account needed for crew members; no Google Cloud OAuth setup for the owner.
- Session tokens: random, stored **hashed** in a Sessions tab (person_id, token_hash, created, last_used,
  device label). Owner revokes a device by deleting its row. Roster is re-checked on every call, so removing a
  person from Roster locks them out at once.
- Step 1 of the build is a **sign-in spike on the owner's real iPhone** before anything else depends on it.

### Server rules (api.gs), enforced on the server, not just hidden in the UI
- Reject any request without a token before doing any work (protects quotas from strangers).
- The acting person comes from the session, never from the request body.
- Fixed list of allowed actions; setup/import functions are not reachable from the web.
- Validate: ids exist, score is a whole number 0-46 (0 allowed since Dec 9 2026), text length caps, dates are `YYYY`, `YYYY-MM` or
  `YYYY-MM-DD` strings.
- Everything written to the sheet is text: data columns formatted as plain text (`@`), and any value starting
  with `= + - @` is prefixed with `'` so a note can never become a formula.
- `doPost` is wrapped in try/catch and always returns JSON `{ok, data | error}` (an uncaught error would return an
  HTML page the browser can't read).
- One script lock around every write; the "already have this id?" check happens inside the lock; rows found by id
  and columns by header name (the owner may sort or edit the sheet by hand).
- "Read all" returns no emails.
- The validation/permission logic is written as pure functions so Node tests cover it.

## 2. Data model (new tabs; the old tabs stay untouched as an archive)
One climb = one row. Ids are text, made on the phone with `crypto.randomUUID()`, never reused.

| Tab | Columns |
|---|---|
| Roster | person_id, email, display_name, trail_name, color, team (e.g. "couple"), hiker (Y/N), goals (first46, winter46, team46, teamwinter46), finishing_peak_id, club_number (e.g. 1234 or 1234W) |
| Sessions | session_id, person_id, token_hash, created, last_used, device |
| Codes | email, code_hash, expires, tries |
| Trips | trip_id, start_date, end_date, date_precision (day/month/year/unknown), title, stayed_at, key_event (Y/N), key_event_label, created_by, updated_by, updated_at, deleted |
| Climbs | climb_id, trip_id, person_id, peak_id, date, date_precision, deleted |
| Notes | note_id, trip_id, person_id, text, updated_at, deleted |
| Ratings | rating_id, flavor_id, person_id, score (0-46 or blank = not scored), trip_id, date, note, updated_at, deleted |
| Flavors | flavor_id, name, brand, added_by, added_at (crew additions only; Stewart's list is in the repo) |
| Meta | schema_version |

Rules (pure functions in `js/rules.js`, unit-tested):
- A peak counts once toward a 46; repeats count as climbs. A climb's own date decides its season, so a 2-day
  trip across Dec 20/21 is handled per climb, and someone who turns back before the second peak simply has no
  climb row for it.
- **Winter** = Dec 21 through Mar 21 inclusive (club rule, verified on adk46er.org/faqs). Month-only Jan/Feb =
  winter; month-only Dec/Mar = "season unknown" (not counted until the day is set); year-only/unknown never.
- Dates are strings end to end; never `new Date("YYYY-MM-DD")` (it parses as UTC and shifts a day in New York).
- **Team 46** = peaks where every team member has a climb on the same trip. **Team winter 46** = same, in winter.
- Ratings: latest rating per person per flavor counts; unscored ones are excluded from averages.
- Edits: anyone on a trip may edit its shared details (wrong date entered for 4 people can be fixed by any of
  them); notes and ratings only by their author; last write wins by `updated_at`; soft delete only.

## 3. Migration (simplified after review: no parser in Apps Script)
1. Owner exports the List and Ice Cream tabs (or Claude reads them as now) into a local folder that is never
   committed.
2. Claude converts them once into Import Review rows (trips + climbs + notes), merging climbs by several people
   on the same date and peak group into one trip, and flagging only what is uncertain (conflicting dates like
   two dates for one hike, "?" dates, counts that don't match the notes).
3. Owner pastes the rows into an Import Review tab, fixes only the flagged rows, then a small one-time
   `commit()` copies them into Trips/Climbs/Notes and checks per-person totals against the List tab.
   The one-time script is deleted afterwards.
4. Unknown dates are allowed (`date_precision = unknown`), so nothing has to be chased before launch.
5. The 5 existing ice cream notes become Ratings with no score, linked to their trips.

## 4. Screens (bottom tab bar: Crew, Log, Map, Badges, Scoops; 44 pt touch targets)
- **Crew (home):** progress graphic in the chosen design; crew total; one sourced fact; a big
  "Plan a trip" button. Finishers see their active tracks (winter, team, team winter) instead of a full 46/46.
  Club number shown as "#1234W" if entered. Tap a person -> their page (trips, peaks, own trail name editable).
- **Log:** date defaults to today ("I only know the month" link for old hikes), peak search + hike-group chips
  (tap "Cliff and Redfield" to select both), "usual crew" chips, my note, star as key event. On sync, if a trip
  with the same date and overlapping peaks exists, the app asks "Someone already logged this. Join their trip?"
  After saving: "Stewart's on the way home?" link to Scoops.
- **Plan:** pick who's going (date decides season). Groups over anyone's chosen difficulty or miles cap, and
  anyone's saved finishing peak, are dropped. Ranked by, in order: (1) most first-46 people who get at least one
  new peak, (2) total new first-46 peaks, (3) winter-46 needs (in winter) plus team needs (if both of the couple
  are going), (4) fewer miles. Each card says "new for: Hiker A (2), Hiker B (1)" and why it ranked there.
- **Map:** Leaflet + OpenTopoMap (attribution shown). Pins colored for the signed-in person (done, winter,
  not yet); key-event markers open a card built with DOM text nodes (never HTML strings, Leaflet popups accept
  HTML). Auto key events: someone's first peak, a finishing peak, first winter peak, team milestones, plus
  starred trips. Key-event labels quote the crew's own note text.
- **Badges:** about 15, locked ones shown with progress ("3/4"). Candidates grounded in 46er culture: Under
  4,000 (Blake, Cliff, Nye, Couchsachraga), trailless peaks, Great Range in one trip, Halfway (23), Marcy,
  Grace Peak, winter "Rocker" (named for the Winter 46-R rocker patch), couple team peaks, Scoop and Summit
  (rating on a hike day), 46 out of 46 (a perfect flavor score). **The owner renames/approves every badge
  before launch** (keeps the copy human).
- **Scoops:** Stewart's checklist ("list may be missing flavors", one tap to add), my score 1 to 46, crew
  average, link to a trip, "rate your last trip's scoop" card, untried filter.
- **Sign-in:** the only screen a non-member sees. No names, no data.

## 5. Look and feel
Owner picks A/B/C (or a mix). Ban list from research applies (no purple gradients, frosted glass, emoji icons,
hero sections, generic copy, em dashes in UI text). Facts: short, plain, source shown. Fits 375-430 px wide.

## 6. Offline
- Service worker caches the app shell + vendored files; cache version bumped every release.
- Last data cached locally; app opens with no signal ("as of" label).
- **Outbox** holds new and edited trips, climbs, notes and ratings, tagged with the signed-in person, with a
  visible "not sent yet" list. Sends when online with the current session. Each item has its own id so a retry
  can't duplicate (checked inside the server lock). Sign-out warns about unsent items, then clears outbox and
  cache.

## 7. Files (one job each, under ~300 lines)
```
index.html, manifest.json, sw.js
css/base.css, css/theme.css
js/app.js           start-up, tabs        js/auth.js      email code + session
js/data.js          only backend door, cache, outbox
js/rules.js         counts, winter, team, badges, planner (pure, tested)
js/util.js          escapeHTML, date strings
js/screens/crew.js log.js plan.js map.js badges.js scoops.js person.js
data/peaks.js groups.js facts.js flavors.js   public data, sourced
js/demo-data.js     FAKE people and trips for tests/demo mode
vendor/leaflet/, fonts/
apps-script/api.gs  auth.gs  rules.gs (validation)  setup.gs
tests/rules-test.js tests/server-test.js tests/ui-test.js (Playwright, iPhone size, demo mode)
docs/SETUP.md       owner's steps (incl. "Manage deployments > New version" after every change)
README.md           file map + decisions log
```

## 8. Build order (owner sees something real early; tests grow with each step)
1. **Sign-in spike:** minimal page + Apps Script with email code and session token, on the owner's iPhone
   home-screen app. Owner does the Apps Script deploy using SETUP.md.
2. **Crew screen** in the chosen design on fake demo data, then on real data via "read all".
3. **Migration** (section 3) so Crew shows real counts. Owner reviews flags.
4. **Log** with outbox and duplicate-trip check.
5. **Scoops.**
6. **Map.**
7. **Badges**, then **Plan.**
8. **Adversarial agent** tries to break it: formula injection, XSS in notes/names/map cards, forged or expired
   sessions, non-roster email, brute-forcing codes, editing someone else's note, duplicate/offline syncs,
   Dec 20/21 and Mar 21/22 dates, huge inputs, small/large screens. Fix findings, re-test.
9. Owner real-phone test with the crew; skeptical friend's verdict.

## 9. Cut from the first draft (later, if wanted)
Editable planner weights, personal peak ratings, view/overall scores in the UI, a general Teams tab, map
person filter, in-app install guide (owner tells the crew), Facts tab in the sheet.

## 10. Owner (human) tasks
Pick design; baby hiker details; repo public vs private; fix one hiker's sheet formulas; deploy Apps Script with SETUP.md;
add roster emails; review flagged import rows; approve badge names and key-event list; check map pins;
real-iPhone test.

## 11. What changed from Rev 0 after review
| Finding (reviewer) | Change |
|---|---|
| Google Sign-In unreliable in iPhone home-screen apps; 1-hour token breaks offline outbox (both) | Emailed one-time code + 90-day revocable session; sign-in spike is step 1 |
| Typed text can become a sheet formula; dates get mangled (technical) | Plain-text columns, `'` prefix, dates as strings, tests |
| Permissions only in the UI (technical) | Server-side checks, person from session, action allow-list |
| Comma lists in one cell; partial days; multi-day trips (both) | Climbs tab: one climb = one row with its own date |
| Two people log the same hike offline (product) | Server duplicate-trip check + "join his trip?" |
| Team winter 46, finishers' graphic, club number missing (product) | Added |
| One hike_group per peak is wrong; planner favors big groups (product) | Hike groups as their own list; lexicographic planner with caps and finishing peak |
| Free-text parser in Apps Script too hard for a beginner (both) | Claude converts once locally; owner reviews only flagged rows |
| Owner waits until step 7 to see anything (product) | Reordered: spike, Crew, migration, then features |
| Public data in the sheet (both) | Peaks, groups, facts, Stewart's list moved to repo files |
| Leaflet popups take HTML (technical) | Cards built from text nodes; CSP |
| Outbox only covered new records (technical) | Edits, notes, ratings included; tied to person; cleared on sign-out |

Disagreement between reviewers: who may edit a trip (creator-only vs anyone on it). Chosen: anyone on the
trip, because a wrong shared date must be fixable; soft delete and `updated_by` keep it recoverable.
