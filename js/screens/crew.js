// @ts-check
// CREW (the starting page, owner's layout Dec 8 2026): one tile per hiker, two columns. Each person taps their own
// tile to open their page. The tile shows their profile picture (js/faces.js), their trail name (owner, Dec 9 2026:
// the photo already shows who it is; real name if they have no trail name yet) and peaks bagged out of 46.
// Pictures are changed from the hiker's page, under "Update profile" (owner, Dec 10 2026: no more press and hold).
var Crew = (function () {
  "use strict";
  var h = U.h;

  // One "choose / remove" pair for a picture slot: "profile" (the tile photo) or "head" (the cut-out head that floats on
  // trips; made with the iPhone's own cut-out: press and hold the person in Photos, then Share > Save Image).
  /** @param {Person} p @param {"profile" | "head"} peak @param {string[]} labels @param {() => void} done */
  function slot(p, peak, labels, done) {
    var mine = Photos.find(p.id, peak);
    var pick = h("input", { type: "file", accept: peak === "head" ? "image/png,image/*" : "image/*", "aria-hidden": "true", tabindex: "-1", hidden: true });
    var add = h("button", { type: "button", class: "btn light wide mt", onclick: function () { pick.click(); } }, mine ? labels[1] : labels[0]);
    pick.addEventListener("change", function () {
      var f = pick.files && pick.files[0];
      if (!f) return;
      add.disabled = true; add.textContent = "Sending...";
      Photos.save(p.id, peak, f).then(done, function (e) {
        add.disabled = false; add.textContent = mine ? labels[1] : labels[0]; pick.value = "";
        App.toast(e && e.name === "TypeError" ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
      });
    });
    return h("div", null, pick, add, mine ? h("button", { type: "button", class: "btn light wide mt", onclick: function () {
      Photos.remove(p.id, peak).then(done, function (e) { App.toast((e && e.message) || "That didn't work."); });
    } }, labels[2]) : null);
  }

  // Picture controls for "Update profile" on the hiker's page: the tile photo and the head cut-out. done() redraws.
  /** @param {Person} p @param {() => void} done */
  function pictureControls(p, done) {
    return h("div", null,
      h("div", { class: "row center mt" }, Faces.paint(h("span", { class: "face big", "aria-hidden": "true" }), p),
        Photos.find(p.id, "head") ? h("span", { class: "face-big-gap" }, Faces.head(p)) : null),
      slot(p, "profile", ["Choose a profile picture", "Choose a new profile picture", "Remove profile picture"], done),
      slot(p, "head", ["Add a head cut-out", "Change head cut-out", "Remove head cut-out"], done),
      Data.demo ? null : readyHeads(p, done));
  }

  // Ready-made heads (owner, Dec 11 2026): cut from the crew's photos and kept in the owner's Drive. A button opens a
  // grid of the ones named for this hiker; tapping one makes it their head cut-out. No button if they have none.
  /** @param {Person} p @param {() => void} done */
  function readyHeads(p, done) {
    var box = h("div", null), open = false;
    var btn = h("button", { type: "button", class: "btn light wide mt", hidden: true, "aria-expanded": "false", onclick: function () {
      open = !open; btn.setAttribute("aria-expanded", String(open)); box.hidden = !open;
      if (open && !box.firstChild) fill();
    } }, "Pick a ready-made head");
    box.hidden = true;
    /** @type {string[]} */ var ids = [];
    Photos.heads(p.id).then(function (list) { ids = list; btn.hidden = !ids.length; }).catch(function () {});
    function fill() {
      box.appendChild(h("div", { class: "head-grid" }, ids.map(function (id) {
        var img = h("img", { alt: "", hidden: true });
        img.onload = function () { img.hidden = false; };
        Photos.headUrl(p.id, id).then(function (u) { img.src = u; }).catch(function () { b.disabled = true; });
        var b = h("button", { type: "button", class: "head-pick", "aria-label": "Use this head" }, img);
        b.addEventListener("click", function () {
          b.disabled = true; b.classList.add("busy");
          Photos.pickHead(p.id, id).then(done, function (e) {
            b.disabled = false; b.classList.remove("busy");
            App.toast(e && e.name === "TypeError" ? "No signal. Try again when you have signal." : (e && e.message) || "That didn't work.");
          });
        });
        return b;
      })));
    }
    return h("div", null, btn, box);
  }

  // A small mountain drawn as a picture for the peaks tag.
  function mountain() {
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 12 10"); svg.setAttribute("width", "12"); svg.setAttribute("height", "10"); svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", "M0.5 9.5L4.5 2l2 3.2L8 3l3.5 6.5z"); path.setAttribute("fill", "currentColor");
    svg.appendChild(path); return svg;
  }

  /** @param {string} name @param {string} cls @param {string} alt */
  function patchImg(name, cls, alt) {
    var img = h("img", { class: cls, alt: alt, hidden: true });
    img.onload = function () { img.hidden = false; };
    img.onerror = function () { img.remove(); };
    Photos.patch(name).then(function (u) { img.src = u; }).catch(function () { img.remove(); });
    return img;
  }
  /** @param {boolean} winter */
  function patches(winter) {
    return h("span", { class: "crew-patches" + (winter ? " has-winter" : "") },
      patchImg("46r", "crew-patch", "46-R"), winter ? patchImg("winter", "crew-rocker", "Winter 46-R") : null);
  }

  /** @param {Person} p */
  function tile(p) {
    var s = Rules.personStats(Data.state, p.id), shown = p.trail || p.name;
    var t = h("a", { class: "crew-tile", href: "#person/" + p.id,
      "aria-label": shown + (p.trail ? " (" + p.name + ")" : "") + ", " + s.count + " of 46 peaks, " + s.winterCount + " of 46 in winter. Open their page." },
      Faces.paint(h("span", { class: "crew-pic", "aria-hidden": "true" }), p),
      // All 46 done: the 46-R patch in the bottom right corner; all 46 in winter adds the winter rocker under it
      // (owner, Dec 9 and Dec 10 2026). The pictures come from the owner's Drive, never the public repo.
      s.count >= 46 ? patches(s.winterCount >= 46) : null,
      // Counts as two coloured tags in the top left: green "39/46" with a mountain, light blue "10 W" with a snowflake
      // (owner picked option B of three mock-ups, Dec 10 2026: clear, and covers little of the photo).
      h("span", { class: "crew-tags" }, h("span", { class: "crew-tag peaks" }, mountain(), s.count + "/46"),
        h("span", { class: "crew-tag winter" }, Trips.snow(12, "currentColor"), s.winterCount + " W")),
      h("span", { class: "crew-foot" }, h("b", null, shown)));
    return t;
  }

  // Fun facts (owner, Dec 9 2026: round 16 replaced the logo with them, round 17 moved them under the tiles). One sourced fact from data/facts.js; tap it for the
  // next one. Facts that talk about the app itself are skipped. The source sits under it as a small link.
  // Trail tips (data/tips.js, owner Dec 10-11 2026) are mixed in: one tip after every two facts, under their own label.
  var factAt = -1;
  /** A fact or a tip as the Crew page shows it. @typedef {{ text: string, src?: string, tip?: boolean, by?: string }} Item */
  /** @returns {Item[]} */
  function mixed() {
    var fs = (typeof FACTS !== "undefined" ? FACTS : []).filter(function (f) { return !/this app/i.test(f.text); });
    // Tips from different people take turns, then tips and facts are spread evenly through the list.
    /** @type {Record<string, Item[]>} */ var groups = {};
    /** @type {string[]} */ var order = [];
    /** @type {Item[]} */ var ts = [];
    (typeof TIPS !== "undefined" ? TIPS : []).map(tip).forEach(function (x) {
      if (!groups[x.by]) { groups[x.by] = []; order.push(x.by); }
      groups[x.by].push(x);
    });
    for (var more = true; more;) {
      more = false;
      order.forEach(function (k) { var next = groups[k].shift(); if (next) { ts.push(next); more = true; } });
    }
    /** @type {Item[]} */ var out = [];
    var fi = 0, ti = 0, F = fs.length, T = ts.length;
    while (fi < F || ti < T) {
      if (ti < T && (fi >= F || ti * F <= fi * T - T)) out.push(ts[ti++]); else out.push(fs[fi++]);
    }
    return out;
  }
  /** @param {string | { by?: string, text: string }} x */
  function tip(x) { return typeof x === "string" ? { text: x, tip: true, by: "A" } : { text: x.text, tip: true, by: x.by || "" }; }
  // "Tips from <trail name>" for the crew member whose Roster `tips` cell holds the tip's letter (an old "Y" = "A"),
  // else the plain label. Names stay on the private sheet (owner, Dec 10 2026).
  /** @param {string | undefined} letter */
  function tipsLabel(letter) {
    if (!letter) return TIPS_LABEL;
    var by = Data.state.people.filter(function (p) {
      var v = String(p.tips || "").trim().toUpperCase(); return v === letter || (letter === "A" && v === "Y");
    })[0];
    return by ? "Tips from " + (by.trail || by.name) : TIPS_LABEL;
  }
  function facts() {
    var list = mixed();
    if (!list.length) return h("h1", { class: "app-name" }, "Peak Baggers");
    if (factAt < 0) factAt = Math.floor(Math.random() * list.length);
    var kicker = h("span", { class: "fact-kicker" });
    var text = h("p", { class: "fact-text", "aria-live": "polite" }), src = h("a", { class: "fact-src", target: "_blank", rel: "noopener" });
    function show() {
      var f = list[factAt % list.length];
      kicker.textContent = f.tip ? tipsLabel(f.by) : "Did you know?";
      text.textContent = f.text;
      src.hidden = !f.src;
      if (f.src) { src.href = f.src; src.textContent = "Source: " + new URL(f.src).hostname.replace(/^www\./, ""); }
    }
    show();
    var btn = h("button", { type: "button", class: "fact", "aria-label": "Fun fact or crew tip. Tap for another.", onclick: function () {
      factAt = (factAt + 1) % list.length; show();
    } }, kicker, text);
    return h("div", { class: "fact-box" }, btn, src);
  }

  function view() {
    var s = Data.state;
    // Most peaks first; ties by winter peaks, then by name so the order never jumps around.
    var people = App.hikers().map(function (p) { return { p: p, st: Rules.personStats(s, p.id) }; })
      .sort(function (a, b) { return b.st.count - a.st.count || b.st.winterCount - a.st.winterCount || (a.p.name < b.p.name ? -1 : 1); });
    // The tiles stretch to fill the screen down to the bottom row (owner, Dec 8 2026): one grid row per pair.
    var grid = h("div", { class: "crew-grid" }, people.map(function (x) { return tile(x.p); }));
    grid.style.gridTemplateRows = "repeat(" + Math.max(1, Math.ceil(people.length / 2)) + ", minmax(140px, 1fr))";
    // Round 17 (owner, Dec 9 2026): the fun fact sits under the tiles, full width.
    // "Select your profile" above the tiles (owner, Dec 9 2026; an owner-requested exception to the no-explainers rule).
    var body = h("main", { class: "screen crew" }, h("p", { class: "crew-hint" }, "Select your profile"), grid, facts());
    // The start page carries the app's name at the top (owner, Dec 8 2026); the other main screens have no title.
    // Round 16 (owner, Dec 9 2026): fun facts replaced the "Peak Baggers" logo at the top.
    var top = h("header", { class: "top bare crew-top" }, h("h1", { class: "sr-only" }, "Peak Baggers"));
    return { top: top, body: body };
  }
  return { view: view, pictureControls: pictureControls };
})();
