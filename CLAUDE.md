# PEAK BAGGERS: notes for Claude

This file is the hand-off. Read it fully before doing anything. It records every decision made so far.
THIS REPO MAY BECOME PUBLIC. Never commit personal data: no names of the crew, no emails, no trip notes,
no dates of their hikes, no copy of the spreadsheet. All of that lives only in the private Google Sheet.

## What the app is
A phone-first web app for a crew of 7 friends to share one log of Adirondack 46 High Peaks hikes and
Stewart's hard ice cream ratings. Replaces/extends the owner's Google Sheet "ADK 46ers".
- Pages: Progress (fun per-person graphic), Log a hike, Map, Achievements, Ice Cream, Crew/profile.
- Each person fills in their own trail name (profile field, set by them, not by Claude).
- "Did you know?" facts about the high peaks and 46er culture, each one sourced.
- Fun look, Adirondack-inspired. MUST NOT look AI-generated (one crew member is AI-skeptical): no purple
  gradients, no glassmorphism, no sparkle emoji, no generic hero copy, no "Elevate your journey" phrasing.

## About the owner
- Civil engineer, beginner at coding. Explain plainly, define new terms, use drawings/specs/revisions analogies.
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
- Map: Leaflet. Default background is USGS aerial imagery (public domain); trails/parking/lean-tos are NY DEC data in data/trails.js (rebuild with tools/build-trails.py). Show attribution.
- NO ROUNDED CORNERS on buttons, fields, cards, signs or sheets (owner: reads as an AI-made app). Keep --radius: 0.
  One exception the owner chose: the "glass" skin (css/skins/glass.css, their Juice design) is rounded with frosted glass.
- Glass is the default look (PB_CONFIG.SKIN): real peak photos behind screens and crew cards (js/backdrop.js), frosted panels over them.
  Any screen showing a stock photo must credit it (Backdrop.credit / the peak card credit).
- Skins: css/skins/*.css change only variables; list in js/skins.js. Everyone gets PB_CONFIG.SKIN; the LOOK picker is DEMO-only. Test every skin (tests/ui-test.js does).
- No explainer notes on screens (owner: design should be obvious). If one must stay, put it in `.fine` small print at the bottom.
- Trips are named by their peaks + date (U.tripTitle); no typed titles. Key events get a star.
- Peak art: js/peakart.js draws from data/profiles.js (USGS 3DEP). Peak photos: data/photos.js + img/peaks/, Wikimedia only, public domain / CC BY / CC BY-SA, credited on the card. Never add a photo without checking its license.
- Crew photos (js/photos.js + apps-script/Photos.gs) live in the owner's Drive, never in the repo. getPhoto only serves files listed on the Photos tab.
- Design skill: `/impeccable` lives in .claude/skills/impeccable (third-party; don't edit its files, update by copying a newer release). Keep telemetry off in .impeccable/config.json. Its advice never overrides the owner's style rules above (Adirondack look, square corners, no explainers).
