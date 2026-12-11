# Hidden rules in the code, and how each one is checked

An "invariant" is a rule the code quietly depends on, such as "a 46 count is never over 46".
Nothing in the code says these rules out loud, so a later change could break one without anyone noticing.
This file lists them (Dec 11 2026) and says how strongly each one is checked:

- **Proved (every case).** The possible inputs are few enough that the test checks all of them. For example, it checks every calendar day from 1900 to 2100. Within that range this is a proof, not a sample.
- **Property test (random cases).** `tests/property-test.js` makes up hundreds or thousands of cases with fast-check. When one fails, fast-check shrinks it to the smallest case that still fails. This is strong evidence but not a proof.
- **Type checked.** The strict type checker (`npx tsc`) refuses code that breaks the rule. It covers every app and data file (since Dec 11 2026).
- **Not checked.** The rule is written down here, but nothing enforces it yet.

Run everything with `npm test` (needs `npm install` once). Run `npx tsc` for the types.

## Proved for every case

| # | Rule | Where |
|---|---|---|
| 1 | The winter rule matches the 46er club's "Dec 21 to Mar 21 inclusive" for every day 1900-2100. The test spells the rule a different way (comparing month-day text), so the code isn't just checking itself. | property-test.js |
| 2 | A month-only date ("2021-03") counts as winter only if every day of that month is winter, as not winter only if no day is, and as unknown otherwise. Checked for every month 1900-2100. | property-test.js |
| 3 | Every day 1900-2100 typed 5 common ways (2026-09-12, 9/12/2026, Sep 12 2026, 12 September 2026, September 12th, 2026) reads back as that day. | property-test.js |
| 4 | Every date the phone reads, the server accepts. A typed date never passes on the phone and then gets refused later. | property-test.js (all days, plus 3,000 random texts) |
| 4b | The phone and the server agree on which stored texts are dates: every 4-digit year, and every year 1800-2199 with every month 00-99 and day 00-99 (about 4 million texts). | property-test.js |

## Checked with random cases

| # | Rule | Guards against |
|---|---|---|
| 5 | A person's 46 count is the number of different peaks among climbs that count (the climb isn't deleted, and neither is its trip). It is never over 46. | counting mistakes |
| 6 | Winter peaks are a subset of bagged peaks, and the winter count is never more than the 46 count. | |
| 7 | A repeat climb adds a climb but never adds to the 46 count (CLAUDE.md rule). | |
| 8 | Counts don't depend on the order rows come back from the sheet. | phones disagreeing |
| 9 | Couple (team) peaks are peaks both people bagged, and team winter peaks are team peaks. | |
| 10 | Every trip-planner suggestion gives someone a new peak, never includes a peak someone is saving for last, and comes in the stated order. | |
| 11 | A flavor's crew score is the same whatever the row order, stays between 0 and 46, and counts one vote per person. | phones disagreeing |
| 12 | Any typed text is stored so the sheet can't run it as a formula, and it reads back exactly as typed. | spreadsheet formula injection (PLAN.md) |
| 13 | Sending any change two or three times has the same result as sending it once. | resends after a lost answer on weak signal |
| 14 | With connections randomly dropping before or after the server answers, what the phone shows after a change matches what it shows after the next download. | saves that hung or vanished (Dec 8 2026 critique F1) |
| 15 | Any address after `#` shows a screen. | the blank page at `#constructor` |
| 16 | Any typed text shows as plain text and never as page code. | HTML injection in notes |
| 17 | An app update keeps the peak photos already on the phone (ui-test.js). | updates wiping about 4 MB of photos (fixed Dec 11 2026) |

## Type checked (every app and data file)

| # | Rule |
|---|---|
| 18 | Each kind of change in the outbox (`saveTrip`, `joinTrip`...) carries the payload shape for that kind. See `Change` in types/model.d.ts. |
| 19 | A planned trip (status "plan") and a logged trip are different kinds. Code may only use plan fields after checking `status === "plan"` (`U.isPlan`). This check exposed one place where a starred plan would have counted as a key event. Plans can't be starred today, so nothing changed for users. |
| 20 | Every function says what it takes and gives back, with no silent `any`. The only deliberate `any` is the map library (Leaflet), which has no types here. |
| 21 | Every screen returns the same shape (header, page, optional dock and after-draw step: `View` in types/model.d.ts). |
| 22 | Every data file says what its table holds (peaks, groups, trails, photos...), so a typo in a column name is caught. |

Typing the last 17 files (Dec 11 2026) found no user-visible bugs. It did find dead or loose spots, now tidied: the plan screen sent a `status` that both the phone and the server overwrite, the patch picture was passed a type nobody read, and a "join that trip?" offer could in theory have been shown for something other than a trip.

## Problems found (counterexamples)

| | What | Status |
|---|---|---|
| A | **A trip note with only a snack or gear (no note text) disappeared from the phone** until the next download. The server kept it. The same thing happened when joining a trip: that note was dropped completely. Found by rule 14 and by the type checker. | **Fixed** Dec 11 2026 (data.js `applyNote`, signin.js `join`) |
| B | **"First peak", "46th peak" and the key-event stars depend on row order when two climbs share a date** (or both have no date). Example: Marcy and Nippletop on the same day. Which one was the first? The app picks whichever row the sheet returns first, so two phones could disagree after rows are re-sorted. | **Open: needs the owner's decision** on what should decide (see below) |
| C | **A change to a trip that is still waiting on the "Already logged, join it?" question gets refused.** The server answers "That trip is gone" or "No such trip". The phone shows "Not saved" and puts the change back. Nothing is silently wrong, but the change is lost. Example: log Whiteface Jul 4, log it again (the question pops up), then add Marcy to the second one before answering. | Open (rare) |
| D | The phone trusted any "dddd-dd-dd" as a real day. Only the server checked it (for example, it refuses 2026-02-30). A date typed straight into the sheet by hand would have counted. | **Fixed** Dec 11 2026 (rules.js `precisionOf` uses the server's rule; proved by rule 4b) |
| E | Two-digit years depend on today's date: in 2026, "9/12/26" is 2026 but "9/12/30" is 1930. | Known behaviour, not a bug for a hike log |
| F | Crew flavor scores picked a different "latest" rating depending on row order when a rating had no timestamp. | Fixed while adding types (the server always stamps one, so no visible change) |

**Decision needed for B:** when someone bags two or more new peaks on the same day, what makes one of them the "first" (or the 46th)? Options:
1. The usual climbing order of that hike group (data/groups.js lists peaks mostly in climbing order).
2. The tallest peak that day.
3. Something arbitrary but the same on every phone, such as alphabetical.
