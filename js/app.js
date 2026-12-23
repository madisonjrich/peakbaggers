// @ts-check
// APP: start-up, the tab bar, and switching screens. Each screen lives in js/screens/.
// The address after "#" says which screen is showing: #crew (home), #trips[/other], #log, #other (log another trip), #map, #scoops, #plan, #person/ID[/peaks|trips|patches].
var App = (function () {
  "use strict";
  var h = U.h;
  /** @type {HTMLElement} */ var root;
  /** @type {Record<string, ScreenFn>} */ var screens = {};

  /** @type {Record<string, string>} */
  var ICONS = { // small hand-drawn icons (SVG paths), no icon library
    peaks: "M4 19 10.5 6 15 14l2.5-3.5L21 19z", // from the Juice design
    trips: "M5 20c3-1 4-4 6-6s5-2 6-5 1-4 2-5 M4 20h3 M17 4h3", // a winding trail
    crew: "M6 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M3 19a6 6 0 0 1 12 0 M14.5 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0 M16 19h5a4.5 4.5 0 0 0-4.5-4.5",
    plus: "M12 5v14 M5 12h14",
    up: "M6 15l6-6 6 6",
    down: "M6 9l6 6 6-6",
    close: "M6 6l12 12 M18 6 6 18",
    log: "M3 4h12v17H3z M6 9h6 M6 13h6 M6 17h3 M19.5 3v8 M15.5 7h8", // notepad with a plus: log a NEW trip
    map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14",
    badges: "M12 4a6 6 0 1 0 0.01 0z M8 15l-2 6 6-3 6 3-2-6",
    scoops: "M7 11a5 5 0 0 1 10 0z M7 11l5 10 5-10",
    hike: "M12 3.5a1.8 1.8 0 1 0 .01 0z M11 8l-2 5 3 2 1 6 M11 8l3 3 3 1 M9 13l-3 7 M14 9l-1 5" // a stick hiker: the Hiking Simulator tab
  };
  // Juice design (Dec 2026): Map, Trips, Crew, Scoops (Trips replaced Peaks, owner Dec 8 2026; Peaks moved to each
  // hiker's page). Crew is the starting page. The yellow + sits in the middle of the bottom row and opens
  // a menu: Plan a trip, Log a hike, Log some Stewart's Scoops (owner, Dec 8 2026).
  var TABS = [["map", "Map"], ["trips", "Trips"], ["crew", "Crew"], ["scoops", "Scoops"], ["hike", "Simulator", "hike/pick"]]; // Hiking Simulator last; always opens the list of hikes (owner, Dec 11 2026)
  var NEW = [["record", "Record a hike"], ["plan", "Plan a trip"], ["log", "Log a hike"], ["other", "Log another trip"], ["scoops", "Log some Stewart's Scoops"]]; // another trip = canoe, camping... (owner, Dec 15 2026) // Hiking Simulator moved to a button on Crew (owner, Dec 11 2026)

  /** @param {string} name */
  function icon(name) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", ICONS[name]); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "1.75"); p.setAttribute("stroke-linejoin", "round"); p.setAttribute("stroke-linecap", "round");
    s.appendChild(p); return s;
  }

  // Header for a screen. back = true shows a "< BACK" button.
  // The four main screens have no visible header at all, so they start at the top of the screen: the highlighted
  // icon in the bottom row already says where you are (owner, Dec 8 2026). The title stays for screen readers.
  /** @param {string} title @param {string} [sub] @param {boolean} [back] */
  function top(title, sub, back) {
    var here = location.hash.replace(/^#/, "").split("/")[0] || "crew";
    if (!back && TABS.some(function (t) { return t[0] === here; })) return h("header", { class: "top bare" }, h("h1", { class: "sr-only" }, title));
    return h("header", { class: "top" },
      // No Back button on screen: swipe right from the left edge instead (js/swipeback.js, owner Dec 9 2026).
      // The button stays for screen readers and keyboards.
      back ? h("button", { class: "back sr-only", onclick: goBack }, "Back") : null,
      h("h1", null, title), sub ? h("p", null, sub) : null);
  }

  // The yellow + in the bottom row: a short menu of things to add.
  function newMenu() {
    var close = sheet("Add", h("div", { class: "new-menu" }, NEW.map(function (n) {
      return h("a", { class: "btn wide", href: "#" + n[0], onclick: function () { close(); } }, n[1]);
    })), "new-sheet");
  }

  // BACK: the previous screen, or home if the app was opened straight onto this one.
  var depth = 0;
  function goBack() { if (depth > 1) history.back(); else location.replace("#crew"); }

  function route() {
    depth++;
    var hash = location.hash.replace(/^#/, "") || "crew", parts = hash.split("/"), name = parts[0];
    document.querySelectorAll(".veil").forEach(function (v) { v.remove(); }); // close open panels
    clearToasts(); // a map pop-up doesn't linger on the next screen
    if (!Data.signedIn()) return SignIn.show(root);
    if (!Object.prototype.hasOwnProperty.call(screens, name)) name = "crew";
    U.clear(root);
    var view = screens[name](parts.slice(1));
    root.appendChild(view.top);
    root.appendChild(unsent = h("button", { type: "button", class: "unsent hidden", onclick: sendNow }));
    drawUnsent();
    root.appendChild(view.body);
    var tab = TABS.some(function (t) { return t[0] === name; }) ? name : (name === "person" ? "crew" : name === "planned" || name === "tripdoc" || name === "other" ? "trips" : "");
    /** @type {HTMLElement[]} */
    var links = TABS.map(function (t) { return h("a", { href: "#" + (t[2] || t[0]), "aria-current": t[0] === tab ? "page" : null }, icon(t[0]), t[1]); });
    links.splice(2, 0, h("button", { type: "button", class: "log-btn", "aria-label": "Add: plan a trip, log a hike, log another trip, or log Stewart's", onclick: newMenu }, icon("plus")));
    // dock: a screen's own buttons, frozen just above the menu where a thumb reaches them (owner, Dec 9 2026, round 17).
    if (view.dock) root.appendChild(h("div", { class: "dock" }, view.dock));
    root.appendChild(h("nav", { class: "tabs", "aria-label": "Main" }, links));
    if (view.after) view.after();
  }

  // Coming back to the app (iPhone keeps it paused in the background for days): send anything waiting, then fetch
  // the crew's latest from the sheet, at most once a minute. The screen is redrawn only if something changed, and
  // never on screens where a redraw would lose what you're doing (typing on Log/Plan, the map's view, a game, an open panel).
  var lastRefresh = 0;
  var REDRAW_OK = ["crew", "person", "trips", "planned", "tripdoc", "scoops"];
  function resumeRefresh() {
    if (Data.demo || !Data.signedIn() || Date.now() - lastRefresh < 60000) return;
    lastRefresh = Date.now();
    var before = snapshot();
    Data.flush().then(function () { return Data.refresh(); }).then(function () {
      var name = (location.hash.replace(/^#/, "") || "crew").split("/")[0];
      var busy = document.querySelector(".veil") || (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
      if (snapshot() !== before && REDRAW_OK.indexOf(name) >= 0 && !busy) redraw();
    }, function () { /* offline or signed out: keep what we have */ });
  }
  // Draw the screen again in place, keeping the reader's place. Used after an edit made in a panel (a trip card's
  // press-and-hold edits) so the list behind it shows the change at once (owner, Dec 16 2026: a new trip nickname
  // didn't show on the trip button). Only when no panel is open and the screen is one that's safe to redraw.
  function redraw() {
    var name = (location.hash.replace(/^#/, "") || "crew").split("/")[0];
    if (REDRAW_OK.indexOf(name) < 0 || document.querySelector(".veil")) return;
    var old = root.querySelector(".screen"), y = old ? old.scrollTop : 0; // keep the reader's place
    depth--; // a redraw is not a new step for swipe-back
    route();
    var now = root.querySelector(".screen"); if (now) now.scrollTop = y;
  }
  // The data as text, minus the server's clock, so two reads can be compared.
  function snapshot() { return JSON.stringify(Object.assign({}, Data.state, { asOf: "" })); }

  // A strip under the header on every screen while changes are still on this phone only. Tap to try sending now.
  /** @type {HTMLButtonElement | null} */ var unsent = null;
  function drawUnsent() {
    if (!unsent) return;
    var n = Data.pending().length;
    unsent.classList.toggle("hidden", !n);
    U.clear(unsent);
    // While the phone is sending, say so calmly (the busy bar runs too); "not sent yet" only once a try has failed or waits.
    var going = Data.sending;
    unsent.classList.toggle("sending", going);
    if (n && going) unsent.appendChild(h("b", null, "Sending " + n + " change" + (n > 1 ? "s" : "") + "..."));
    else if (n) { unsent.appendChild(h("b", null, n + " change" + (n > 1 ? "s" : "") + " not sent yet")); unsent.appendChild(h("span", null, "Send now")); }
  }
  function sendNow() {
    var btn = unsent;
    if (!btn) return;
    btn.disabled = true;
    Data.flush().then(function () {
      if (btn) btn.disabled = false;
      drawUnsent();
      if (Data.pending().length) toast("Still not sent. It will keep trying when there's signal.");
    });
  }

  // Slide-up panel. Returns a close() function; close.panel is the panel itself (for a background picture).
  /** @param {string} title @param {Child} content @param {string} [cls] */
  function sheet(title, content, cls) {
    var veil = h("div", { class: "veil", role: "dialog", "aria-modal": "true", "aria-label": title });
    function close() { if (veil.parentNode) veil.parentNode.removeChild(veil); }
    veil.addEventListener("click", function (e) { if (e.target === veil) close(); });
    var panel = h("div", { class: "sheet" + (cls ? " " + cls : "") },
      h("button", { class: "close btn light", onclick: close, "aria-label": "Close" }, icon("close")),
      h("h2", { style: "margin-top:6px" }, title), content);
    veil.appendChild(panel);
    document.body.appendChild(veil);
    close.panel = panel;
    return close;
  }

  // ms: how long it stays (default 3.5 s). Gone at once when the screen changes (owner, Dec 9 2026).
  /** @param {Child} msg text, or a few pieces (a line with links) @param {number} [ms] */
  function toast(msg, ms) {
    var t = h("div", { class: "toast", role: "status" }, msg);
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms || 3500);
  }
  function clearToasts() { document.querySelectorAll(".toast").forEach(function (t) { t.remove(); }); }

  // Someone not on the roster (or no id at all) shows as "Someone".
  /** @param {Id | undefined} id @returns {Person} */
  function person(id) { return Data.state.people.filter(function (p) { return p.id === id; })[0] || { id: /** @type {Id} */ (id), name: "Someone" }; }
  function hikers() { return Data.state.people.filter(function (p) { return p.hiker !== "N"; }); }
  /** @param {Id} id */
  function canActFor(id) {
    var me = Data.state.me;
    return id === me || Data.state.people.some(function (p) { return p.id === id && p.managed_by === me; });
  }

  // Problems that came back from the server after sending the outbox.
  function showNotices() {
    Data.takeNotices().forEach(function (n) {
      if (!n.result.ok && n.result.code === "duplicate" && n.item.action === "saveTrip") return Join.offer(n.item, n.result); // only trips can be duplicates
      if (n.retry) return toast("Kept on this phone. It will send when the server answers.");
      toast("Not saved: " + (n.result.error || "the server said no."));
    });
  }

  function start() {
    root = /** @type {HTMLElement} */ (document.getElementById("app"));
    screens = { trips: Trips.view, crew: Crew.view, person: Person.view, log: Log.view, other: OtherLog.view, plan: Plan.view, planned: Planned.view, tripdoc: TripDoc.view, map: MapScreen.view, record: Record.view, scoops: Scoops.view, hike: Hike.view };
    Data.load();
    // Notices wait a moment, so a screen change that comes with a save (Log goes straight to the hiker's page) can't close them.
    Data.onChange(function () { setTimeout(showNotices, 80); drawUnsent(); });
    window.addEventListener("hashchange", route);
    // iPhone slides the whole page up to keep a text box above the keyboard, and doesn't always slide it back
    // (worst when you leave the app with the keyboard open). The app never scrolls as a page, so put it back.
    function unshift() { if (window.scrollY || document.documentElement.scrollTop) window.scrollTo(0, 0); }
    document.addEventListener("focusout", function () { setTimeout(unshift, 100); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) { setTimeout(unshift, 100); resumeRefresh(); } });
    window.addEventListener("pageshow", unshift);
    route();
    Tracker.wake(); // a hike still being recorded when the app was closed (js/tracker.js)
    Data.reaskHeld(); // a "join that trip?" question left unanswered last time
    lastRefresh = Date.now();
    Data.refresh().then(route, function () { /* offline or signed out: show what we have */ });
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
  }

  return { start: start, route: route, redraw: redraw, top: top, sheet: sheet, toast: toast, clearToasts: clearToasts, person: person, hikers: hikers, canActFor: canActFor, icon: icon };
})();
