// @ts-check
// FAKE TRIP DOC (#tripdoc/ID), DEMO ONLY. A white page laid out like the crew's Google Doc trip docs (tabs for the
// welcome, gear list, food grid, shared items, sleeping gear and bathroom), so the demo's "Open the trip doc" link
// shows something (owner, Dec 10 2026: "not a Google Doc, just a fake white page within the app"). Everything here is
// made up for the demo hikers; the real docs live in the owner's Drive and are never copied into this repo.
var TripDoc = (function () {
  "use strict";
  var h = U.h;

  /** @param {Id} id */
  function tripOf(id) { return Data.state.trips.filter(function (t) { return t.id === id && t.deleted !== "Y"; })[0]; }
  /** @param {Id} id */
  function name(id) { var p = App.person(id); return p ? p.trail || p.name : "?"; }

  /** @param {string[]} items */
  function list(items) { return h("ul", null, items.map(function (x) { return h("li", null, x); })); }

  /** @param {Trip} t @param {string[]} who @returns {{ tab: string, body: Child[] }[]} */
  function sections(t, who) {
    var a = who[0] || "Switchback", b = who[1] || a, c = who[2] || b;
    var days = t.start ? [U.niceDate(t.start).replace(/,? \d{4}$/, "")] : ["Day 1"];
    if (t.end && t.end !== t.start) days.push("Day 2", U.niceDate(t.end).replace(/,? \d{4}$/, ""));
    var meals = ["Breakfast", "Lunch", "Dinner"];
    /** @type {Record<string, string[]>} */
    var grid = {
      Breakfast: ["On the road", "Something quick, then hike", "Oatmeal + coffee"],
      Lunch: ["Bagels at the trailhead", "Wraps and snacks", "Diner on the way home"],
      Dinner: ["Backpacker meals", "Backpacker meals + ramen", ""]
    };
    return [
      { tab: "Welcome", body: [
        h("p", null, "Welcome to the trip! Below are the must-haves, then a longer list to check your packing against. ",
          "Things marked \"to borrow\" are extras someone can lend."),
        h("p", null, h("a", { href: "https://adk.org/high-peaks-conditions-report/", target: "_blank", rel: "noopener" }, "High Peaks conditions report")),
        h("p", null, h("b", null, "Must haves:")),
        list(["Two 1-liter water bottles", "Bowl and spoon", "Sleeping bag and pad", "Backpack, lined with a garbage bag", "Headlamp"])] },
      { tab: "Gear list", body: [
        h("p", null, h("b", null, "Personal")),
        list(["Toothbrush and toothpaste", "Sunscreen and lip balm", "Bug spray and a head net", "Medications", "Small hand sanitizer"]),
        h("p", null, h("b", null, "Clothing")),
        list(["Hiking socks (2 pairs or more)", "Dry clothes to sleep in, long sleeves for bugs", "Puffy or fleece layer", "Rain coat", "Warm hat and gloves"]),
        h("p", null, h("b", null, "Might be nice")),
        list(["Camp shoes", "Hiking poles", "Sit pad", "Cards"])] },
      { tab: "Food", body: [
        h("div", { class: "doc-table-wrap" }, h("table", { class: "doc-table" },
          h("thead", null, h("tr", null, h("th", null, ""), days.map(function (d) { return h("th", null, d); }))),
          h("tbody", null, meals.map(function (m) {
            return h("tr", null, h("th", null, m), days.map(function (d, i) { return h("td", null, grid[m][Math.min(i, 2)]); }));
          })))),
        h("p", null, h("b", null, "Food to share")),
        list(["Trail mix (" + a + ")", "Instant coffee (" + b + ")", "Ramen for everyone (" + c + ")", "Peanut butter and jelly (" + a + ")"])] },
      { tab: "Shared items", body: [
        h("p", null, "List anything you're bringing that the whole group can use, so nobody packs two."),
        list(["Stove, fuel and a pot (" + a + ")", "Water filter (" + b + ")", "Bear can (" + c + ")", "Rope for a bear hang (" + b + ")", "Small first aid kit (" + a + ")"])] },
      { tab: "Sleeping gear", body: [
        list(["Sleeping bag: one extra to borrow (" + b + ")", "Sleeping pad: two to borrow (" + a + ")", "Pillow, or a stuff sack full of clothes"])] },
      { tab: "Bathroom", body: [
        list(["Ziploc of toilet paper (not the whole roll)", "Small trowel", "Wet wipes get packed out, never buried"])] }
    ];
  }

  /** @param {string[]} args */
  function view(args) {
    var t = tripOf(args[0]);
    if (!t) return { top: App.top("Trip doc", "", true), body: h("main", { class: "screen" }, h("p", null, "That trip isn't here.")) };
    var who = String(t.going || "").split(",").filter(Boolean).map(name);
    var title = (t.title || U.tripPeaks(t.id).map(function (p) { return p.short; }).join(", ")) + " trip";
    var parts = sections(t, who);
    /** @type {HTMLElement} */ var page;
    var tabs = h("div", { class: "doc-tabs" }, parts.map(function (s, i) {
      return h("button", { type: "button", class: "doc-tab", onclick: function () { var sec = page.querySelector("#doc-sec-" + i); if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" }); } }, s.tab);
    }));
    page = h("main", { class: "screen fake-doc" },
      h("div", { class: "doc-bar" }, h("span", { class: "doc-icon", "aria-hidden": "true" }), h("span", { class: "doc-name" }, title)),
      tabs,
      h("article", { class: "doc-page" },
        h("h1", { class: "doc-title" }, title),
        parts.map(function (s, i) { return h("section", { id: "doc-sec-" + i }, h("h2", null, s.tab), s.body); }),
        h("p", { class: "doc-demo" }, "Demo page. In the real app this link opens the trip's Google Doc.")));
    // The page carries its own Docs-style bar, so the app header is for screen readers only.
    return { top: h("header", { class: "top bare" }, h("h1", { class: "sr-only" }, title)), body: page };
  }

  return { view: view };
})();
