// APP: start-up, the tab bar, and switching screens. Each screen lives in js/screens/.
// The address after "#" says which screen is showing: #crew, #log, #map, #scoops, #plan, #team, #person/ID/tab.
var App = (function () {
  "use strict";
  var h = U.h, root, screens = {};

  var ICONS = { // small hand-drawn icons (SVG paths), no icon library
    crew: "M3 20 9 8l4 7 2-3 6 8z",
    log: "M3 4h12v17H3z M6 9h6 M6 13h6 M6 17h3 M19.5 3v8 M15.5 7h8", // notepad with a plus: log a NEW trip
    map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14",
    badges: "M12 4a6 6 0 1 0 0.01 0z M8 15l-2 6 6-3 6 3-2-6",
    scoops: "M7 11a5 5 0 0 1 10 0z M7 11l5 10 5-10"
  };
  var TABS = [["crew", "CREW"], ["log", "LOG"], ["map", "MAP"], ["scoops", "SCOOPS"]];

  function icon(name) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", ICONS[name]); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "2"); p.setAttribute("stroke-linejoin", "round");
    s.appendChild(p); return s;
  }

  // Header for a screen. back = true shows a "< BACK" button.
  // The LOOK button (top right, same spot on every screen) opens the skin picker. DEMO mode only.
  function top(title, sub, back) {
    var onSkins = location.hash === "#skins";
    return h("header", { class: "top" },
      back ? h("button", { class: "back", onclick: goBack }, "< BACK") : null,
      h("h1", null, title), sub ? h("p", null, sub) : null,
      onSkins || !Skins.demo ? null : h("button", { class: "skin-btn", "aria-label": "Change the look", onclick: function () { location.hash = "#skins"; } }, "LOOK"));
  }

  // BACK: the previous screen, or home if the app was opened straight onto this one.
  var depth = 0;
  function goBack() { if (depth > 1) history.back(); else location.replace("#crew"); }

  function route() {
    depth++;
    var hash = location.hash.replace(/^#/, "") || "crew", parts = hash.split("/"), name = parts[0];
    Array.prototype.forEach.call(document.querySelectorAll(".veil"), function (v) { v.remove(); }); // close open panels
    if (!Data.signedIn()) return SignIn.show(root);
    if (!Object.prototype.hasOwnProperty.call(screens, name)) name = "crew";
    U.clear(root);
    var view = screens[name](parts.slice(1));
    root.appendChild(view.top);
    root.appendChild(unsent = h("button", { type: "button", class: "unsent hidden", onclick: sendNow }));
    drawUnsent();
    root.appendChild(view.body);
    var tab = TABS.some(function (t) { return t[0] === name; }) ? name : (name === "plan" || name === "person" || name === "team" ? "crew" : "");
    root.appendChild(h("nav", { class: "tabs", "aria-label": "Main" }, TABS.map(function (t) {
      return h("a", { href: "#" + t[0], "aria-current": t[0] === tab ? "page" : null }, icon(t[0]), t[1]);
    })));
    if (view.after) view.after();
  }

  // A strip under the header on every screen while changes are still on this phone only. Tap to try sending now.
  var unsent = null;
  function drawUnsent() {
    if (!unsent) return;
    var n = Data.pending().length;
    unsent.classList.toggle("hidden", !n);
    U.clear(unsent);
    if (n) { unsent.appendChild(h("b", null, n + " CHANGE" + (n > 1 ? "S" : "") + " NOT SENT YET")); unsent.appendChild(h("span", null, "SEND NOW")); }
  }
  function sendNow() {
    unsent.disabled = true;
    Data.flush().then(function () {
      unsent.disabled = false; drawUnsent();
      if (Data.pending().length) toast("Still not sent. It will keep trying when there's signal.");
    });
  }

  // Slide-up panel. Returns a close() function; close.panel is the panel itself (for a background picture).
  function sheet(title, content, cls) {
    var veil = h("div", { class: "veil", role: "dialog", "aria-modal": "true", "aria-label": title });
    function close() { if (veil.parentNode) veil.parentNode.removeChild(veil); }
    veil.addEventListener("click", function (e) { if (e.target === veil) close(); });
    var panel = h("div", { class: "sheet" + (cls ? " " + cls : "") },
      h("button", { class: "close btn light", onclick: close, "aria-label": "Close" }, "X"),
      h("h2", { style: "margin-top:6px" }, title), content);
    veil.appendChild(panel);
    document.body.appendChild(veil);
    close.panel = panel;
    return close;
  }

  function toast(msg) {
    var t = h("div", { class: "toast", role: "status" }, msg);
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3500);
  }

  function person(id) { return Data.state.people.filter(function (p) { return p.id === id; })[0] || { id: id, name: "Someone" }; }
  function hikers() { return Data.state.people.filter(function (p) { return p.hiker !== "N"; }); }
  function canActFor(id) {
    var me = Data.state.me;
    return id === me || Data.state.people.some(function (p) { return p.id === id && p.managed_by === me; });
  }

  // Problems that came back from the server after sending the outbox.
  function showNotices() {
    Data.takeNotices().forEach(function (n) {
      if (n.result.code === "duplicate") return Join.offer(n.item, n.result);
      if (n.retry) return toast("Kept on this phone. It will send when the server answers.");
      toast("Not saved: " + (n.result.error || "the server said no."));
    });
  }

  function start() {
    root = document.getElementById("app");
    screens = { crew: Crew.view, person: Person.view, team: Team.view, log: Log.view, plan: Plan.view, map: MapScreen.view, scoops: Scoops.view, skins: Skins.view };
    Data.load();
    Data.onChange(function () { showNotices(); drawUnsent(); });
    window.addEventListener("hashchange", route);
    route();
    Data.reaskHeld(); // a "join that trip?" question left unanswered last time
    Data.refresh().then(route, function () { /* offline or signed out: show what we have */ });
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
  }

  return { start: start, route: route, top: top, sheet: sheet, toast: toast, person: person, hikers: hikers, canActFor: canActFor, icon: icon };
})();
