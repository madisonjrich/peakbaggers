// DATA: the ONLY file that talks to the server. Moving to another backend later = rewrite this file.
// - Keeps a copy of the crew's data on the phone so the app opens with no signal.
// - Changes go into an "outbox" first and are sent when there's signal. Each has its own id,
//   so sending twice can't make duplicates.
// - With no API_URL in js/config.js it runs in DEMO mode on made-up data.
var Data = (function () {
  "use strict";
  var K = { token: "pb.token", me: "pb.me", cache: "pb.cache", outbox: "pb.outbox", demo: "pb.demo" };
  var demo = !PB_CONFIG.API_URL || /[?&]demo=1/.test(location.search);
  var state = empty(), listeners = [], flushing = false;
  var notices = []; // things to tell the person: duplicates found, refused changes

  function empty() { return { me: "", people: [], trips: [], climbs: [], notes: [], ratings: [], flavors: [], photos: [], planItems: [], asOf: "" }; }
  function get(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full: keep going */ } }
  function changed() { listeners.forEach(function (f) { f(); }); }

  // ---------- Applying a change to the local copy (same for demo and live) ----------
  function upsert(list, rec) {
    for (var i = 0; i < list.length; i++) if (list[i].id === rec.id) { list[i] = Object.assign({}, list[i], rec); return; }
    list.push(Object.assign({}, rec));
  }
  var apply = {
    // Same rules as the server: only climbs the phone showed ("known") can be removed.
    saveTrip: function (s, p, me) {
      var t = s.trips.filter(function (x) { return x.id === p.trip.id; })[0];
      upsert(s.trips, Object.assign({ created_by: t ? t.created_by : me, deleted: "" }, p.trip, { updated_by: me }));
      var keep = p.climbs.map(function (c) { return c.id; }), known = p.known || [];
      s.climbs.forEach(function (c) { if (c.trip === p.trip.id && known.indexOf(c.id) >= 0 && keep.indexOf(c.id) < 0) c.deleted = "Y"; });
      p.climbs.forEach(function (c) { upsert(s.climbs, Object.assign({ deleted: "" }, c, { trip: p.trip.id })); });
      applyNote(s, p.note, p.trip.id);
    },
    // A planned trip (owner, Dec 9 2026): no climbs, just the plan's peaks and who's going.
    savePlan: function (s, p, me) {
      var t = s.trips.filter(function (x) { return x.id === p.trip.id; })[0];
      upsert(s.trips, Object.assign({ created_by: t ? t.created_by : me, deleted: "" }, p.trip, { status: "plan", updated_by: me }));
    },
    // A line of a trip plan (js/planitems.js). Anyone on the crew can change it; removing = deleted "Y".
    savePlanItem: function (s, p, me) {
      s.planItems = s.planItems || [];
      upsert(s.planItems, Object.assign({}, p.item, { updated_by: me, updated_at: new Date().toISOString() }));
    },
    // Join: only adds climbs that aren't there yet. Never changes the trip.
    joinTrip: function (s, p) {
      var t = s.trips.filter(function (x) { return x.id === p.trip; })[0];
      p.climbs.forEach(function (c) {
        var already = s.climbs.some(function (x) { return x.id === c.id || (x.trip === p.trip && x.deleted !== "Y" && x.person === c.person && x.peak === c.peak); });
        if (!already) upsert(s.climbs, Object.assign({ deleted: "" }, c, { trip: p.trip, date: c.date || (t ? t.start : "") }));
      });
      applyNote(s, p.note, p.trip);
    },
    deleteTrip: function (s, p) {
      s.trips.forEach(function (t) { if (t.id === p.id) t.deleted = "Y"; });
      s.climbs.forEach(function (c) { if (c.trip === p.id) c.deleted = "Y"; });
    },
    saveNote: function (s, p) { upsert(s.notes, Object.assign({ updated_at: new Date().toISOString() }, p.note)); },
    saveRating: function (s, p) { upsert(s.ratings, Object.assign({}, p.rating, { updated_at: new Date().toISOString() })); },
    saveFlavor: function (s, p) { upsert(s.flavors, p.flavor); },
    saveProfile: function (s, p) {
      s.people.forEach(function (x) {
        if (x.id !== p.person) return;
        ["trail", "color", "finish"].forEach(function (k) { if (p[k] !== undefined) x[k] = p[k]; });
      });
    }
  };
  // A note sent with a trip: text saves it, empty text deletes it.
  function applyNote(s, n, tripId) {
    if (!n) return;
    var had = s.notes.some(function (x) { return x.id === n.id; });
    if (n.text || had) upsert(s.notes, Object.assign({ updated_at: new Date().toISOString() }, n, { trip: tripId, deleted: n.text ? "" : "Y" }));
  }

  // ---------- Talking to the server ----------
  // Gives up after ms (default 30 s), so one stuck request on weak signal can't block the outbox forever.
  // Giving up is safe: the change stays in the outbox, and each change has its own id, so a resend can't duplicate it.
  function post(action, payload, ms) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms || 30000) : 0;
    // text/plain avoids a "pre-flight" check that Apps Script can't answer.
    return fetch(PB_CONFIG.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: action, token: get(K.token, ""), payload: payload || {} }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(timer); return j; }, function (e) { clearTimeout(timer); throw e; });
  }

  // Demo "server": only the duplicate check matters for trying the app out.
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
      pending().forEach(function (it) { apply[it.action](state, it.payload, state.me); });
    }
    return state;
  }

  // Changes not yet saved on the sheet. "held" ones wait for the person to answer a question (join or not).
  function pending() { return get(K.outbox, []).filter(function (it) { return it.me === state.me; }); }
  function held() { return pending().filter(function (it) { return it.held; }); }
  // Re-ask about held items (e.g. after the app was closed with the question still open).
  function reaskHeld() { held().forEach(function (it) { notices.push({ item: it, result: it.held }); }); if (held().length) changed(); }
  // The person answered: remove the held item; the answer is sent as a new change.
  function resolveHeld(id) { dropFromOutbox(id); }

  function refresh() {
    if (demo || !signedIn()) return Promise.resolve(state);
    return post("readAll").then(function (r) {
      if (!r.ok) { if (r.code === "signin") put(K.token, ""); throw new Error(r.error || "Could not load"); }
      state = Object.assign(empty(), r.data, { asOf: r.data.serverTime });
      put(K.cache, state); put(K.me, state.me);
      pending().forEach(function (it) { apply[it.action](state, it.payload, state.me); });
      changed();
      return state;
    });
  }

  // Make a change: show it right away, then send it (now, or later when there's signal).
  function send(action, payload) {
    if (demo) {
      var item = { action: action, payload: payload };
      var res = demoServer(item);
      if (!res.ok) { notices.push({ item: item, result: res }); changed(); return Promise.resolve(res); }
      apply[action](state, payload, state.me); put(K.demo, state); changed();
      return Promise.resolve({ ok: true });
    }
    apply[action](state, payload, state.me);
    var box = get(K.outbox, []); box.push({ id: U.newId(), me: state.me, action: action, payload: payload, at: Date.now() });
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
  function flush() {
    if (demo || flushing || !navigator.onLine || !signedIn()) return Promise.resolve({ ok: true, queued: true });
    var box = pending().filter(function (it) { return !it.held; });
    if (!box.length) return Promise.resolve({ ok: true });
    flushing = true;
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
    }, function () { flushing = false; return { ok: true, queued: true }; });
  }
  function markHeld(id, r) { put(K.outbox, get(K.outbox, []).map(function (x) { return x.id === id ? Object.assign({}, x, { held: r }) : x; })); }
  function dropFromOutbox(id) { put(K.outbox, get(K.outbox, []).filter(function (x) { return x.id !== id; })); }

  // Photos are too big for the offline outbox, so they go straight to the server (signal needed).
  // Resolves with the server's answer; rejects when there's no signal.
  function call(action, payload) { return post(action, payload, 120000); } // photos are big: allow 2 minutes
  // Put a saved photo in the local copy (rec), or take one out (removed = true).
  function setPhoto(rec, removed) {
    state.photos = (state.photos || []).filter(function (x) { return x.id !== rec.id; });
    if (!removed) state.photos.push(rec);
    if (demo) put(K.demo, state); else put(K.cache, state);
  }

  function requestCode(email) { return post("requestCode", { email: email }); }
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
    get state() { return state; }, get demo() { return demo; },
    load: load, refresh: refresh, send: send, call: call, setPhoto: setPhoto, flush: flush, pending: pending, takeNotices: takeNotices,
    reaskHeld: reaskHeld, resolveHeld: resolveHeld,
    requestCode: requestCode, verifyCode: verifyCode, signedIn: signedIn, signOut: signOut,
    onChange: function (f) { listeners.push(f); }
  };
})();
