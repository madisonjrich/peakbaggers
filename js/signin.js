// @ts-check
// SIGN IN: email -> 6-digit code -> signed in on this phone for 90 days.
// This is the only screen someone who is not on the crew list ever sees. No names, no data.
var SignIn = (function () {
  "use strict";
  var h = U.h;

  /** @param {HTMLElement} root */
  function show(root) {
    U.clear(root);
    var email = h("input", { type: "email", id: "email", autocomplete: "email", inputmode: "email", required: true });
    var code = h("input", { type: "text", id: "code", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", pattern: "[0-9]*" });
    var msg = h("p", { class: "small mt", role: "status" });
    var step2 = h("div", { class: "hidden" },
      h("label", { for: "code" }, "Code from the email"), code,
      h("button", { class: "btn wide mt", onclick: verify }, "Sign in"),
      h("button", { class: "btn light wide mt", onclick: function () { step2.classList.add("hidden"); step1.classList.remove("hidden"); } }, "Use a different email"));
    var step1 = h("div", null,
      h("label", { for: "email" }, "Your email"), email,
      h("button", { class: "btn wide mt", onclick: ask }, "Email me a code"));

    function ask() {
      var v = email.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { msg.textContent = "That doesn't look like an email address."; return; }
      msg.textContent = "Sending...";
      Data.requestCode(v).then(function (r) {
        if (!r.ok) { msg.textContent = r.error; return; }
        msg.textContent = "If that email is on the crew list, a code is on its way. Check spam too.";
        step1.classList.add("hidden"); step2.classList.remove("hidden"); code.focus();
      }, function () { msg.textContent = "No connection. Try again when you have signal."; });
    }
    function verify() {
      msg.textContent = "Checking...";
      Data.verifyCode(email.value.trim(), code.value.trim()).then(function (r) {
        if (!r.ok) { msg.textContent = r.error; return; }
        location.hash = "#crew";
        Data.refresh().then(App.route, App.route);
      }, function () { msg.textContent = "No connection. Try again when you have signal."; });
    }

    root.appendChild(h("header", { class: "top" }, h("h1", null, "Peak Baggers"), h("p", null, h("span", { class: "caps" }, "Adirondack High Peaks"))));
    root.appendChild(h("main", { class: "screen" },
      h("div", { class: "card" }, h("h3", { class: "caps" }, "Sign in"), step1, step2, msg),
      h("p", { class: "fine" }, "Crew only. A 6-digit code comes by email. This phone then stays signed in for 90 days.")));
  }
  return { show: show };
})();

// JOIN: when two people log the same hike, the second one is offered to join the first.
var Join = (function () {
  "use strict";
  var h = U.h;
  // item = the trip that was held back; res = the server's answer (which trip it matches, who logged it).
  /** @param {Extract<Change, { action: "saveTrip" }> & { id?: Id }} item @param {Extract<ServerResult, { code: "duplicate" }>} res */
  function offer(item, res) {
    var s = Data.state, p = item.payload;
    var trip = s.trips.filter(function (t) { return t.id === res.trip; })[0];
    var mineToo = res.by === s.me, by = mineToo ? "You" : App.person(res.by).name;
    var close = App.sheet("Already logged", h("div", null,
      h("p", null, by + " already logged a trip on " + U.niceDate(trip ? trip.start : p.trip.start) +
        " with some of the same peaks. " + (mineToo ? "Add this to that trip" : "Join that trip") + " instead of making a second one?"),
      h("button", { class: "btn wide mt", onclick: join }, mineToo ? "Add to my earlier trip" : "Join " + by + "'s trip"),
      h("button", { class: "btn light wide mt", onclick: separate }, "No, keep mine separate"),
      h("p", { class: "fine" }, "Your trip is saved on this phone until you choose.")));
    // Joining only ADDS your climbs (and anyone's you log for). The other trip's details are never changed.
    function join() {
      var mine = p.climbs.filter(function (/** @type {ClimbIn} */ c) { return App.canActFor(c.person); });
      // Any box filled in carries the note over (before Dec 11 2026 only the note text did: a snack or gear alone was lost).
      var n = p.note, note = n && (n.text || n.snack || n.gear || n.lessons || n.leave) ? Object.assign({}, n, { id: U.newId() }) : undefined;
      Data.resolveHeld(item.id);
      Data.send("joinTrip", { trip: res.trip, climbs: mine, note: note });
      close(); App.toast("Joined."); App.route();
    }
    function separate() {
      Data.resolveHeld(item.id);
      Data.send("saveTrip", Object.assign({}, p, { force: true }));
      close(); App.route();
    }
  }
  return { offer: offer };
})();
