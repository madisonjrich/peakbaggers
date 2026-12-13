// @ts-check
// BONUS LIST RULES: what's ticked and how far along each bonus list a hiker is (owner, Dec 11 2026).
// No screen code, so the tests can run it in Node. The lists themselves are in data/bonuslists.js.
// A peak's key is its Peakbagger name + rounded elevation ("ampersand-mountain-3352"), so a peak that is on
// several lists (Ampersand is on four) is ticked once and counts on all of them.
var BonusRules = (function () {
  "use strict";

  /** @param {string} name @param {number} elev @returns {string} */
  function key(name, elev) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Math.round(elev);
  }

  /**
   * A stop's key on one list. Most lists share keys (one tick counts everywhere); a list with `own` keeps its own
   * ticks, its id in front (owner, Dec 12 2026: North East Ultra 8 versions, same 8 hikes, ticked separately).
   * @param {BonusList} list @param {BonusPeak} p @returns {string}
   */
  function itemKey(list, p) { return (list.own ? list.id + "-" : "") + key(p[0], p[1]); }

  // The 46 as Peakbagger names them (list lid=5120, printed Dec 11 2026), with the app's peak id. A 46er on a bonus
  // list is ticked from the hike log, not by hand. tests/rules-test.js checks every key here is on the Hundred Highest.
  /** @type {[string, number, string][]} */
  var FORTY6 = [
    ["Mount Marcy", 5343.6, "marcy"], ["Algonquin Peak", 5114.5, "algonquin"], ["Mount Haystack", 4948.4, "haystack"],
    ["Mount Skylight", 4926.3, "skylight"], ["Whiteface Mountain", 4862.0, "whiteface"], ["Dix Mountain", 4858.1, "dix"],
    ["Basin Mountain", 4856.8, "basin"], ["Iroquois Peak", 4849.9, "iroquois"], ["Gray Peak", 4834.3, "gray"],
    ["Gothics", 4742.0, "gothics"], ["Mount Colden", 4720.1, "colden"], ["Nippletop", 4632.6, "nippletop"],
    ["Giant Mountain", 4628.6, "giant"], ["Mount Redfield", 4613.4, "redfield"], ["Santanoni Peak", 4606.4, "santanoni"],
    ["Wright Peak", 4581.6, "wright"], ["Saddleback Mountain", 4539.5, "saddleback"], ["Armstrong Mountain", 4453.0, "armstrong"],
    ["Panther Peak", 4445.6, "panther"], ["Table Top Mountain", 4424.0, "tabletop"], ["Hough Peak", 4417.3, "hough"],
    ["Rocky Peak Ridge", 4406.4, "rocky-peak"], ["Macomb Mountain", 4406.0, "macomb"], ["Mount Marshall", 4401.8, "marshall"],
    ["Seward Mountain", 4361.6, "seward"], ["Allen Mountain", 4349.6, "allen"], ["Big Slide Mountain", 4252.1, "big-slide"],
    ["Esther Mountain", 4245.6, "esther"], ["Upper Wolfjaw Mountain", 4223.6, "upper-wolfjaw"], ["Lower Wolfjaw Mountain", 4192.7, "lower-wolfjaw"],
    ["Street Mountain", 4173.3, "street"], ["Phelps Mountain", 4162.7, "phelps"], ["Sawteeth", 4145.8, "sawteeth"],
    ["Donaldson Mountain", 4132.0, "donaldson"], ["Seymour Mountain", 4123.3, "seymour"], ["Cascade Mountain", 4099.0, "cascade"],
    ["South Dix", 4093.8, "carson"], ["Porter Mountain", 4084.9, "porter"], ["Mount Colvin", 4072.4, "colvin"],
    ["Mount Emmons", 4066.9, "emmons"], ["Dial Mountain", 4017.4, "dial"], ["Grace Mountain", 4014.2, "grace"],
    ["Blake Peak", 4001.0, "blake"], ["Cliff Mountain", 3951.7, "cliff"], ["Nye Mountain", 3890.9, "nye"],
    ["Couchsachraga Peak", 3805.1, "couchsachraga"]
  ];
  /** @type {Record<string, string>} */ var byKey = {};
  FORTY6.forEach(function (x) { byKey[key(x[0], x[1])] = x[2]; });

  /** The app's peak id if this bonus peak is one of the 46, else "". @param {string} k @returns {string} */
  function forty6(k) { return byKey[k] || ""; }

  /**
   * Everything one hiker has ticked: their hand ticks (Bonus tab rows with on = "Y") plus the 46ers they've bagged.
   * @param {BonusTick[]} ticks @param {Id} personId @param {Record<string, boolean>} bagged 46 peak ids they've climbed
   * @returns {Record<string, boolean>}
   */
  function ticked(ticks, personId, bagged) {
    /** @type {Record<string, boolean>} */ var has = {};
    (ticks || []).forEach(function (t) { if (t.person === personId && t.on === "Y") has[t.peak] = true; });
    FORTY6.forEach(function (x) { if (bagged[x[2]]) has[key(x[0], x[1])] = true; });
    return has;
  }

  /**
   * How far along a list is. Stops tagged "bonus" are optional extras and never count.
   * "all": every stop. "29er": 29, alternates stand in for main peaks. "tower": up to 18 Adirondack towers + all
   * 5 Catskill towers (23). "some": any `need` of them (Chester Challenge: 6 of 11). "points": each stop's tag is
   * its points, `need` points finish it (Hamilton County Waterfall Challenge: 12). "tiers": Indian Lake 4-3-2-1,
   * 4 easy + 3 moderate + 2 difficult + 1 signature peak (Snowy or Blue; the other can count as a difficult one).
   * @param {BonusList} list @param {Record<string, boolean>} has @returns {{ done: number, goal: number }}
   */
  function progress(list, has) {
    var counted = list.peaks.filter(function (p) { return p[2] !== "bonus"; });
    var on = counted.filter(function (p) { return has[itemKey(list, p)]; });
    var need = list.need || counted.length;
    if (list.count === "29er") return { done: Math.min(29, on.length), goal: 29 };
    if (list.count === "tower") {
      var cat = on.filter(function (p) { return p[2] === "C"; }).length;
      return { done: Math.min(18, on.length - cat) + cat, goal: 23 };
    }
    if (list.count === "some") return { done: Math.min(need, on.length), goal: need };
    if (list.count === "tiers") { // Indian Lake 4-3-2-1: tag = the tier; the spare signature peak may fill a "2" slot
      /** @param {string} t */ var n = function (t) { return on.filter(function (p) { return p[2] === t; }).length; };
      var sig = n("1");
      return { done: Math.min(4, n("4")) + Math.min(3, n("3")) + Math.min(2, n("2") + Math.max(0, sig - 1)) + Math.min(1, sig), goal: 10 };
    }
    if (list.count === "points") {
      var pts = on.reduce(function (sum, p) { return sum + (Number(p[2]) || 0); }, 0);
      return { done: Math.min(need, pts), goal: need };
    }
    return { done: on.length, goal: counted.length };
  }

  return { key: key, itemKey: itemKey, forty6: forty6, ticked: ticked, progress: progress, FORTY6: FORTY6 };
})();
if (typeof module !== "undefined" && module.exports) module.exports = BonusRules; // for the tests (Node)
