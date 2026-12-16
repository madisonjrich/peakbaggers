// @ts-check
// HIKING SIMULATOR: DEVELOPER MODE (owner, Dec 12 2026: "Turn on developer mode in the app so I can drag and rearrange
// the order of accessories and cheat codes, and type in the steps, virtual peak, or real peak criteria"). Cheat codes are
// called Peak Power-ups since Dec 16 2026 (owner). Developer mode has its own button on the game screen (owner, Dec 16 2026). Also since Dec 16 2026: the new ideas (drafts in js/hikeitems.js) are
// tuned here first: rewrite any tagline, tick "In the game" to give a new idea to everyone, and try them on your own
// hiker; filter the lists (all, new ideas, needs a drawing, in the game).
// At the bottom of the "Pick your hiker" panel (js/hikesheet.js), for the sheet's owner (Roster role "owner") or in
// demo mode. "Save for everyone" sends the settings to the sheet's SimConfig tab (apps-script/SimConfig.gs; the server
// refuses anyone but the owner), and every phone uses them over the defaults in js/hikeitems.js.
// Settings about people live only on the private sheet, never in this public code: whose name signs the million dollar
// check, whose bike pedal is broken (owner's jokes, Dec 12 2026), who can't use sunglasses, and the crew's bird and rock
// experts (owner, Dec 16 2026; where the experts show in the app is still to be decided).
var HikeDev = (function () {
  "use strict";
  var h = U.h, openNow = false, show = "all"; // show = the list filter
  /** @type {SimConfig | null} */ var draft = null;

  /** the settings being edited: what's saved, or the defaults @returns {SimConfig} */
  function start() {
    var cfg = Data.state.simconfig || {};
    /** @type {Record<string, { by: string, need: number }>} */ var rules = {};
    HikeItems.gear().filter(function (k) { return !k.winter; }).concat(/** @type {any[]} */ (HikeItems.codes())).forEach(function (k) { rules[k.id] = { by: k.by, need: k.need }; });
    return { order: { gear: HikeItems.gear().filter(function (k) { return !k.winter; }).map(id), codes: HikeItems.codes().map(id) }, rules: rules, checkFrom: cfg.checkFrom || "", bikeBroken: (cfg.bikeBroken || []).slice(),
      live: (cfg.live || []).slice(), tags: Object.assign({}, cfg.tags || {}), birds: (cfg.birds || []).slice(), rocks: (cfg.rocks || []).slice(), noShades: (cfg.noShades || []).slice() };
  }
  /** @param {{ id: string }} k */
  function id(k) { return k.id; }

  /** who sees Developer mode: the sheet's owner (Roster role "owner"; the server sends canDev), or anyone in the demo */
  function allowed() { return Data.demo || !!Data.state.canDev; }
  // Testing switches, on this phone only (owner, Dec 16 2026: "Developer mode should let me unlock all of the
  // accessories, and then it should add buttons on the game screen ... for the peak power-ups ... all of them on the
  // screen at the same time, so I can go through quickly and test them each", plus a row for weather and a row for
  // interactions). unlockAll: every accessory, pack, colour and Peak Power-up open. tools: on the game screen every
  // unlocked Peak Power-up gets a button (one row, scroll sideways), and rows of weather and interaction buttons.
  var UNLOCK = "pb-dev-unlock", TOOLS = "pb-dev-tools";
  /** @param {string} k */
  function flag(k) { try { return allowed() && localStorage.getItem(k) === "1"; } catch (e) { return false; } }
  /** @param {string} k @param {boolean} v */
  function setFlag(k, v) { try { localStorage.setItem(k, v ? "1" : "0"); } catch (e) { /* private mode */ } }
  function unlockAll() { return flag(UNLOCK); }
  function tools() { return flag(TOOLS); }
  /** @param {() => void} redo redraws the whole panel @param {boolean} [always] its own panel (Dec 16 2026): open, no open/close button */
  function box(redo, always) {
    var wrap = h("div", { class: "gear-dev" });
    if (always && !openNow) { openNow = true; draft = start(); }
    var flip = h("button", { type: "button", class: "gear-off", "aria-expanded": String(openNow), onclick: function () { openNow = !openNow; draft = openNow ? start() : null; redo(); } },
      openNow ? "Close developer mode" : "Developer mode");
    if (!always) wrap.appendChild(flip);
    if (!openNow) return wrap;
    var d = draft || (draft = start()), said = h("p", { class: "gear-said", "aria-live": "polite" });
    /** @type {Record<string, Gear | Power>} */ var items = {};
    /** @param {Gear | Power} k */ function add(k) { items[k.id] = k; }
    HikeItems.GEAR.forEach(add); HikeItems.POWERS.forEach(add);
    var order = d.order || (d.order = {}), rules = d.rules || (d.rules = {});
    var tryBox = /** @type {HTMLInputElement} */ (h("input", { type: "checkbox" }));
    tryBox.checked = HikeItems.trying();
    tryBox.addEventListener("change", function () { HikeItems.setTrying(tryBox.checked); redo(); });
    /** a switch kept on this phone @param {string} k @param {string} label */
    function sw(k, label) {
      var cb = /** @type {HTMLInputElement} */ (h("input", { type: "checkbox" })); cb.checked = flag(k);
      cb.addEventListener("change", function () { setFlag(k, cb.checked); redo(); });
      return h("label", { class: "gear-flip" }, cb, " " + label);
    }
    var drafts = HikeItems.GEAR.filter(isNew).length + HikeItems.POWERS.filter(isNew).length;
    var inGame = (d.live || []).length;
    wrap.append(
      always ? "" : h("p", { class: "gear-demo-h" }, "Developer mode"),
      h("h4", null, "Testing (this phone only)"),
      sw(UNLOCK, "Unlock everything"),
      sw(TOOLS, "Test buttons on the game screen: every Peak Power-up, weather, interactions"),
      h("label", { class: "gear-flip" }, tryBox, " Try the new ideas on my hiker"),
      h("div", { class: "gear-chips dev-show", role: "group", "aria-label": "Show" }, [["all", "All"], ["new", "New ideas (" + drafts + ")"], ["todo", "Needs a drawing"], ["live", "In the game (" + inGame + ")"]].map(function (f) {
        return h("button", { type: "button", class: "gear-chip" + (show === f[0] ? " on" : ""), "aria-pressed": String(show === f[0]), onclick: function () { show = f[0]; redo(); } }, f[1]);
      })),
      h("h4", null, "Accessories"), list(order.gear || [], items, d, function (ids) { order.gear = ids; }),
      h("h4", null, "Peak Power-ups"), list(order.codes || [], items, d, function (ids) { order.codes = ids; }),
      h("h4", null, "Million dollar check"), signer(d),
      h("h4", null, "Bike pedal broken for"), people(d, "bikeBroken"),
      h("h4", null, "Can't use sunglasses"), people(d, "noShades"),
      h("h4", null, "Bird experts"), people(d, "birds"),
      h("h4", null, "Rock experts"), people(d, "rocks"),
      h("div", { class: "gear-enter" },
        h("button", { type: "button", class: "gear-go", onclick: function () {
          Data.send("saveSimConfig", { config: JSON.parse(JSON.stringify(d)) });
          said.textContent = Data.demo ? "Saved on this phone (demo)." : "Saved for everyone.";
          setTimeout(redo, 900);
        } }, "Save for everyone"),
        h("button", { type: "button", class: "gear-off", onclick: function () {
          Data.send("saveSimConfig", { config: { checkFrom: d.checkFrom, bikeBroken: d.bikeBroken, noShades: d.noShades, birds: d.birds, rocks: d.rocks, live: d.live, tags: d.tags } }); // the people, the new ideas in the game and the taglines stay
          draft = start(); said.textContent = "Back to the app's order and unlocks."; setTimeout(redo, 900);
        } }, "Reset")),
      said);
    return wrap;
  }

  /** @param {{ draft?: boolean }} k */
  function isNew(k) { return !!k.draft; }

  // One reorderable list. Each row: handle, name, "steps / virtual peaks / real peaks", the number, and under it the
  // tagline (edit in place; owner, Dec 16 2026: "Each item gets a one-line funny quirk or tagline"). A new idea also
  // has "In the game", and says when it has no drawing yet. The filter hides rows; dragging is only for the full list.
  /** @param {string[]} ids @param {Record<string, Gear | Power>} items @param {SimConfig} d @param {(ids: string[]) => void} set */
  function list(ids, items, d, set) {
    var rules = d.rules || (d.rules = {}), tags = d.tags || (d.tags = {}), live = d.live || (d.live = []);
    var ul = h("ul", { class: "gear-dev-list" });
    ids.forEach(function (k) {
      var it = items[k];
      if (!it) return;
      var on = live.indexOf(k) >= 0;
      if (show === "new" && !it.draft || show === "todo" && !it.todo || show === "live" && !(it.draft && on)) return;
      var name = it.name + (it.winter ? " (winter)" : ""), r = rules[k] || { by: "steps", need: 0 };
      var by = /** @type {HTMLSelectElement} */ (h("select", { class: "gear-select", "aria-label": name + ": unlocked by" },
        h("option", { value: "steps" }, "Steps"), h("option", { value: "vpeaks" }, "Virtual peaks"), h("option", { value: "peaks" }, "Real peaks")));
      by.value = r.by;
      var need = /** @type {HTMLInputElement} */ (h("input", { type: "number", class: "gear-fake gear-need", min: "0", inputmode: "numeric", value: String(r.need), "aria-label": name + ": how many" }));
      function keep() { rules[k] = { by: by.value, need: Math.max(0, Math.round(+need.value || 0)) }; }
      by.addEventListener("change", keep); need.addEventListener("change", keep);
      var tag = /** @type {HTMLTextAreaElement} */ (h("textarea", { class: "gear-tag", rows: "2", maxlength: "160", "aria-label": name + ": tagline" }));
      tag.value = tags[k] || it.what;
      tag.addEventListener("change", function () { var v = tag.value.trim(); if (!v || v === it.what) delete tags[k]; else tags[k] = v; });
      var extra = null;
      if (it.draft) {
        var cb = /** @type {HTMLInputElement} */ (h("input", { type: "checkbox" })); cb.checked = on;
        cb.addEventListener("change", function () { var l = (d.live || []).filter(function (x) { return x !== k; }); d.live = cb.checked ? l.concat([k]) : l; });
        extra = h("div", { class: "gear-dev-new" }, h("label", { class: "gear-flip" }, cb, " In the game"), it.todo ? h("em", null, "Drawing to come") : null);
      }
      var grip = show === "all" ? h("span", { class: "gear-grip no-swipe", "aria-hidden": "true" }, "≡") : h("span", { class: "gear-grip" });
      var li = h("li", { "data-id": k }, grip, h("b", null, name, it.draft ? h("small", { class: "gear-new" }, "New") : null), by, need, h("div", { class: "gear-dev-more" }, tag, extra));
      if (show === "all") drag(grip, li, ul, function () { set(/** @type {HTMLElement[]} */ (Array.prototype.slice.call(ul.children)).map(function (x) { return x.dataset.id || ""; })); });
      ul.appendChild(li);
    });
    if (!ul.children.length) ul.appendChild(h("li", { class: "gear-dev-none" }, "Nothing here."));
    return ul;
  }
  // Drag by the handle (works with a finger): the row moves past the rows it's dragged over.
  /** @param {HTMLElement} grip @param {HTMLElement} li @param {HTMLElement} ul @param {() => void} done */
  function drag(grip, li, ul, done) {
    var on = false;
    grip.addEventListener("pointerdown", function (e) { e.preventDefault(); on = true; grip.setPointerCapture(e.pointerId); li.classList.add("dragging"); });
    grip.addEventListener("pointermove", function (e) {
      if (!on) return;
      var rows = /** @type {HTMLElement[]} */ (Array.prototype.slice.call(ul.children));
      rows.forEach(function (x) {
        if (x === li) return;
        var r = x.getBoundingClientRect(), mid = r.top + r.height / 2, me = rows.indexOf(li), it = rows.indexOf(x);
        if (it < me && e.clientY < mid) ul.insertBefore(li, x);
        else if (it > me && e.clientY > mid) ul.insertBefore(li, x.nextSibling);
      });
    });
    /** */ function stop() { if (!on) return; on = false; li.classList.remove("dragging"); done(); }
    grip.addEventListener("pointerup", stop); grip.addEventListener("pointercancel", stop);
  }

  /** whose name signs the check @param {SimConfig} d */
  function signer(d) {
    var s = /** @type {HTMLSelectElement} */ (h("select", { class: "gear-select", "aria-label": "Signed by" }, h("option", { value: "" }, "The Management"),
      App.hikers().map(function (p) { return h("option", { value: p.id }, p.name); })));
    s.value = d.checkFrom || "";
    s.addEventListener("change", function () { d.checkFrom = s.value || undefined; });
    return h("label", { class: "gear-flip" }, "Signed by ", s);
  }
  /** tick boxes, one per hiker, for a list of people (bike pedal broken, no sunglasses, bird experts, rock experts)
   * @param {SimConfig} d @param {"bikeBroken" | "noShades" | "birds" | "rocks"} key */
  function people(d, key) {
    return h("div", null, App.hikers().map(function (p) {
      var cb = /** @type {HTMLInputElement} */ (h("input", { type: "checkbox" }));
      cb.checked = (d[key] || []).indexOf(p.id) >= 0;
      cb.addEventListener("change", function () {
        var b = (d[key] || []).filter(function (x) { return x !== p.id; });
        d[key] = cb.checked ? b.concat([p.id]) : b;
      });
      return h("label", { class: "gear-flip" }, cb, " " + (p.trail || p.name));
    }));
  }

  return { box: box, allowed: allowed, unlockAll: unlockAll, tools: tools };
})();
