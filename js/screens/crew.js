// CREW (home): a progress bar per hiker so everyone can be compared at a glance, most peaks first.
// The couple's team gets its own bar on top. Tap a bar to open that person's passport.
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

  // opts.photo: {peak, person} = the photo on the card (Glass skin only); the words sit in a panel over it.
  var shown = []; // photos on this screen, for the credit line
  function sign(opts) {
    var b = h("button", { type: "button", class: "plank" + (opts.team ? " team" : "") + (opts.photo ? " has-photo" : ""), onclick: opts.go, "aria-label": opts.label },
      h("div", { class: "plank-glass" },
        h("div", { class: "row between" },
          h("span", { class: "grow" }, h("span", { class: "nm" }, opts.name), opts.tn ? h("span", { class: "tn" }, opts.tn) : null),
          h("span", { class: "ct" }, String(opts.count), h("small", null, "/46"))),
        bars(opts.count, opts.winter),
        h("div", { class: "sub" }, opts.sub)));
    if (opts.photo) { Backdrop.paint(b, "--card-photo", opts.photo); shown.push(opts.photo); }
    return b;
  }

  function personSign(p) {
    var s = Rules.personStats(Data.state, p.id);
    var sub = (s.count >= 46 ? "46ER" + (p.club_number ? " #" + p.club_number : "") + " · " : (46 - s.count) + " TO GO · ") +
      s.winterCount + " IN WINTER";
    return sign({ photo: Backdrop.latest([p.id]), name: p.name, tn: p.trail || "", count: s.count, winter: s.winterCount, sub: sub,
      label: p.name + ", " + s.count + " of 46 peaks, " + s.winterCount + " in winter. Open passport.",
      go: function () { location.hash = "#person/" + p.id; } });
  }

  function teamSign(name, ids) {
    var t = Rules.teamStats(Data.state, ids);
    return sign({ photo: Backdrop.latest(ids), name: name, tn: ids.map(function (i) { return App.person(i).name; }).join(" + "), count: t.count, winter: t.winterCount,
      team: true, sub: "TOGETHER · " + t.winterCount + " IN WINTER", label: name + " together, " + t.count + " of 46 peaks. Open team page.",
      go: function () { location.hash = "#team"; } });
  }

  function view() {
    var s = Data.state, teams = Rules.teamMembers(s);
    shown = [];
    // Most peaks first; ties broken by winter peaks, then by name so the order never jumps around.
    var people = App.hikers().map(function (p) { return { p: p, st: Rules.personStats(s, p.id) }; })
      .sort(function (a, b) { return b.st.count - a.st.count || b.st.winterCount - a.st.winterCount || (a.p.name < b.p.name ? -1 : 1); });
    var total = people.reduce(function (a, x) { return a + x.st.count; }, 0);
    var fact = FACTS[Math.floor(Math.random() * FACTS.length)];
    var waiting = Data.pending().length;
    var body = h("main", { class: "screen" },
      waiting ? h("p", { class: "note small" }, h("b", null, "NOT SENT YET: "), waiting + " change" + (waiting > 1 ? "s" : "") + " waiting for signal.") : null,
      Object.keys(teams).map(function (k) { return teams[k].length > 1 ? teamSign(PB_CONFIG.TEAM_NAME, teams[k]) : null; }),
      people.map(function (x) { return personSign(x.p); }),
      h("button", { class: "btn wide mt", onclick: function () { location.hash = "#plan"; } }, "PLAN A TRIP"),
      h("p", { class: "note" }, h("b", null, "TRAIL REGISTER: "), fact.text, " ", h("a", { href: fact.src, target: "_blank", rel: "noopener" }, "Source")),
      Data.demo ? h("p", { class: "fine" }, "DEMO: made-up hikers. Nothing here is saved to the sheet.") : null,
      s.asOf ? h("p", { class: "fine" }, "Updated " + s.asOf.slice(0, 16).replace("T", " ") + " UTC") : null);
    // Behind the screen: the crew's newest climb with a photo
    return { top: App.top("PEAK BAGGERS", total + " PEAKS BAGGED BY THE CREW"), body: body,
      photo: Backdrop.latest(App.hikers().map(function (p) { return p.id; })), photos: shown };
  }
  return { view: view };
})();
