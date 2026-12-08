// CREW (home): a progress bar per hiker so everyone can be compared at a glance, most peaks first.
// Tap a bar to open that person's passport. (The couple's shared goal is on each of their Stats tabs.)
var Crew = (function () {
  "use strict";
  var h = U.h;

  // One sign with two bars. Top bar: peaks bagged out of 46. Thin bar under it: how many of those in winter.
  // Tick marks every 5 peaks (like a scale bar on a drawing) make it easy to compare two people by eye.
  function bars(count, winter) {
    function pct(n) { return Math.min(100, n / 46 * 100).toFixed(2) + "%"; }
    return h("div", { class: "bars", "aria-hidden": "true" },
      h("div", { class: "pbar" }, h("div", { class: "fill", style: "width:" + pct(count) }), h("div", { class: "ticks" })),
      h("div", { class: "pbar thin" }, h("div", { class: "fill w", style: "width:" + pct(winter) })));
  }

  function sign(opts) {
    return h("button", { type: "button", class: "plank", onclick: opts.go, "aria-label": opts.label },
      h("div", { class: "row between" },
        h("span", { class: "grow" }, h("span", { class: "nm" }, opts.name), opts.tn ? h("span", { class: "tn" }, opts.tn) : null),
        h("span", { class: "ct" }, String(opts.count), h("small", null, "/46"))),
      bars(opts.count, opts.winter),
      h("div", { class: "sub" }, opts.sub));
  }

  function personSign(p) {
    var s = Rules.personStats(Data.state, p.id);
    var sub = (s.count >= 46 ? "46er" + (p.club_number ? " #" + p.club_number : "") + " · " : (46 - s.count) + " to go · ") +
      s.winterCount + " in winter";
    return sign({ name: p.name, tn: p.trail || "", count: s.count, winter: s.winterCount, sub: sub,
      label: p.name + ", " + s.count + " of 46 peaks, " + s.winterCount + " in winter. Open passport.",
      go: function () { location.hash = "#person/" + p.id; } });
  }

  function view() {
    var s = Data.state;
    // Most peaks first; ties broken by winter peaks, then by name so the order never jumps around.
    var people = App.hikers().map(function (p) { return { p: p, st: Rules.personStats(s, p.id) }; })
      .sort(function (a, b) { return b.st.count - a.st.count || b.st.winterCount - a.st.winterCount || (a.p.name < b.p.name ? -1 : 1); });
    var total = people.reduce(function (a, x) { return a + x.st.count; }, 0);
    var fact = FACTS[Math.floor(Math.random() * FACTS.length)];
    var body = h("main", { class: "screen" },
      people.map(function (x) { return personSign(x.p); }),
      h("p", { class: "note" }, h("b", { class: "caps" }, "Trail register: "), fact.text, " ", h("a", { href: fact.src, target: "_blank", rel: "noopener" }, "Source")),
      Data.demo ? h("p", { class: "fine" }, "DEMO: made-up hikers. Nothing here is saved to the sheet.") : null,
      s.asOf ? h("p", { class: "fine" }, "Updated " + s.asOf.slice(0, 16).replace("T", " ") + " UTC") : null);
    return { top: App.top("Crew", h("span", { class: "caps" }, total + " peaks bagged by the crew")), body: body };
  }
  return { view: view };
})();
