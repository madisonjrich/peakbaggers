// @ts-check
// RULES: all the counting logic, with no screen code in it.
// Like the "calc" tab of the old spreadsheet, but written once and tested (tests/rules-test.js).
// Works in the browser (window.Rules) and in Node (require) so the tests can run it.
var Rules = (function () {
  "use strict";

  // ---------- Dates ----------
  // Dates are TEXT everywhere: "2026-09-12" (day), "2026-08" (month), "2026" (year) or "" (unknown).
  // We never turn them into JavaScript Date objects: those shift a day in New York time.
  // Only real calendar dates in 1900-2100 count, the same as the server's check (apps-script/Check.gs isDateText):
  // "2026-02-30" or "2026-13" typed straight into the sheet is treated as no date (tests/INVARIANTS.md problem D).
  /** @param {DateText} d @returns {DatePrecision} */
  function precisionOf(d) {
    var x = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(d || "");
    if (!x || build(+x[1], x[2] === undefined ? undefined : +x[2], x[3] === undefined ? undefined : +x[3]) !== d) return "unknown";
    return x[3] ? "day" : x[2] ? "month" : "year";
  }

  // Winter 46 rule (adk46er.org/faqs): December 21 to March 21, inclusive. Fixed calendar dates.
  // Returns true (winter), false (not winter) or null (can't tell from the date we have).
  /** @param {DateText} d @returns {boolean | null} */
  function isWinter(d) {
    var p = precisionOf(d);
    if (p === "unknown" || p === "year") return null;
    var m = +d.slice(5, 7);
    if (p === "month") {
      if (m === 1 || m === 2) return true;
      if (m === 12 || m === 3) return null; // part of the month is winter, part isn't
      return false;
    }
    var day = +d.slice(8, 10);
    return (m === 12 && day >= 21) || m === 1 || m === 2 || (m === 3 && day <= 21);
  }

  // Sort key so "2012-08" comes after "2012-07-31" and unknown dates go last.
  /** @param {DateText} d */
  function sortKey(d) {
    var p = precisionOf(d);
    if (p === "day") return d;
    if (p === "month") return d + "-32";
    if (p === "year") return d + "-13-32";
    return "9999";
  }

  // Read a date typed any way (owner, Dec 11 2026: "let people fill in whatever and filter it to be an actual date").
  // Gives "2026-09-12", "2026-09" (month only), "2026" (year only), "" (left blank) or null (can't read it).
  // Numbers with slashes are read the US way, month first: 9/12/2026 is September 12. A year is required.
  // Works: 2026-09-12, 9/12/2026, 9/12/26, 9/2026, Sept 12 2026, 12 September 2026, Sep 12th, 2026, August 2012,
  // Aug '12, summer 2012 (year only), 2012.
  /** @type {Record<string, number>} */
  var MONTH_WORDS = {};
  "january february march april may june july august september october november december".split(" ").forEach(function (w, i) {
    MONTH_WORDS[w] = MONTH_WORDS[w.slice(0, 3)] = i + 1; });
  MONTH_WORDS.sept = 9;
  /** @param {number} n */
  function pad(n) { return ("0" + n).slice(-2); }
  /** @param {string} y */
  function fullYear(y) { // two-digit years: up to this year's two digits = 2000s, else 1900s
    if (y.length === 4) return +y;
    var now = new Date().getFullYear() % 100;
    return +y <= now ? 2000 + +y : 1900 + +y;
  }
  /** @param {number} y @param {number} [m] @param {number} [d] @returns {DateText | null} */
  function build(y, m, d) {
    if (!(y >= 1900 && y <= 2100)) return null;
    if (m === undefined) return String(y);
    if (!(m >= 1 && m <= 12)) return null;
    if (d === undefined) return y + "-" + pad(m);
    var last = [31, (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    if (!(d >= 1 && d <= last)) return null;
    return y + "-" + pad(m) + "-" + pad(d);
  }
  /** @param {unknown} text @returns {DateText | null} "" = left blank, null = can't read it */
  function parseDate(text) {
    var t = String(text || "").trim().toLowerCase();
    if (!t) return "";
    var x;
    if ((x = /^(\d{4})[-\/.](\d{1,2})(?:[-\/.](\d{1,2}))?$/.exec(t))) return build(+x[1], +x[2], x[3] === undefined ? undefined : +x[3]);
    if ((x = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2}|\d{4})$/.exec(t))) return build(fullYear(x[3]), +x[1], +x[2]);
    if ((x = /^(\d{1,2})[-\/.](\d{4})$/.exec(t))) return build(+x[2], +x[1]);
    // Words: find a month name, a year (4 digits or '12) and maybe a day (1 or 2 digits).
    /** @type {number | undefined} */ var m;
    /** @type {number | undefined} */ var y;
    /** @type {number | undefined} */ var d;
    var words = t.replace(/(\d)(st|nd|rd|th)\b/g, "$1").replace(/[,.]/g, " ").split(/\s+/), bad = false;
    words.forEach(function (w) {
      if (Object.prototype.hasOwnProperty.call(MONTH_WORDS, w)) { if (m) bad = true; m = MONTH_WORDS[w]; }
      else if (/^\d{4}$/.test(w)) { if (y) bad = true; y = +w; }
      else if (/^'\d{2}$/.test(w)) { if (y) bad = true; y = fullYear(w.slice(1)); }
      else if (/^\d{1,2}$/.test(w)) { if (d) bad = true; d = +w; }
      else if (/\d/.test(w)) bad = true; // numbers we can't place
    });
    if (bad || !y || (d && !m)) return null;
    return build(y, m, m ? d : undefined);
  }

  // ---------- Who did what ----------
  /** @template {{ deleted?: string }} T @param {T[] | undefined} list @returns {T[]} */
  function live(list) { return (list || []).filter(function (x) { return x.deleted !== "Y"; }); }
  // Climbs that count: not deleted, and their trip not deleted either.
  /** @param {AppState} state */
  function liveClimbs(state) {
    /** @type {Record<string, boolean>} */ var gone = {};
    (state.trips || []).forEach(function (t) { if (t.deleted === "Y") gone[t.id] = true; });
    return live(state.climbs).filter(function (c) { return !gone[c.trip]; });
  }

  // Which climb came first. By date; on the same day (or with no date) by the hike group's climbing order
  // (owner's choice, Dec 11 2026: data/groups.js lists each group's peaks in the order they are climbed, and groups
  // in file order); then by peak id and climb id, so every phone agrees whatever order the sheet's rows come in.
  /** @type {Record<string, number> | null} */ var peakRank = null;
  /** Set the climbing order from the hike groups (the browser uses GROUPS; tests pass their own). @param {Group[]} groups */
  function usePeakOrder(groups) {
    /** @type {Record<string, number>} */ var r = {}, i = 0;
    groups.forEach(function (g) { g.peaks.forEach(function (k) { if (!(k in r)) r[k] = i++; }); });
    peakRank = r;
  }
  /** @param {string} peak */
  function rankOf(peak) {
    if (!peakRank) usePeakOrder(typeof GROUPS !== "undefined" ? GROUPS : []);
    var r = /** @type {Record<string, number>} */ (peakRank);
    return peak in r ? r[peak] : 1e6; // a peak in no group goes after the grouped ones, then by id
  }
  /** @param {{ date: DateText, peak: string, id?: Id }} a @param {{ date: DateText, peak: string, id?: Id }} b */
  function byWhen(a, b) {
    var ka = sortKey(a.date), kb = sortKey(b.date);
    if (ka !== kb) return ka < kb ? -1 : 1;
    var ra = rankOf(a.peak), rb = rankOf(b.peak);
    if (ra !== rb) return ra - rb;
    if (a.peak !== b.peak) return a.peak < b.peak ? -1 : 1;
    var ia = a.id || "", ib = b.id || "";
    return ia < ib ? -1 : ia > ib ? 1 : 0;
  }

  /** @param {AppState} state @param {Id} personId */
  function climbsOf(state, personId) {
    var orders = tripOrders(state);
    return liveClimbs(state).filter(function (c) { return c.person === personId; }).sort(function (a, b) { return byWhenIn(orders, a, b); });
  }
  // A trip's own hiking order (Trips `order` column, owner Dec 14 2026) decides which peak came first on the same day of
  // the same trip; it beats the climbing-guide order, so "first high peak" is the one they really stood on first.
  /** @param {Pick<AppState, "trips">} state @returns {Record<Id, string[]>} */
  function tripOrders(state) {
    /** @type {Record<Id, string[]>} */ var o = {};
    (state.trips || []).forEach(function (t) { if (t.order) o[t.id] = String(t.order).split(","); });
    return o;
  }
  /** @param {Record<Id, string[]>} orders @param {Climb} a @param {Climb} b */
  function byWhenIn(orders, a, b) {
    var l = a.trip === b.trip ? orders[a.trip] : null;
    if (l && sortKey(a.date) === sortKey(b.date)) {
      var ia = l.indexOf(a.peak), ib = l.indexOf(b.peak);
      if (ia >= 0 && ib >= 0 && ia !== ib) return ia - ib;
    }
    return byWhen(a, b);
  }

  // Everything about one person's progress.
  /** @param {AppState} state @param {Id} personId @returns {PersonStats} */
  function personStats(state, personId) {
    var cs = climbsOf(state, personId);
    /** @type {PersonStats["done"]} */ var done = {};
    /** @type {PersonStats["winter"]} */ var winter = {};
    /** @type {PersonStats["first"]} */ var first = {};
    /** @type {Climb[]} */ var order = [];
    /** @type {Record<string, number>} */ var tally = {};
    /** @type {Record<string, number>} */ var winterTally = {};
    cs.forEach(function (c) {
      if (!done[c.peak]) { done[c.peak] = true; first[c.peak] = c; order.push(c); }
      tally[c.peak] = (tally[c.peak] || 0) + 1; // how many times they've stood on it
      if (isWinter(c.date) === true) {
        if (!winter[c.peak]) winter[c.peak] = c;
        winterTally[c.peak] = (winterTally[c.peak] || 0) + 1;
      }
    });
    return {
      id: personId, climbs: cs.length, done: done, winter: winter, first: first, order: order, tally: tally, winterTally: winterTally,
      count: order.length, winterCount: Object.keys(winter).length
    };
  }

  // The Grid (an informal 46er challenge: every high peak in every calendar month, 46 x 12 = 552 squares; added for
  // the owner, Dec 11 2026). A climb fills its peak's square for its month. Year-only or blank dates can't be placed and
  // are counted in `unplaced`. A square is `winter` when one of its climbs is a winter climb (same rule as the 46).
  /** @param {AppState} state @param {Id} personId @returns {GridStats} */
  function grid(state, personId) {
    /** @type {GridStats["cells"]} */ var cells = {};
    var filled = 0, unplaced = 0;
    climbsOf(state, personId).forEach(function (c) {
      var p = precisionOf(c.date);
      if (p !== "day" && p !== "month") { unplaced++; return; }
      var row = cells[c.peak] = cells[c.peak] || [];
      var m = +c.date.slice(5, 7) - 1, cell = row[m] = row[m] || { n: 0, winter: false };
      if (cell.n === 0) filled++;
      cell.n++;
      if (isWinter(c.date) === true) cell.winter = true;
    });
    return { cells: cells, filled: filled, unplaced: unplaced };
  }

  // Team (the couple): a peak counts when every member has a climb of it on the same trip.
  // It counts as a team WINTER peak only when every member's own climb date is in winter.
  /** @param {AppState} state @param {Id[]} memberIds @returns {TeamStats} */
  function teamStats(state, memberIds) {
    /** @type {Record<string, TeamPeak>} */ var byTripPeak = {};
    liveClimbs(state).forEach(function (c) {
      if (memberIds.indexOf(c.person) < 0) return;
      var k = c.trip + "|" + c.peak, e = byTripPeak[k] = byTripPeak[k] || { date: c.date, people: {}, allWinter: true };
      e.people[c.person] = true;
      if (isWinter(c.date) !== true) e.allWinter = false;
      if (sortKey(c.date) > sortKey(e.date)) e.date = c.date; // the day the last member got there
    });
    /** @type {TeamStats["done"]} */ var done = {};
    /** @type {TeamStats["winter"]} */ var winter = {};
    /** @type {TeamStats["order"]} */ var order = [];
    Object.keys(byTripPeak).map(function (k) { return /** @type {[string, TeamPeak]} */ ([k.split("|")[1], byTripPeak[k]]); })
      .filter(function (x) { return memberIds.every(function (m) { return x[1].people[m]; }); })
      .sort(function (a, b) { return byWhen({ date: a[1].date, peak: a[0] }, { date: b[1].date, peak: b[0] }); })
      .forEach(function (x) {
        if (!done[x[0]]) { done[x[0]] = x[1]; order.push({ peak: x[0], date: x[1].date }); }
        if (x[1].allWinter && !winter[x[0]]) winter[x[0]] = x[1];
      });
    return { done: done, winter: winter, order: order, count: order.length, winterCount: Object.keys(winter).length };
  }

  /** @param {AppState} state @returns {Record<string, Id[]>} */
  function teamMembers(state) {
    /** @type {Record<string, Id[]>} */ var teams = {};
    (state.people || []).forEach(function (p) { if (p.team) (teams[p.team] = teams[p.team] || []).push(p.id); });
    return teams; // e.g. { couple: ["p1","p2"] }
  }

  // ---------- Badges ----------
  // Names are drafts: the crew renames them before launch.
  /** @param {AppState} state @param {Id} personId @param {string[]} peakIds @param {string[]} under4000 @param {Group[]} groups @returns {Badge[]} */
  function badgeList(state, personId, peakIds, under4000, groups) {
    var s = personStats(state, personId), n = function (/** @type {string[]} */ list) { return list.filter(function (p) { return s.done[p]; }).length; };
    /** @type {Record<string, number>} */ var byDate = {}; climbsOf(state, personId).forEach(function (c) {
      if (precisionOf(c.date) === "day") byDate[c.date] = (byDate[c.date] || 0) + 1;
    });
    var bigDay = Math.max.apply(null, [0].concat(Object.keys(byDate).map(function (k) { return byDate[k]; })));
    /** @type {Record<string, number>} */ var perPeak = {}; climbsOf(state, personId).forEach(function (c) { perPeak[c.peak] = (perPeak[c.peak] || 0) + 1; });
    var mostRepeats = Math.max.apply(null, [0].concat(Object.keys(perPeak).map(function (k) { return perPeak[k]; })));
    var myRatings = live(state.ratings).filter(function (r) { return r.person === personId && r.score !== ""; });
    /** @type {Record<string, boolean>} */ var climbDays = {}; climbsOf(state, personId).forEach(function (c) { climbDays[c.date] = true; });
    var scoopSummit = myRatings.some(function (r) { return precisionOf(r.date || "") === "day" && climbDays[r.date || ""]; });
    var dix = groupPeaks(groups, "dix-hough-south-dix-grace-macomb"), lgr = groupPeaks(groups, "lower-great-range");
    return [
      { id: "first", name: "First Bag", got: s.count >= 1, have: Math.min(s.count, 1), need: 1, hint: "Bag any peak" },
      { id: "ten", name: "Double Digits", got: s.count >= 10, have: Math.min(s.count, 10), need: 10, hint: "10 peaks" },
      { id: "half", name: "Halfway", got: s.count >= 23, have: Math.min(s.count, 23), need: 23, hint: "23 peaks" },
      { id: "46", name: "Forty-Sixer", got: s.count >= 46, have: s.count, need: 46, hint: "All 46" },
      { id: "marcy", name: "Top of the State", got: !!s.done.marcy, have: s.done.marcy ? 1 : 0, need: 1, hint: "Marcy, 5,344 ft" },
      { id: "grace", name: "Grace", got: !!s.done.grace, have: s.done.grace ? 1 : 0, need: 1, hint: "Grace Peak" },
      { id: "u4k", name: "Not Actually 4,000", got: n(under4000) === 4, have: n(under4000), need: 4, hint: "Blake, Cliff, Nye, Couchsachraga" },
      { id: "dix", name: "Dix Range", got: n(dix) === dix.length, have: n(dix), need: dix.length, hint: "All five Dix peaks" },
      { id: "lgr", name: "Lower Great Range", got: n(lgr) === lgr.length, have: n(lgr), need: lgr.length, hint: "The Wolfjaws, Armstrong, Gothics, Sawteeth" },
      { id: "bigday", name: "Big Day", got: bigDay >= 3, have: Math.min(bigDay, 3), need: 3, hint: "3 peaks in one day" },
      { id: "repeat", name: "Old Friend", got: mostRepeats >= 3, have: Math.min(mostRepeats, 3), need: 3, hint: "Climb one peak 3 times" },
      { id: "w1", name: "Cold Feet", got: s.winterCount >= 1, have: Math.min(s.winterCount, 1), need: 1, hint: "A winter peak" },
      { id: "w46", name: "Rocker", got: s.winterCount >= 46, have: s.winterCount, need: 46, hint: "All 46 in winter (the Winter 46-R patch)" },
      { id: "scoop", name: "Scoop and Summit", got: scoopSummit, have: scoopSummit ? 1 : 0, need: 1, hint: "Rate a flavor on a hike day" },
      { id: "perfect", name: "46 out of 46", got: myRatings.some(function (r) { return +r.score === 46; }), have: 0, need: 1, hint: "Give a flavor a perfect 46" }
    ];
  }
  /** @param {Group[]} groups @param {string} id @returns {string[]} */
  function groupPeaks(groups, id) {
    var g = (groups || []).filter(function (x) { return x.id === id; })[0];
    return g ? g.peaks : [];
  }

  // ---------- Key events (for the map and the Badges timeline) ----------
  // Auto events from the data, plus trips the crew starred.
  /** @param {AppState} state @param {(id: string) => string} peakName @returns {KeyEvent[]} */
  function keyEvents(state, peakName) {
    /** @type {KeyEvent[]} */ var ev = [];
    var people = state.people || [], orders = tripOrders(state);
    people.forEach(function (p) {
      if (p.hiker === "N") return;
      var s = personStats(state, p.id);
      if (s.order[0]) ev.push({ kind: "first", person: p.id, peak: s.order[0].peak, trip: s.order[0].trip, date: s.order[0].date, label: p.name + "'s first high peak: " + peakName(s.order[0].peak) });
      if (s.order.length === 46) ev.push({ kind: "finish", person: p.id, peak: s.order[45].peak, trip: s.order[45].trip, date: s.order[45].date, label: p.name + "'s 46th: " + peakName(s.order[45].peak) });
      var w = Object.keys(s.winter).map(function (k) { return s.winter[k]; }).sort(function (a, b) { return byWhenIn(orders, a, b); });
      if (w[0]) ev.push({ kind: "winter", person: p.id, peak: w[0].peak, trip: w[0].trip, date: w[0].date, label: p.name + "'s first winter peak: " + peakName(w[0].peak) });
      if (w.length === 46) ev.push({ kind: "winter46", person: p.id, peak: w[45].peak, trip: w[45].trip, date: w[45].date, label: p.name + " finished the winter 46" });
    });
    live(state.trips).forEach(function (t) {
      if (t.status !== "plan" && t.key === "Y") ev.push({ kind: "star", trip: t.id, date: t.start, keyFor: String(t.keyFor || "").split(",").filter(Boolean), label: t.keyLabel || t.title || "Starred trip" });
    });
    return ev.sort(function (a, b) { return sortKey(a.date) < sortKey(b.date) ? -1 : 1; });
  }

  // One hiker's own key events, each pinned to a peak (owner, Dec 8 2026: the map shows only the chosen hiker's).
  // Their milestones (first peak, 46th, first winter peak, winter 46) sit on that exact peak. what: short wording for
  // the peak card. A trip starred on the Log counts for the people it names (trip.keyFor, owner's choice Dec 8 2026);
  // an older starred trip with no names counts for everyone on it. It sits on the first peak they climbed that trip.
  /** @type {Record<MilestoneKind, string>} */
  var WHAT = { first: "First high peak", finish: "46th peak: finished the 46", winter: "First winter peak", winter46: "46th winter peak: finished the winter 46" };
  /** @param {AppState} state @param {Id} personId @param {(id: string) => string} peakName @returns {PersonKeyEvent[]} */
  function personKeyEvents(state, personId, peakName) {
    /** @type {PersonKeyEvent[]} */ var out = [];
    var mine = climbsOf(state, personId);
    keyEvents(state, peakName).forEach(function (ev) {
      if (ev.kind === "star") {
        var c = mine.filter(function (x) { return x.trip === ev.trip; })[0];
        if (c && (!ev.keyFor.length || ev.keyFor.indexOf(personId) >= 0)) out.push({ kind: "star", trip: ev.trip, date: ev.date, peak: c.peak, what: ev.label });
      } else if (ev.person === personId) {
        out.push({ kind: ev.kind, trip: ev.trip, date: ev.date, peak: ev.peak, what: WHAT[ev.kind] });
      }
    });
    return out;
  }

  // ---------- Trip planner ----------
  // Who's going + a date -> hike groups ranked. Order of importance:
  // 1) most people still on their first 46 who get at least one new peak,
  // 2) most new peaks for them, 3) winter-46 and team needs, 4) shorter round trip when both groups have
  // miles from a trail guide (data/plangroups.js), then fewer peaks.
  /** @param {AppState} state @param {Id[]} goingIds @param {DateText} dateStr @param {Group[]} groups @param {Record<string, Id[]>} teams @returns {PlanPick[]} */
  function plan(state, goingIds, dateStr, groups, teams) {
    var winterDay = isWinter(dateStr) === true;
    /** @type {Record<Id, PersonStats>} */ var stats = {}; goingIds.forEach(function (id) { stats[id] = personStats(state, id); });
    var person = function (/** @type {Id} */ id) { return (state.people || []).filter(function (p) { return p.id === id; })[0] || /** @type {Person} */ ({ id: id, name: "" }); };
    /** @type {TeamStats[]} */ var teamNeeds = [];
    Object.keys(teams || {}).forEach(function (t) {
      var m = teams[t]; if (m.every(function (id) { return goingIds.indexOf(id) >= 0; })) teamNeeds.push(teamStats(state, m));
    });
    return groups.map(function (g) {
      /** @type {PlanPick["newFor"]} */ var newFor = []; var firstPeople = 0, firstPeaks = 0, extra = 0; /** @type {string | null} */ var blocked = null;
      goingIds.forEach(function (id) {
        var s = stats[id], p = person(id);
        if (p.finish && g.peaks.indexOf(p.finish) >= 0 && !s.done[p.finish]) blocked = p.name + " is saving " + p.finish + " for last";
        if (s.count < 46) {
          var k = g.peaks.filter(function (pk) { return !s.done[pk]; }).length;
          if (k) { firstPeople++; firstPeaks += k; newFor.push({ id: id, n: k }); }
        } else if (winterDay) {
          extra += g.peaks.filter(function (pk) { return !s.winter[pk]; }).length;
        }
      });
      teamNeeds.forEach(function (ts) {
        extra += g.peaks.filter(function (pk) { return winterDay ? !ts.winter[pk] : !ts.done[pk]; }).length;
      });
      return { group: g, newFor: newFor, firstPeople: firstPeople, firstPeaks: firstPeaks, extra: extra, blocked: blocked };
    }).filter(function (r) { return !r.blocked && (r.firstPeaks + r.extra) > 0; })
      .sort(function (a, b) {
        return (b.firstPeople - a.firstPeople) || (b.firstPeaks - a.firstPeaks) || (b.extra - a.extra) ||
          (a.group.miles && b.group.miles ? a.group.miles - b.group.miles : 0) || (a.group.peaks.length - b.group.peaks.length);
      });
  }

  // ---------- Ice cream ----------
  // Latest scored rating per person counts. Unscored ("rate it later") ratings are left out of averages.
  /** @param {Pick<AppState, "ratings">} state @param {string} flavorId @returns {FlavorScore} */
  function flavorScores(state, flavorId) {
    /** @type {Record<Id, Rating>} */ var latest = {};
    live(state.ratings).filter(function (r) { return r.flavor === flavorId; })
      .forEach(function (r) {
        var cur = latest[r.person]; // newest wins; same time -> the larger id, so every phone agrees
        if (!cur || (r.updated_at || "") > (cur.updated_at || "") || (r.updated_at === cur.updated_at && r.id > cur.id)) latest[r.person] = r;
      });
    var scored = Object.keys(latest).map(function (k) { return latest[k]; }).filter(function (r) { return r.score !== "" && r.score != null; });
    var avg = scored.length ? scored.reduce(function (a, r) { return a + (+r.score); }, 0) / scored.length : null;
    return { latest: latest, avg: avg, n: scored.length, tried: Object.keys(latest).length > 0 };
  }

  return { usePeakOrder: usePeakOrder, byWhen: byWhen, precisionOf: precisionOf, parseDate: parseDate, isWinter: isWinter, sortKey: sortKey, live: live, liveClimbs: liveClimbs, climbsOf: climbsOf,
    personStats: personStats, grid: grid, teamStats: teamStats, teamMembers: teamMembers, badgeList: badgeList,
    keyEvents: keyEvents, personKeyEvents: personKeyEvents, plan: plan, flavorScores: flavorScores };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Rules; // for the tests (Node)
