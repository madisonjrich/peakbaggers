// @ts-check
// DATA: the ONLY file that talks to the server. Moving to another backend later = rewrite this file.
// - Keeps a copy of the crew's data on the phone so the app opens with no signal.
// - Changes go into an "outbox" first and are sent when there's signal. Each has its own id,
//   so sending twice can't make duplicates.
// - With no API_URL in js/config.js it runs in DEMO mode on made-up data.
var Data = (function () {
  "use strict";
  var K = { token: "pb.token", me: "pb.me", cache: "pb.cache", outbox: "pb.outbox", demo: "pb.demo" };
  var demo = !PB_CONFIG.API_URL || /[?&]demo=1/.test(location.search);
  var state = empty(), flushing = false;
  /** @type {(() => void)[]} */ var listeners = [];
  /** @typedef {{ item: Change & { id?: Id }, result: ServerResult, retry?: boolean }} Notice */
  /** @type {Notice[]} */ var notices = []; // things to tell the person: duplicates found, refused changes

  /** @returns {AppState} */
  function empty() { return { me: "", people: [], trips: [], climbs: [], notes: [], ratings: [], flavors: [], photos: [], simhikes: [], bonus: [], asOf: "" }; }
  /** @template T @param {string} k @param {T} d @returns {T} */
  function get(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  /** @param {string} k @param {unknown} v */
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full: keep going */ } }
  function changed() { listeners.forEach(function (f) { f(); }); }

  // ---------- Applying a change to the local copy (same for demo and live) ----------
  /** @template {{ id: Id }} T @param {T[]} list @param {T} rec */
  function upsert(list, rec) {
    for (var i = 0; i < list.length; i++) if (list[i].id === rec.id) { list[i] = Object.assign({}, list[i], rec); return; }
    list.push(Object.assign({}, rec));
  }
  // Linked trips (owner, Dec 17 2026): the same as the server's setLinks (apps-script/TripEdits.gs). The trip gets
  // exactly these links, and every other trip gets this trip added or taken off, so the link shows from both sides.
  /** @param {AppState} s @param {Id} id @param {string} links */
  function applyLinks(s, id, links) {
    var want = String(links || "").split(",").filter(function (x) { return x && x !== id; });
    s.trips.forEach(function (t) {
      if (t.id === id) { t.links = want.join(","); return; }
      var l = String(t.links || "").split(",").filter(Boolean), has = l.indexOf(id) >= 0, should = want.indexOf(t.id) >= 0;
      if (has && !should) t.links = l.filter(function (x) { return x !== id; }).join(",");
      else if (!has && should) t.links = l.concat([id]).join(",");
    });
  }
  // Applies one change to the phone's copy (state), the same way the server will. The switch on c.action tells the
  // type checker which payload shape each branch gets (Change in types/model.d.ts).
  /** @param {AppState} s @param {Change} c @param {Id} me @returns {void} */
  function applyChange(s, c, me) {
    switch (c.action) {
      case "saveTrip": { // Same rules as the server: only climbs the phone showed ("known") can be removed.
        var p = c.payload, id = p.trip.id, t = s.trips.filter(function (x) { return x.id === id; })[0];
        upsert(s.trips, /** @type {LoggedTrip} */ (Object.assign({ created_by: t ? t.created_by : me, deleted: "" }, p.trip, { updated_by: me })));
        var keep = p.climbs.map(function (x) { return x.id; }), known = p.known || [];
        s.climbs.forEach(function (x) { if (x.trip === id && known.indexOf(x.id) >= 0 && keep.indexOf(x.id) < 0) x.deleted = "Y"; });
        p.climbs.forEach(function (x) { upsert(s.climbs, Object.assign({ deleted: "" }, x, { trip: id, date: x.date || "" })); });
        if (p.trip.links !== undefined) applyLinks(s, id, p.trip.links);
        return applyNote(s, p.note, id);
      }
      case "savePlan": { // A planned trip (owner, Dec 9 2026): no climbs, just the plan's peaks and who's going.
        var plan = c.payload.trip, old = s.trips.filter(function (x) { return x.id === plan.id; })[0];
        /** @type {PlannedTrip} */ var rec = Object.assign({ created_by: old ? old.created_by : me, deleted: "" }, plan, { status: /** @type {"plan"} */ ("plan"), updated_by: me });
        return upsert(s.trips, rec);
      }
      case "saveOther": { // a trip that isn't a 46 hike (owner, Dec 15 2026; apps-script/OtherTrips.gs)
        var ot = c.payload.trip, oprev = s.trips.filter(function (x) { return x.id === ot.id; })[0];
        /** @type {OtherTrip} */ var orec = Object.assign({ created_by: oprev ? oprev.created_by : me, deleted: "" }, ot, { status: /** @type {"other"} */ ("other"), updated_by: me });
        upsert(s.trips, orec);
        if (ot.links !== undefined) applyLinks(s, ot.id, ot.links);
        return applyNote(s, c.payload.note, ot.id);
      }
      case "joinTrip": { // Join: only adds climbs that aren't there yet. Never changes the trip.
        var j = c.payload, jt = s.trips.filter(function (x) { return x.id === j.trip; })[0];
        j.climbs.forEach(function (cl) {
          var already = s.climbs.some(function (x) { return x.id === cl.id || (x.trip === j.trip && x.deleted !== "Y" && x.person === cl.person && x.peak === cl.peak); });
          if (!already) upsert(s.climbs, Object.assign({ deleted: "" }, cl, { trip: j.trip, date: cl.date || (jt ? jt.start : "") }));
        });
        return applyNote(s, j.note, j.trip);
      }
      case "deleteTrip": {
        var gone = c.payload.id;
        s.trips.forEach(function (x) { if (x.id === gone) x.deleted = "Y"; });
        return s.climbs.forEach(function (x) { if (x.trip === gone) x.deleted = "Y"; });
      }
      case "editTrip": { // a small change from the trip card (owner, Dec 14 2026; apps-script/TripEdits.gs)
        var e = c.payload, et = s.trips.filter(function (x) { return x.id === e.id; })[0];
        if (!et) return;
        upsert(s.trips, /** @type {Trip} */ (Object.assign({}, et, e, { updated_by: me })));
        if (e.links !== undefined) applyLinks(s, e.id, e.links);
        return;
      }
      case "savePhotoCaption": { // the note under a trip photo (owner, Dec 14 2026)
        var pc = c.payload;
        return (s.photos || []).forEach(function (x) { if (x.id === pc.id) x.caption = pc.caption; });
      }
      case "saveNote": return upsert(s.notes, Object.assign({ updated_at: new Date().toISOString() }, c.payload.note));
      case "saveRating": return upsert(s.ratings, Object.assign({}, c.payload.rating, { updated_at: new Date().toISOString() }));
      case "saveFlavor": return upsert(s.flavors, c.payload.flavor);
      case "saveSimHike": return upsert(s.simhikes = s.simhikes || [], Object.assign({ person: me, updated_at: new Date().toISOString() }, c.payload.hike));
      case "saveSuggestion": return; // goes to the owner's sheet only; nothing kept on the phone
      case "saveSimConfig": s.simconfig = c.payload.config; return; // simulator developer mode (js/hikedev.js)
      case "saveBonus": { // One row per person + peak, same as the server (apps-script/Bonus.gs): ticking again reuses it.
        var bt = c.payload.tick, rows = s.bonus = s.bonus || [];
        var had = rows.filter(function (x) { return x.person === bt.person && x.peak === bt.peak; })[0];
        // Fields left out keep what the row has (date, note: Dec 15 2026); unticking clears the date.
        return upsert(rows, Object.assign({}, had || {}, bt, { id: had ? had.id : bt.id, updated_at: new Date().toISOString() }, bt.on === "Y" ? {} : { date: "" }));
      }
      case "saveProfile": {
        var pr = c.payload;
        return s.people.forEach(function (x) {
          if (x.id !== pr.person) return;
          if (pr.trail !== undefined) x.trail = pr.trail;
          if (pr.color !== undefined) x.color = pr.color;
          if (pr.finish !== undefined) x.finish = pr.finish;
        });
      }
    }
  }
  // A note sent with a trip. Same rule as the server (noteWithTrip in apps-script/Writes.gs): anything written in
  // any box (note, snack, gear, lessons, leave) saves it; all empty deletes it. Until Dec 11 2026 the phone only looked
  // at the note box, so a snack or gear typed without a note didn't show until the next download (found by
  // tests/property-test.js).
  /** @param {AppState} s @param {NoteIn | undefined} n @param {Id} tripId */
  function applyNote(s, n, tripId) {
    if (!n) return;
    var id = n.id, had = s.notes.some(function (x) { return x.id === id; });
    var rec = { text: (n.text || "").trim(), snack: (n.snack || "").trim(), gear: (n.gear || "").trim(), lessons: (n.lessons || "").trim(), leave: (n.leave || "").trim() };
    var any = !!(rec.text || rec.snack || rec.gear || rec.lessons || rec.leave);
    if (any || had) upsert(s.notes, Object.assign({ id: id, person: n.person, updated_at: new Date().toISOString() }, rec, { trip: tripId, deleted: any ? "" : "Y" }));
  }

  // ---------- Talking to the server ----------
  // Gives up after ms (default 30 s), so one stuck request on weak signal can't block the outbox forever.
  // Giving up is safe: the change stays in the outbox, and each change has its own id, so a resend can't duplicate it.
  /** @param {string} action @param {object} [payload] @param {number} [ms] @returns {Promise<any>} */
  function post(action, payload, ms) {
    var req = postNow(action, payload, ms);
    // Saves and uploads show the busy bar (js/busy.js); quiet background reads (pictures, the whole log) don't.
    return QUIET.indexOf(action) >= 0 ? req : Busy.wrap(req);
  }
  var QUIET = ["readAll", "getPhoto", "getPatch", "getHead", "getRoutes", "getCrew3d", "saveSimLive", "getSimLive"]; // + the live leaderboard (js/hikelive.js)
  /** @param {string} action @param {object} [payload] @param {number} [ms] @returns {Promise<any>} */
  function postNow(action, payload, ms) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { if (ctl) ctl.abort(); }, ms || 30000) : 0;
    // text/plain avoids a "pre-flight" check that Apps Script can't answer.
    return fetch(PB_CONFIG.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: action, token: get(K.token, ""), payload: payload || {} }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(timer); return j; }, function (e) { clearTimeout(timer); throw e; });
  }

  // Demo "server": only the duplicate check matters for trying the app out.
  /** @param {Change} item @returns {ServerResult} */
  function demoServer(item) {
    if (item.action === "saveTrip" && item.payload.climbs.some(function (c) {
      return state.climbs.some(function (x) { return x.id === c.id && x.trip !== item.payload.trip.id; });
    })) return { ok: false, code: "forbidden", error: "That climb belongs to another trip." };
    if (item.action === "saveTrip" && !item.payload.force) {
      var isNew = !state.trips.some(function (t) { return t.id === item.payload.trip.id; });
      var peaks = item.payload.climbs.map(function (c) { return c.peak; });
      var dup = isNew && state.trips.filter(function (t) {
        return t.deleted !== "Y" && t.start && t.start === item.payload.trip.start &&
          state.climbs.some(function (c) { return c.trip === t.id && c.deleted !== "Y" && peaks.indexOf(c.peak) >= 0; });
      })[0];
      if (dup) return { ok: false, code: "duplicate", trip: dup.id, by: dup.created_by };
    }
    return { ok: true };
  }

  // ---------- Public ----------
  function load() {
    if (demo) {
      state = get(K.demo, null) || JSON.parse(JSON.stringify(DEMO_DATA));
      state.me = state.me || DEMO_DATA.me;
    } else {
      state = get(K.cache, empty());
      state.me = get(K.me, "");
      pending().forEach(function (it) { applyChange(state, it, state.me); });
    }
    return state;
  }

  // Changes not yet saved on the sheet. "held" ones wait for the person to answer a question (join or not).
  /** @returns {OutboxItem[]} */
  function outbox() { return get(K.outbox, /** @type {OutboxItem[]} */ ([])); }
  /** @returns {OutboxItem[]} */
  function pending() { return outbox().filter(function (it) { return it.me === state.me; }); }
  function held() { return pending().filter(function (it) { return it.held; }); }
  // Re-ask about held items (e.g. after the app was closed with the question still open).
  function reaskHeld() { held().forEach(function (it) { if (it.held) notices.push({ item: it, result: it.held }); }); if (held().length) changed(); }
  // The person answered: remove the held item; the answer is sent as a new change.
  /** @param {Id | undefined} id (none in DEMO mode, where nothing is held) */
  function resolveHeld(id) { if (id) dropFromOutbox(id); }

  function refresh() {
    if (demo || !signedIn()) return Promise.resolve(state);
    return post("readAll").then(function (r) {
      if (!r.ok) { if (r.code === "signin") put(K.token, ""); throw new Error(r.error || "Could not load"); }
      state = Object.assign(empty(), r.data, { asOf: r.data.serverTime });
      put(K.cache, state); put(K.me, state.me);
      pending().forEach(function (it) { applyChange(state, it, state.me); });
      changed();
      return state;
    });
  }

  // Make a change: show it right away, then send it (now, or later when there's signal).
  /** @template {Action} A @param {A} action @param {PayloadOf<A>} payload @returns {Promise<ServerResult>} */
  function send(action, payload) {
    var change = /** @type {Change} */ ({ action: action, payload: payload }); // (the checker can't pair a generic A with its payload itself)
    if (demo) {
      var res = demoServer(change);
      if (!res.ok) { notices.push({ item: change, result: res }); changed(); return Promise.resolve(res); }
      applyChange(state, change, state.me); put(K.demo, state); changed();
      return Promise.resolve({ ok: true });
    }
    applyChange(state, change, state.me);
    var box = outbox();
    box.push(Object.assign({ id: U.newId(), me: state.me, at: Date.now() }, change));
    put(K.outbox, box); changed();
    // The change is already safe on the phone. Wait up to 8 s for the server; after that, let the screen
    // move on and keep sending in the background. (A slow connection used to leave SAVE greyed out for ages.)
    return Promise.race([flush(), new Promise(function (ok) { setTimeout(function () { ok({ ok: true, queued: true }); }, 8000); })]);
  }

  // Send what's waiting, oldest first.
  // - Saved (ok): removed from the outbox.
  // - Duplicate trip: kept, marked "held", and the person is asked whether to join.
  // - Refused for good (code "forbidden" or "bad"): removed, and the person is told why.
  // - No signal, or a server hiccup (code "error"): kept, and tried again later. Nothing is lost.
  /** @returns {Promise<ServerResult>} */
  function flush() {
    if (demo || flushing || !navigator.onLine || !signedIn()) return Promise.resolve({ ok: true, queued: true });
    var box = pending().filter(function (it) { return !it.held; });
    if (!box.length) return Promise.resolve({ ok: true });
    flushing = true; changed(); // the "not sent yet" strip says "Sending..." meanwhile
    var item = box[0];
    return post(item.action, item.payload).then(function (r) {
      flushing = false;
      if (r.code === "signin") { put(K.token, ""); changed(); return r; }
      if (!r.ok && (r.code === "error" || !r.code)) { notices.push({ item: item, result: r, retry: true }); changed(); return r; }
      if (r.code === "duplicate") markHeld(item.id, r); else dropFromOutbox(item.id);
      if (!r.ok) notices.push({ item: item, result: r });
      changed();
      return flush().then(function () {
        if (!r.ok && r.code !== "duplicate") refresh().catch(function () {}); // put the local copy back in line with the sheet
        return r;
      });
    }, function () { flushing = false; changed(); return { ok: true, queued: true }; });
  }
  /** @param {Id} id @param {ServerResult} r */
  function markHeld(id, r) { put(K.outbox, outbox().map(function (x) { return x.id === id ? Object.assign({}, x, { held: r }) : x; })); }
  /** @param {Id} id */
  function dropFromOutbox(id) { put(K.outbox, outbox().filter(function (x) { return x.id !== id; })); }

  // Photos are too big for the offline outbox, so they go straight to the server (signal needed).
  // Resolves with the server's answer; rejects when there's no signal.
  /** @param {string} action @param {object} payload */
  function call(action, payload) { return post(action, payload, 120000); } // photos are big: allow 2 minutes
  // Put a saved photo in the local copy (rec), or take one out (removed = true).
  /** @param {PhotoRec} rec @param {boolean} [removed] */
  function setPhoto(rec, removed) {
    state.photos = (state.photos || []).filter(function (x) { return x.id !== rec.id; });
    if (!removed) state.photos.push(rec);
    if (demo) put(K.demo, state); else put(K.cache, state);
  }

  /** @param {string} email */
  function requestCode(email) { return post("requestCode", { email: email }); }
  /** @param {string} email @param {string} code */
  function verifyCode(email, code) {
    return post("verifyCode", { email: email, code: code, device: (navigator.platform || "phone").slice(0, 40) })
      .then(function (r) { if (r.ok) { put(K.token, r.token); put(K.me, r.me); state.me = r.me; } return r; });
  }
  function signedIn() { return demo || !!get(K.token, ""); }
  function signOut() {
    var t = get(K.token, "");
    if (!demo && t) post("signOut").catch(function () {});
    [K.token, K.me, K.cache, K.outbox, K.demo, "pb.draft"].forEach(function (k) { localStorage.removeItem(k); });
    state = empty(); changed();
  }
  function takeNotices() { var n = notices; notices = []; return n; }

  window.addEventListener("online", function () { flush(); });
  setInterval(function () { flush(); }, 60000);

  return {
    get state() { return state; }, get demo() { return demo; }, get sending() { return flushing; },
    load: load, refresh: refresh, send: send, call: call, post: post, setPhoto: setPhoto, flush: flush, pending: pending, takeNotices: takeNotices,
    reaskHeld: reaskHeld, resolveHeld: resolveHeld,
    requestCode: requestCode, verifyCode: verifyCode, signedIn: signedIn, signOut: signOut,
    onChange: function (/** @type {() => void} */ f) { listeners.push(f); }
  };
})();
