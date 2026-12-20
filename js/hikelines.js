// @ts-check
// HIKING SIMULATOR: LINES IN SPEECH BUBBLES (owner, Dec 17 2026). The words come only from the private sheet's
// SimLines tab (Data.state.simlines; apps-script/SimConfig.gs readSimLines), never from this public code: they're
// quotes from a show. kind "car": every third Car ride you say the next line, in order. "zip": after a zipline
// landing you say the next line, then a bubble from off to the side says the next "zipat" line to you.
// Which line is next, and how many Car rides, are kept on this phone per hiker. kind "name": an item's display name
// ("pillows: ..."), so a crew member's name on an item stays off the public code (owner, Dec 17 2026).
var HikeLines = (function () {
  "use strict";
  /** @type {{ text: string, who: string, until: number } | null} */ var now = null;

  /** the lines of one kind @param {string} kind */
  function lines(kind) { return (Data.state.simlines || []).filter(function (x) { return x.kind === kind; }).map(function (x) { return x.text; }); }
  /** the next line of a kind, in turn @param {string} kind */
  function next(kind) {
    var all = lines(kind);
    if (!all.length) return "";
    var k = HikeGear.mine("pb-sim-line-" + kind), i = +(localStorage.getItem(k) || 0) || 0;
    localStorage.setItem(k, String((i + 1) % all.length));
    return all[i % all.length];
  }
  /** show a bubble for secs; redraw() is called when it goes @param {string} text @param {string} who "you" or "them" @param {number} secs @param {() => void} redraw */
  function say(text, who, secs, redraw) {
    if (!text) return;
    now = { text: text, who: who, until: performance.now() + secs * 1000 };
    redraw();
    setTimeout(redraw, secs * 1000 + 30);
  }
  /** a Car ride started: every third one gets a line @param {() => void} redraw */
  function car(redraw) {
    var k = HikeGear.mine("pb-sim-car-uses"), n = (+(localStorage.getItem(k) || 0) || 0) + 1;
    localStorage.setItem(k, String(n));
    if (n % 3 === 0) say(next("car"), "you", 4.5, redraw);
  }
  /** landed off the zipline @param {() => void} redraw */
  function zip(redraw) {
    var mine = next("zip"), theirs = next("zipat");
    say(mine, "you", 3, redraw);
    if (theirs) setTimeout(function () { say(theirs, "them", 3, redraw); }, mine ? 3100 : 0);
  }
  /** drawn over the picture: you = the hiker's head on screen @param {CanvasRenderingContext2D} g @param {number} hx @param {number} hy @param {number} w canvas width */
  function draw(g, hx, hy, w) {
    if (!now || performance.now() > now.until) { now = null; return; }
    if (now.who === "you") HikeChat.bubble(g, Math.max(120, Math.min(w - 120, hx + 30)), hy - 90, now.text);
    else HikeChat.bubble(g, Math.max(120, Math.min(w - 120, hx + 110)), hy - 130, now.text);
  }
  /** A display name for an item, from the private sheet (owner, Dec 17 2026: a crew member's name on an item can't be
   * in this public code). SimLines row: kind "name", text "<item id>: <name>", e.g. "pillows: ...". "" if none.
   * @param {string} id */
  function name(id) {
    var hit = lines("name").filter(function (t) { return t.split(":")[0].trim().toLowerCase() === id; })[0];
    return hit ? hit.slice(hit.indexOf(":") + 1).trim().slice(0, 60) : "";
  }
  /** Stomp, stomp, clap (hidden extra 34): singing. Words only from the private sheet: SimLines rows of kind "song",
   * one line each, sung in turn, a new line every 2.5 s while the song lasts (owner, Dec 20 2026: the words can't be in
   * this public code). No rows: just the music notes. @param {number} secs @param {() => void} redraw */
  function sing(secs, redraw) {
    var all = lines("song"); if (!all.length) return;
    var n = Math.max(1, Math.floor(secs / 2.5));
    for (var j = 0; j < n; j++) (function (j) { setTimeout(function () { say(next("song"), "you", 2.4, redraw); }, j * 2500); })(j);
  }
  return { car: car, zip: zip, draw: draw, name: name, sing: sing };
})();
