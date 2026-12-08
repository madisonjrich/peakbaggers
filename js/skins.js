// SKINS: the different looks. The chosen one is saved on this phone only (each person picks their own).
// A skin is a CSS file in css/skins/ that changes colors and fonts ("juice" also changes shapes). "juice" is the default look.
var Skins = (function () {
  "use strict";
  var KEY = "pb.skin";
  // DEMO mode (no server address yet): anyone can try skins with the LOOK button. Real app: the skin in js/config.js.
  var DEMO = !PB_CONFIG.API_URL || /[?&]demo=1/.test(location.search);
  // sw = colors for the little preview card: [header, page, sign, done dot, winter dot]
  var LIST = [
    { id: "juice", name: "Juice", about: "Dark, Roboto Light, ADK yellow accent, photo cards. From the Juice design.", bar: "#111318",
      sw: ["#111318", "#111318", "#1c1d21", "#F8BA0F", "#cfe0f2"] },
    { id: "trailhead", name: "Trailhead Register", about: "Routed brown signs and yellow letters. The original.", bar: "#4A3421",
      sw: ["#4A3421", "#F4EBD9", "#5A3F28", "#F2C230", "#E9EEF2"] },
    { id: "topo", name: "Topo Quad", about: "An old USGS map: green paper, brown contours, typewriter print.", bar: "#F8F8EC",
      sw: ["#F8F8EC", "#EEF0DC", "#8C6B3E", "#3E7A3A", "#6FA8DC"] },
    { id: "poster", name: "Park Poster", about: "1930s travel poster: teal, burnt orange and cream.", bar: "#1E4D57",
      sw: ["#1E4D57", "#F3E6C8", "#E2622B", "#F7B544", "#FBF3DE"] },
    { id: "notebook", name: "Field Notebook", about: "Yellow waterproof notebook, blue lines, pencil.", bar: "#2E3440",
      sw: ["#2E3440", "#F6E9A8", "#6C7A89", "#2E3440", "#24588F"] },
    { id: "night", name: "Headlamp", about: "Dark, for reading in the tent.", bar: "#0A0D13",
      sw: ["#0A0D13", "#10141C", "#1A2130", "#FFD36B", "#8FC1FF"] },
    { id: "lodge", name: "Ski Lodge '74", about: "1970s stripes in rust, orange and mustard.", bar: "#3B2314",
      sw: ["#3B2314", "#FFF4E0", "#D9531E", "#D9531E", "#6FA0B8"] },
    { id: "marker", name: "Trail Marker", about: "DEC trail-marker blue, red and yellow on clean white.", bar: "#1F2328",
      sw: ["#1F2328", "#F4F4F1", "#F5C400", "#1E5AA8", "#C8102E"] }
  ];

  function current() {
    var id = PB_CONFIG.SKIN || "";
    if (DEMO) { try { id = localStorage.getItem(KEY) || id; } catch (e) { /* private mode */ } }
    return LIST.some(function (s) { return s.id === id; }) ? id : "juice";
  }
  function apply(id) {
    var s = LIST.filter(function (x) { return x.id === id; })[0] || LIST[0]; // LIST[0] is the default look
    if (s.id === "trailhead") document.documentElement.removeAttribute("data-skin");
    else document.documentElement.setAttribute("data-skin", s.id);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", s.bar);
  }
  function choose(id) { try { localStorage.setItem(KEY, id); } catch (e) { /* ignore */ } apply(id); }

  // The picker screen (#skins)
  function view() {
    var h = U.h, grid = h("div", { class: "skins" });
    function draw() {
      U.clear(grid);
      LIST.forEach(function (s) {
        grid.appendChild(h("button", { type: "button", class: "skin-card", "aria-pressed": String(current() === s.id),
          onclick: function () { choose(s.id); draw(); } },
          h("div", { class: "sw", style: "background:" + s.sw[1] + ";border-top:14px solid " + s.sw[0] },
            s.sw.slice(2).map(function (c) { return h("i", { style: "background:" + c }); })),
          h("b", null, s.name), h("span", null, s.about)));
      });
    }
    draw();
    return { top: App.top("Change look", "", true), body: h("main", { class: "screen" }, grid) };
  }

  apply(current()); // as soon as this file loads, so the page never flashes the wrong look
  return { list: LIST, current: current, choose: choose, view: view, demo: DEMO };
})();
