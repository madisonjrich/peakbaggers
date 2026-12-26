// @ts-check
// CREW (the starting page, owner's layout Dec 8 2026): one tile per hiker, two columns. Each person taps their own
// tile to open their page. The tile shows their profile picture (js/faces.js), their trail name (owner, Dec 9 2026:
// the photo already shows who it is; real name if they have no trail name yet) and peaks bagged out of 46.
// Pictures are changed from the hiker's page, under "Update profile" (owner, Dec 10 2026: no more press and hold).
var Crew = (function () {
  "use strict";
  var h = U.h;

  /** @param {unknown} e */
  function fail(e) {
    var x = /** @type {{ name?: string, message?: string } | null} */ (e);
    App.toast(x && x.name === "TypeError" ? "No signal. Try again when you have signal." : (x && x.message) || "That didn't work.");
  }

  // The profile picture (the Crew tile photo): choose / choose a new one / remove.
  /** @param {Person} p @param {() => void} done */
  function profileSlot(p, done) {
    var mine = Photos.find(p.id, "profile"), label = mine ? "Choose a new profile picture" : "Choose a profile picture";
    var pick = h("input", { type: "file", accept: "image/*", "aria-hidden": "true", tabindex: "-1", hidden: true });
    var add = h("button", { type: "button", class: "btn light wide mt", onclick: function () { pick.click(); } }, label);
    pick.addEventListener("change", function () {
      var f = pick.files && pick.files[0];
      if (!f) return;
      add.disabled = true; add.textContent = "Sending...";
      Photos.save(p.id, "profile", f).then(done, function (e) { add.disabled = false; add.textContent = label; pick.value = ""; fail(e); });
    });
    return h("div", null, pick, add, mine ? h("button", { type: "button", class: "btn light wide mt", onclick: function () {
      Photos.remove(p.id, "profile").then(done, fail);
    } }, "Remove profile picture") : null);
  }

  // The avatar (peak "head": a see-through head that floats on trips; owner, Dec 11 2026: called "avatar"). "Choose avatar"
  // opens a grid: the ready-made heads cut from the crew's photos (kept in the owner's Drive, only the ones named for this
  // hiker) and an Upload tile for their own see-through PNG (the iPhone's cut-out: press and hold the person in Photos).
  /** @param {Person} p @param {() => void} done */
  function avatarSlot(p, done) {
    var mine = Photos.find(p.id, "head"), open = false;
    var pick = h("input", { type: "file", accept: "image/png,image/*", "aria-hidden": "true", tabindex: "-1", hidden: true });
    var up = h("button", { type: "button", class: "head-pick head-upload", onclick: function () { pick.click(); } }, "Upload");
    var grid = h("div", { class: "head-grid", hidden: true }, up);
    var btn = h("button", { type: "button", class: "btn light wide mt", "aria-expanded": "false", onclick: function () {
      open = !open; btn.setAttribute("aria-expanded", String(open)); grid.hidden = !open;
      if (open && !loaded) { loaded = true; Photos.heads(p.id).then(function (ids) { ids.forEach(function (id) { grid.insertBefore(ready(id), up); }); }).catch(fail); }
    } }, mine ? "Change avatar" : "Choose avatar");
    var loaded = false;
    pick.addEventListener("change", function () {
      var f = pick.files && pick.files[0];
      if (!f) return;
      up.disabled = true; up.textContent = "Sending...";
      Photos.save(p.id, "head", f).then(done, function (e) { up.disabled = false; up.textContent = "Upload"; pick.value = ""; fail(e); });
    });
    /** @param {string} id */
    function ready(id) {
      var img = h("img", { alt: "", hidden: true });
      var b = h("button", { type: "button", class: "head-pick", "aria-label": "Use this avatar" }, img);
      img.onload = function () { img.hidden = false; };
      Photos.headUrl(p.id, id).then(function (u) { img.src = u; }).catch(function () { b.disabled = true; });
      b.addEventListener("click", function () {
        b.disabled = true; b.classList.add("busy");
        Photos.pickHead(p.id, id).then(done, function (e) { b.disabled = false; b.classList.remove("busy"); fail(e); });
      });
      return b;
    }
    return h("div", null, pick, btn, grid, mine ? h("button", { type: "button", class: "btn light wide mt", onclick: function () {
      Photos.remove(p.id, "head").then(done, fail);
    } }, "Remove avatar") : null);
  }

  // Picture controls for "Update profile" on the hiker's page: the tile photo and the avatar. done() redraws.
  /** @param {Person} p @param {() => void} done */
  function pictureControls(p, done) {
    return h("div", null,
      h("div", { class: "row center mt" }, Faces.paint(h("span", { class: "face big", "aria-hidden": "true" }), p),
        Photos.find(p.id, "head") ? h("span", { class: "face-big-gap" }, Faces.head(p)) : null),
      profileSlot(p, done), avatarSlot(p, done));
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
  /** A fact or a tip as the Crew page shows it. @typedef {{ text: string, src?: string, srcName?: string, tip?: boolean, by?: string, kind?: string, section?: string }} Item */
  /** @returns {Item[]} */
  function mixed() {
    var fs = (typeof FACTS !== "undefined" ? FACTS : []).filter(function (f) { return !/this app/i.test(f.text); });
    // Tips from different people take turns, then tips and facts are spread evenly through the list.
    /** @type {Record<string, Item[]>} */ var groups = {};
    /** @type {string[]} */ var order = [];
    /** @type {Item[]} */ var ts = [];
    (typeof TIPS !== "undefined" ? TIPS : []).map(tip).forEach(function (x) {
      var k = x.by || "";
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(x);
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
  // A sourced tip (its own `section`, e.g. "ADK Winter School") keeps its source link and takes turns like a person.
  /** @param {string | { by?: string, kind?: string, section?: string, src?: string, srcName?: string, text: string }} x @returns {Item} */
  function tip(x) {
    if (typeof x === "string") return { text: x, tip: true, by: "A" };
    return { text: x.text, tip: true, by: x.section ? "section:" + x.section : x.by || "", kind: x.kind, section: x.section, src: x.src, srcName: x.srcName };
  }
  // "Tip from Buzz:" / "Tip from Sparky:" ("Reminder from Sparky:" for kind "reminder"), from the letter's trail name in
  // TIP_NAMES (data/tips.js; owner, Dec 18 2026). A letter not listed there falls back to the crew member whose Roster `tips`
  // cell holds it (an old "Y" = "A"), then to the plain label. Real names stay on the private sheet (owner, Dec 10 2026).
  /** @param {string | undefined} letter @param {string} [kind] */
  function tipsLabel(letter, kind) {
    if (!letter) return TIPS_LABEL;
    var name = TIP_NAMES[letter];
    if (!name) {
      var by = Data.state.people.filter(function (p) {
        var v = String(p.tips || "").trim().toUpperCase(); return v === letter || (letter === "A" && v === "Y");
      })[0];
      name = by ? by.trail || by.name : "";
    }
    return name ? (kind === "reminder" ? "Reminder from " : "Tip from ") + name + ":" : TIPS_LABEL;
  }
  // "Wikipedia: Esther Mountain" from a Wikipedia link; otherwise the site and the page, e.g. "adk46er.org: winter hiking".
  /** @param {string} url @returns {string} */
  function sourceName(url) {
    // An Internet Archive copy names the page it saved, plus the year: "members.aol.com: tid (archived 1999)".
    var arch = /^https:\/\/web\.archive\.org\/web\/(\d{4})\d*\/(.+)$/.exec(url);
    if (arch) return sourceName(/^https?:/.test(arch[2]) ? arch[2] : "http://" + arch[2]) + " (archived " + arch[1] + ")";
    var u = new URL(url), site = u.hostname.replace(/^www\./, "");
    var last = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() || "").replace(/\.[a-z]+$/i, "").replace(/[_-]+/g, " ");
    if (/wikipedia\.org$/.test(site)) return "Wikipedia: " + last;
    return last ? site + ": " + last : site;
  }
  function facts() {
    var list = mixed();
    if (!list.length) return h("h1", { class: "app-name" }, "Peak Baggers");
    if (factAt < 0) factAt = Math.floor(Math.random() * list.length);
    var kicker = h("span", { class: "fact-kicker" });
    var text = h("p", { class: "fact-text", "aria-live": "polite" }), src = h("a", { class: "fact-src", target: "_blank", rel: "noopener" });
    function show() {
      var f = list[factAt % list.length];
      kicker.textContent = f.section || (f.tip ? tipsLabel(f.by, f.kind) : "Did you know?");
      text.textContent = f.text;
      // Crew tips have no source: hide the link (the CSS display rule had beaten the hidden attribute, so tips showed the
      // last fact's source; owner, Dec 11 2026). Facts name their own page, not just the website.
      src.style.display = f.src ? "" : "none";
      if (f.src) { src.href = f.src; src.textContent = "Source: " + (f.srcName || sourceName(f.src)); } else src.removeAttribute("href");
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
    var body = h("main", { class: "screen crew" }, h("p", { class: "crew-hint" }, "Select your profile"), grid, facts(), h("p", { class: "app-version" }, "Version " + PB_VERSION));
    // The start page carries the app's name at the top (owner, Dec 8 2026); the other main screens have no title.
    // Round 16 (owner, Dec 9 2026): fun facts replaced the "Peak Baggers" logo at the top.
    var top = h("header", { class: "top bare crew-top" }, h("h1", { class: "sr-only" }, "Peak Baggers"));
    return { top: top, body: body };
  }
  return { view: view, pictureControls: pictureControls };
})();
