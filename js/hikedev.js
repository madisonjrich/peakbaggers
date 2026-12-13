// @ts-check
// HIKING SIMULATOR: DEVELOPER MODE (owner, Dec 12 2026: "Turn on developer mode in the app so I can drag and rearrange
// the order of accessories and cheat codes, and type in the steps, virtual peak, or real peak criteria").
// At the bottom of the "Pick your hiker" panel (js/hikesheet.js), for the sheet's owner (Roster role "owner") or in
// demo mode. "Save for everyone" sends the settings to the sheet's SimConfig tab (apps-script/SimConfig.gs; the server
// refuses anyone but the owner), and every phone uses them over the defaults in js/hikeitems.js.
// Two settings are about people, so they live only on the private sheet, never in this public code: whose name signs
// the million dollar check, and whose bike pedal is broken (owner's jokes, Dec 12 2026).
var HikeDev = (function () {
  "use strict";
  var h = U.h, openNow = false;
  /** @type {SimConfig | null} */ var draft = null;

  /** the settings being edited: what's saved, or the defaults @returns {SimConfig} */
  function start() {
    var cfg = Data.state.simconfig || {};
    /** @type {Record<string, { by: string, need: number }>} */ var rules = {};
    HikeItems.gear().filter(function (k) { return !k.winter; }).concat(/** @type {any[]} */ (HikeItems.codes())).forEach(function (k) { rules[k.id] = { by: k.by, need: k.need }; });
    return { order: { gear: HikeItems.gear().filter(function (k) { return !k.winter; }).map(id), codes: HikeItems.codes().map(id) }, rules: rules, checkFrom: cfg.checkFrom || "", bikeBroken: (cfg.bikeBroken || []).slice() };
  }
  /** @param {{ id: string }} k */
  function id(k) { return k.id; }

  /** @param {() => void} redo redraws the whole panel */
  function box(redo) {
    var wrap = h("div", { class: "gear-dev" });
    var flip = h("button", { type: "button", class: "gear-off", "aria-expanded": String(openNow), onclick: function () { openNow = !openNow; draft = openNow ? start() : null; redo(); } },
      openNow ? "Close developer mode" : "Developer mode");
    wrap.appendChild(flip);
    if (!openNow) return wrap;
    var d = draft || (draft = start()), said = h("p", { class: "gear-said", "aria-live": "polite" });
    var byName = /** @type {Record<string, string>} */ ({});
    HikeItems.GEAR.forEach(function (k) { byName[k.id] = k.name + (k.winter ? " (winter)" : ""); });
    HikeItems.POWERS.forEach(function (k) { byName[k.id] = k.name + (k.winter ? " (winter)" : ""); });
    var order = d.order || (d.order = {}), rules = d.rules || (d.rules = {});
    wrap.append(
      h("p", { class: "gear-demo-h" }, "Developer mode"),
      h("p", null, "Drag the handles to reorder. Pick what unlocks each one and type the number."),
      h("h4", null, "Accessories"), list(order.gear || [], byName, rules, function (ids) { order.gear = ids; }),
      h("h4", null, "Cheat codes"), list(order.codes || [], byName, rules, function (ids) { order.codes = ids; }),
      h("h4", null, "Million dollar check"), signer(d),
      h("h4", null, "Bike pedal broken for"), broken(d),
      h("div", { class: "gear-enter" },
        h("button", { type: "button", class: "gear-go", onclick: function () {
          Data.send("saveSimConfig", { config: JSON.parse(JSON.stringify(d)) });
          said.textContent = Data.demo ? "Saved on this phone (demo)." : "Saved for everyone.";
          setTimeout(redo, 900);
        } }, "Save for everyone"),
        h("button", { type: "button", class: "gear-off", onclick: function () {
          Data.send("saveSimConfig", { config: { checkFrom: d.checkFrom, bikeBroken: d.bikeBroken } }); // the people settings stay
          draft = start(); said.textContent = "Back to the app's order and unlocks."; setTimeout(redo, 900);
        } }, "Reset")),
      said);
    return wrap;
  }

  // One reorderable list: handle, name, "steps / virtual peaks / real peaks", the number.
  /** @param {string[]} ids @param {Record<string, string>} names @param {Record<string, { by: string, need: number }>} rules @param {(ids: string[]) => void} set */
  function list(ids, names, rules, set) {
    var ul = h("ul", { class: "gear-dev-list" });
    ids.forEach(function (k) {
      var r = rules[k] || { by: "steps", need: 0 };
      var by = /** @type {HTMLSelectElement} */ (h("select", { class: "gear-select", "aria-label": names[k] + ": unlocked by" },
        h("option", { value: "steps" }, "Steps"), h("option", { value: "vpeaks" }, "Virtual peaks"), h("option", { value: "peaks" }, "Real peaks")));
      by.value = r.by;
      var need = /** @type {HTMLInputElement} */ (h("input", { type: "number", class: "gear-fake gear-need", min: "0", inputmode: "numeric", value: String(r.need), "aria-label": names[k] + ": how many" }));
      function keep() { rules[k] = { by: by.value, need: Math.max(0, Math.round(+need.value || 0)) }; }
      by.addEventListener("change", keep); need.addEventListener("change", keep);
      var grip = h("span", { class: "gear-grip no-swipe", "aria-hidden": "true" }, "≡");
      var li = h("li", { "data-id": k }, grip, h("b", null, names[k] || k), by, need);
      drag(grip, li, ul, function () { set(/** @type {HTMLElement[]} */ (Array.prototype.slice.call(ul.children)).map(function (x) { return x.dataset.id || ""; })); });
      ul.appendChild(li);
    });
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
  /** whose bike pedal is broken @param {SimConfig} d */
  function broken(d) {
    return h("div", null, App.hikers().map(function (p) {
      var cb = /** @type {HTMLInputElement} */ (h("input", { type: "checkbox" }));
      cb.checked = (d.bikeBroken || []).indexOf(p.id) >= 0;
      cb.addEventListener("change", function () {
        var b = (d.bikeBroken || []).filter(function (x) { return x !== p.id; });
        d.bikeBroken = cb.checked ? b.concat([p.id]) : b;
      });
      return h("label", { class: "gear-flip" }, cb, " " + (p.trail || p.name));
    }));
  }

  return { box: box };
})();
