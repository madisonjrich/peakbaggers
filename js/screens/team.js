// TEAM: the couple's page (tap their bar on the Crew screen): team goals and the crew's key events.
var Team = (function () {
  "use strict";
  var h = U.h;

  function view() {
    var s = Data.state, teams = Rules.teamMembers(s), cards = [];
    Object.keys(teams).forEach(function (k) {
      if (teams[k].length < 2) return;
      var t = Rules.teamStats(s, teams[k]);
      cards.push(h("div", { class: "card" }, h("h3", null, teams[k].map(function (i) { return App.person(i).name; }).join(" + ")),
        h("div", { class: "stat-row" }, h("span", null, "Team 46"), h("b", null, t.count + " / 46")),
        h("div", { class: "stat-row" }, h("span", null, "Team winter 46"), h("b", null, t.winterCount + " / 46"))));
    });
    var events = Rules.keyEvents(s, function (id) { return U.peak(id).short; }).reverse();
    var body = h("main", { class: "screen" }, cards,
      h("h2", null, "KEY EVENTS"),
      events.map(function (ev) {
        return h("button", { class: "trip-row", onclick: function () {
          App.sheet(U.niceDate(ev.date), h("div", null, h("p", null, h("b", null, ev.label)), Trips.card(ev.trip))); } },
          U.star(true), h("span", { class: "grow" }, ev.label, h("br"), h("span", { class: "small" }, U.niceDate(ev.date))));
      }));
    var members = [].concat.apply([], Object.keys(teams).map(function (k) { return teams[k]; }));
    return { top: App.top(PB_CONFIG.TEAM_NAME.toUpperCase(), "", true), body: body, photo: Backdrop.latest(members) };
  }
  return { view: view };
})();
