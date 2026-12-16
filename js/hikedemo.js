// @ts-check
// HIKING SIMULATOR: DEMO SWITCHES (owner, Dec 12 2026: "Give me a way to turn on each weather event for the demo",
// "Give me a way to see all features in demo, animals, summit celebration"). Only shown in demo mode, on the
// "Pick your hiker" panel (js/hikesheet.js). Kept on this phone only (localStorage), like the other demo switches.
//   wx():   "" = the weather comes and goes by itself; "none" = no weather; else one kind, on all the time.
//   zoo():  true = three times as many animals as usual (js/hikeart.js).
//   play(): a show to play as soon as the game opens ("party", "car", "hiker", "bear"), then forgotten.
var HikeDemo = (function () {
  "use strict";
  var WX = "pb-demo-wx", ZOO = "pb-demo-zoo", PLAY = "pb-demo-play";
  // The weather menu: plain kinds, winter kinds, the absurd ones (js/hikedisaster.js), and the rainbow on its own.
  var KINDS = [["", "Comes and goes"], ["none", "None"], ["rain", "Rain"], ["storm", "Thunderstorm"], ["wind", "Wind"], ["fog", "Fog"],
    ["sun", "Sun"], ["rainbow", "Rainbow"], ["blizzard", "Blizzard"], ["thundersnow", "Thundersnow"], ["hurricane", "Hurricane"],
    ["sharknado", "Sharknado"], ["avalanche", "Avalanche"], ["earthquake", "Earthquake"], ["mudslide", "Mudslide"]];
  var SHOWS = [["party", "Summit party"], ["car", "Back to the car"], ["hiker", "Passing hiker"], ["bear", "Bear"]];
  /** @param {string} k */
  function get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  /** @param {string} k @param {string} v */
  function put(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* private mode */ } }
  /** only in demo mode: a real hike is never changed by these */
  function on() { return typeof Data !== "undefined" && (!!Data.demo || HikeDev.tools()); } // or Developer mode's test buttons (owner, Dec 16 2026)

  function wx() { return on() ? get(WX) : ""; }
  /** @param {string} v */
  function setWx(v) { put(WX, v); }
  function zoo() { return on() && get(ZOO) === "1"; }
  /** @param {boolean} v */
  function setZoo(v) { put(ZOO, v ? "1" : ""); }
  /** the show waiting to play, taken off the list as it's read */
  function take() { var v = on() ? get(PLAY) : ""; put(PLAY, ""); return v; }
  /** @param {string} v */
  function play(v) { put(PLAY, v); }

  return { KINDS: KINDS, SHOWS: SHOWS, on: on, wx: wx, setWx: setWx, zoo: zoo, setZoo: setZoo, take: take, play: play };
})();
