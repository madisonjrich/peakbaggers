# Product

<!-- impeccable:product-schema 1 -->

Written with `/impeccable init` (Dec 2026) from the owner's answers plus CLAUDE.md, PLAN.md and README.md.
This repo is public: no crew names, emails, notes or hike dates go in this file.

## Platform

web

## Users
One private crew of 7 friends working on the Adirondack 46 High Peaks, and only them (confirmed by the owner).
The app is not meant for other groups, so crew-specific things (Stewart's, the crew's team goals) are core features,
not options. Each person signs in on their own iPhone, from a home-screen web app.

Jobs: log the hike they just did (for themselves and whoever was with them), see where everyone stands toward the
46 and the winter 46, look back at past trips, rate the Stewart's hard ice cream they ate on the way home, and pick
the next hike.

## Product Purpose
One shared log for the crew that replaces and extends the owner's Google Sheet. Success: every crew member can sign
in and stay signed in for weeks, logging a trip for several people takes under a minute, it works with no signal,
and per-person totals match the sheet. The owner can still open the sheet and fix any record by hand.

## Positioning
Built for this one crew's own record: their climbs, their key events, their trail names, their ice cream scores,
counted by the 46ers' real rules. It is a private shared logbook, not a social network or a general hiking app.

## Operating Context
- Used mostly after the trip: in the car or at the rental/Airbnb that evening (owner). Signal can be weak, so
  changes queue offline and send later.
- Also used later to look back at trips and compare progress.
- iPhone screen widths 375 to 430 px; home-screen app (no browser bar).
- The private Google Sheet is the master record; the app talks to it through an Apps Script web app.
- Rituals the app follows: the 46er count (a peak counts once; repeats are still climbs), the winter 46,
  the 46er club number (with "W" for winter finishers), Stewart's on the way home.

## Capabilities and Constraints
- Screens: Peaks (home: photo card per bagged peak, crew filter chips), Crew (progress per hiker), hiker page
  (Peaks, Stats, Badges, Past trips), Log, Map, Scoops, Planner. Bottom row: Map, Peaks, yellow +, Crew, Scoops; the +
  opens Plan a trip / Log a hike / Log some Stewart's Scoops. Main screens have no header (owner, Dec 8 2026).
- Winter = Dec 21 through Mar 21 inclusive, fixed dates (adk46er.org/faqs). Winter climbs also count toward the 46.
- Trips are named by their peaks and date; no typed titles. Key events carry a star.
- Ice cream scored 1 to 46, or blank to score later. Personal peak ratings are off.
- Sign-in: emailed one-time code, 90-day revocable session, Roster allowlist. Non-members see only sign-in.
- Plain HTML/CSS/JS, no build step, GitHub Pages, strict Content Security Policy (own files only).
- Anything a person types is escaped, never inserted as HTML.
- Facts shown in the app carry a source. Peak photos: Wikimedia public domain / CC BY / CC BY-SA only, credited.
  Crew photos stay in the owner's Drive, never in the repo.
- No paid plan required long term.

## Brand Commitments
- Must not read as AI-generated (firm rule, confirmed by the owner Dec 2026): one crew member is skeptical of AI.
  Generic marketing copy, "elevate your journey" phrasing, purple gradients, sparkle emoji are out.
- Exception chosen by the owner (Dec 8 2026): the app now uses the owner's Juice design as-is ("juice" skin): dark
  ground, Roboto Light, one accent colour (now the ADK yellow, see Colours), frosted-glass panels and rounded corners (7 to 18 px). The owner was told
  this goes against the earlier "no frosted glass, no soft rounded corners" line and chose it anyway. Don't remove
  the glass or rounding without the owner's OK; don't add more AI-look features beyond the Juice page either.
- **Colours (owner's design preference, Dec 8 2026): use the ADK 46-R logo colours throughout.** Sampled from
  https://adk46er.org/wp-content/uploads/2021/04/logo.png : yellow #F8BA0F, green #047A3B, red #D21219.
  Yellow is the app's accent (it replaced the Juice orange: + button, bars, counts, selected chips, key-event star);
  dark text goes on yellow. Green = bagged peak (map mountains, Peaks card dot). Lean-tos and campsites the hiker stayed at
  are brown #8a4b16 on the map and the rest ghost grey (owner, Dec 9 2026; red #D21219 is no longer used for them). Winter keeps the lighter blue #3A9FD8 (owner's pick, from the Winter 46-R patch, lightened).
  Any new colour should come from this set first.
- Voice: plain and dry, nothing that sounds like marketing. (Default; the owner has not set a voice.)
- Current style choices, which the owner says are **not fixed** and can be revisited: the Juice look for everyone
  (Dec 8 2026; sentence-case labels, photo cards on the Peaks home screen), no explainer notes on screens, the seven
  older skins (trailhead and six others, square corners, capitals) kept for trying in DEMO mode, peak art drawn
  from USGS elevation data.
- Each person sets their own trail name.

## Evidence on Hand
- data/peaks.js (46 peaks, sourced), data/groups.js, data/facts.js (each fact has a source link),
  data/flavors.js (Stewart's list), data/profiles.js (USGS 3DEP), data/photos.js + img/peaks/ (credited),
  data/trails.js (NY DEC).
- js/demo-data.js holds made-up hikers for DEMO mode and tests. Real crew data lives only in the private sheet.
- Badge names and the key-event list are not yet approved by the owner. Don't invent crew stories or quotes.

## Product Principles
1. The crew's record has to be right: real 46er rules, sourced facts, nothing invented.
2. Logging after a long day has to be quick and survive no signal.
3. Private by default: personal data never leaves the sheet and the owner's Drive.
4. It should feel made by the crew for the crew, not like an app template.

## Accessibility & Inclusion
No specific needs known in the crew (owner, Dec 2026). Keep 44 pt touch targets.
