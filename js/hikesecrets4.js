// @ts-check
// HIKING SIMULATOR: HIDDEN EXTRAS, BATCH 4a: the world and the clock (owner, Dec 20 2026; numbers are the Hidden
// extras review page's). 29 Late night hiking, 30 Winter snowman, 33 46th peak party, 35 Snack break, 41 Rare animals,
// 46 Crew on the trail. The taps (34, 37, 38, 39, 42) are js/hikesecrets5.js. Times, sizes and odds are Claude's
// unless a line says the owner's.
var HikeSecrets4 = (function () {
  "use strict";
  var INK = "#000000", PAPER = "#ffffff";
  function now() { return performance.now(); }

  // ---- 29 Late night hiking: midnight to 5 am on your phone's clock: a night sky, stars, an owl that hoots ----
  function late() { var hr = new Date().getHours(); return hr >= 0 && hr < 5; }
  /** behind everything, inside the sky clip @param {CanvasRenderingContext2D} g @param {number} w @param {number} h */
  function night(g, w, h) {
    if (!late()) return;
    g.save(); g.fillStyle = "rgba(20, 28, 58, .82)"; g.fillRect(-50, -50, w + 100, h + 100);
    g.fillStyle = PAPER;
    for (var i = 0; i < 46; i++) { var tw = 0.6 + 0.4 * Math.sin(now() / 700 + i * 2.1); g.globalAlpha = tw; g.fillRect((i * 97.3 + 13) % w, (i * 53.9 + 7) % (h * 0.7), i % 5 ? 1.4 : 2.2, i % 5 ? 1.4 : 2.2); }
    g.globalAlpha = 1; g.fillStyle = "#f4f1d0"; g.beginPath(); g.arc(w * 0.82, h * 0.14, 11, 0, Math.PI * 2); g.fill(); // the moon
    g.restore();
  }
  /** the owl on a branch a little up the trail, and the label at the top @param {CanvasRenderingContext2D} g @param {number} w @param {[number, number]} at a spot on the trail ahead */
  function owl(g, w, at) {
    if (!late()) return;
    var x = at[0], y = at[1] - 64, hoot = (now() % 5000) < 1400;
    g.save(); g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, at[1]); g.lineTo(x, y - 20); g.moveTo(x, y + 4); g.lineTo(x - 18, y - 2); g.stroke(); // a dead snag with one branch
    g.fillStyle = "#8a7a5a"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x - 12, y - 8, 5, 8, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // the owl
    g.fillStyle = "#F8BA0F"; [-14, -10].forEach(function (ex) { g.beginPath(); g.arc(x + ex, y - 12, 1.6, 0, Math.PI * 2); g.fill(); });
    g.beginPath(); g.moveTo(x - 15, y - 17); g.lineTo(x - 14, y - 14); g.moveTo(x - 9, y - 17); g.lineTo(x - 10, y - 14); g.stroke(); // ear tufts
    if (hoot) { g.font = "700 11px Roboto, sans-serif"; g.fillStyle = PAPER; g.textAlign = "center"; g.fillText("hoo hoo", x - 12, y - 26); }
    g.font = "700 15px Roboto, system-ui, sans-serif"; g.textAlign = "center"; g.fillStyle = PAPER; g.fillText("Late night hiking", w / 2, 26); // owner, Dec 20 2026
    g.restore();
  }

  // ---- 30 Winter snowman (stand still 30 s in winter) / 35 Snack break (stand still 60 s otherwise) ----
  var SNOW_MS = 30000, SNACK_MS = 60000, BUILD_MS = 3000;
  /** @type {{ route: string, ft: number, at: number }[]} */ var snowmen = [];
  /** called each frame: builds a snowman beside you once you've stood still long enough in winter @param {string} route @param {number} ft @param {boolean} winter */
  function idleFrame(route, ft, winter) {
    var idle = HikeSecrets3.idle();
    if (winter && idle > SNOW_MS && !snowmen.some(function (s) { return s.route === route && Math.abs(s.ft - ft) < 40; })) snowmen.push({ route: route, ft: ft + 9, at: now() });
  }
  /** the snowmen built on this route (they stay where you built them) @param {CanvasRenderingContext2D} g @param {(ft: number) => [number, number]} xy @param {string} route */
  function drawSnowmen(g, xy, route) {
    snowmen.forEach(function (s) {
      if (s.route !== route) return;
      var k = Math.min(1, (now() - s.at) / BUILD_MS), p = xy(s.ft);
      g.save(); g.translate(p[0], p[1]); g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 1.4;
      [[0, -7, 8, 0], [0, -19, 6, 0.33], [0, -28.5, 4.5, 0.66]].forEach(function (b) { var f = Math.max(0, Math.min(1, (k - b[3]) / 0.34)); if (!f) return; g.beginPath(); g.arc(b[0], b[1], b[2] * f, 0, Math.PI * 2); g.fill(); g.stroke(); });
      if (k >= 1) { g.fillStyle = INK; g.fillRect(-2, -30, 1.4, 1.4); g.fillRect(1, -30, 1.4, 1.4); g.fillStyle = "#F07F1A"; g.beginPath(); g.moveTo(0, -28); g.lineTo(6, -27); g.lineTo(0, -26.5); g.fill();
        g.strokeStyle = "#5b3a1c"; g.beginPath(); g.moveTo(-5, -20); g.lineTo(-12, -25); g.moveTo(5, -20); g.lineTo(12, -24); g.stroke(); } // coal eyes, a carrot, stick arms
      g.restore();
    });
  }
  /** sitting down for a snack: idle 60 s outside winter, until your next step @param {boolean} winter */
  function snacking(winter) { return !winter && HikeSecrets3.idle() > SNACK_MS; }
  /** the sandwich at your mouth, a bite now and then (hiker frame, sitting) @param {CanvasRenderingContext2D} g */
  function snack(g) {
    var bite = (now() % 2400) < 500 ? -4 : 0;
    g.save(); g.translate(12, -50 + bite); g.fillStyle = "#e8c98a"; g.strokeStyle = INK; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-6, 4); g.lineTo(6, 4); g.lineTo(0, -6); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "#047A3B"; g.beginPath(); g.moveTo(-4, 2); g.lineTo(4, 2); g.stroke(); g.restore();
  }

  // ---- 33 46th peak party: your 46th summit in the game: confetti, and every animal you've met comes to the summit ----
  var KINDS = ["deer", "chipmunk", "birds", "moose", "bear"];
  function metKey() { return HikeGear.mine("pb-sim-met-animals"); }
  /** an animal meeting began @param {string} kind */
  function met(kind) {
    if (KINDS.indexOf(kind) < 0) return;
    var have = metList(); if (have.indexOf(kind) >= 0) return;
    try { localStorage.setItem(metKey(), JSON.stringify(have.concat([kind]))); } catch (e) { /* full: no matter */ }
  }
  /** @returns {string[]} */
  function metList() { try { var v = JSON.parse(localStorage.getItem(metKey()) || "[]"); return Array.isArray(v) ? v.filter(function (k) { return KINDS.indexOf(k) >= 0; }) : []; } catch (e) { return []; } }
  /** the party at your 46th summit (t = seconds into the party) @param {CanvasRenderingContext2D} g @param {number} w @param {number} h @param {number} t @param {[number, number]} top the summit on screen */
  function bigParty(g, w, h, t, top) {
    if (t < 0 || HikeGear.vpeaks() !== 46) return;
    var cols = ["#F8BA0F", "#047A3B", "#3A9FD8", "#D21219", "#8B4FB0"];
    g.save();
    for (var i = 0; i < 70; i++) { var x = (i * 61.7) % w + Math.sin(t * 2 + i) * 10, y = ((i * 37.3) % h + t * (60 + i % 5 * 14)) % h;
      g.fillStyle = cols[i % 5]; g.save(); g.translate(x, y); g.rotate(t * 3 + i); g.fillRect(-3, -1.5, 6, 3); g.restore(); }
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1.6; g.lineCap = "round";
    metList().forEach(function (kind, j) { // round the summit, facing in
      var x = top[0] + (j % 2 ? 1 : -1) * (40 + Math.floor(j / 2) * 34), k = 2.2;
      g.save(); g.translate(x, top[1] + (kind === "birds" ? 40 : 0) + Math.abs(Math.sin(t * 5 + j)) * -4); if (j % 2) g.scale(-1, 1);
      HikeArt.zoo[KINDS.indexOf(kind)](g, k); g.restore();
    });
    g.restore();
  }

  // ---- 41 Rare animals: 1 animal spot in 100 is a cougar or a lynx that slips past (no stop, no question) ----
  /** @param {number} i an animal spot (js/hikeart.js) */
  function rare(i) { return HikeArt.noise(i + 0.917) < 0.01; }
  /** a cougar (even spots) or a lynx, walking past (at the spot, k = its scale) @param {CanvasRenderingContext2D} g @param {number} k @param {number} i */
  function rareAnimal(g, k, i) {
    var cougar = Math.floor(i) % 2 === 0, step = Math.sin(now() / 160) * 2.5 * k, walk = ((now() / 40) % 160 - 80) * k * 0.4;
    g.save(); g.translate(walk, 0); g.strokeStyle = INK; g.lineWidth = 1.3; g.lineCap = "round"; g.lineJoin = "round";
    g.fillStyle = cougar ? "#c49a6c" : "#9aa0a8";
    g.beginPath(); g.moveTo(-7 * k, -5 * k); g.lineTo(-7 * k + step, 0); g.moveTo(-3 * k, -5 * k); g.lineTo(-3 * k - step, 0); g.moveTo(5 * k, -5 * k); g.lineTo(5 * k + step, 0); g.moveTo(8 * k, -5 * k); g.lineTo(8 * k - step, 0); g.stroke(); // legs
    g.beginPath(); g.ellipse(0, -7 * k, 10 * k, 3.6 * k, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // long low body
    g.beginPath(); g.arc(11 * k, -9 * k, 3 * k, 0, Math.PI * 2); g.fill(); g.stroke(); // head
    g.beginPath(); g.moveTo(9.5 * k, -11.5 * k); g.lineTo(10 * k, -14.5 * k); g.lineTo(11.5 * k, -12 * k); g.moveTo(12 * k, -12 * k); g.lineTo(13 * k, -14.5 * k); g.lineTo(13.5 * k, -11 * k); g.fill(); g.stroke(); // ears
    if (cougar) { g.beginPath(); g.moveTo(-9 * k, -7 * k); g.quadraticCurveTo(-18 * k, -6 * k, -17 * k, -1 * k); g.lineWidth = 2 * k / 1.5; g.strokeStyle = "#c49a6c"; g.stroke(); } // the long tail
    else { g.fillStyle = INK; g.fillRect(9.8 * k, -16.5 * k, 0.8 * k, 2.2 * k); g.fillRect(12.8 * k, -16.5 * k, 0.8 * k, 2.2 * k); // the lynx's ear tufts, spots, stubby tail
      [[-5, -8], [-1, -6], [3, -8.5], [-3, -9.5]].forEach(function (s) { g.fillRect(s[0] * k, s[1] * k, 1.1 * k, 1.1 * k); });
      g.strokeStyle = INK; g.beginPath(); g.moveTo(-10 * k, -8 * k); g.lineTo(-13 * k, -9 * k); g.stroke(); }
    g.restore();
  }

  // ---- 46 Crew on the trail: crew on the same hike (the live leaderboard's SimLive rows) stand where they last were,
  // faded, with their photo head and name. Not live play together: where they were at their last save (about 30 s). ----
  /** @type {Record<string, { img: HTMLImageElement | null, round: boolean, tried: number }>} */ var heads = {};
  /** a crew member's head picture, loading in the background @param {Person} p @param {() => void} redraw */
  function headOf(p, redraw) {
    var h = heads[p.id];
    if (h && (h.img || now() - h.tried < 15000)) return h.img && h.img.complete && h.img.naturalWidth ? { img: h.img, round: h.round } : null;
    /** @type {{ img: HTMLImageElement | null, round: boolean, tried: number }} */ var rec = { img: null, round: false, tried: now() };
    heads[p.id] = rec;
    var cut = Photos.find(p.id, "head"), prof = Photos.find(p.id, "profile");
    /** @param {string} u @param {boolean} r */
    function use(u, r) { var img = new Image(); img.onload = function () { rec.img = img; rec.round = r; redraw(); }; img.src = u; }
    if (cut) Photos.url(cut).then(function (u) { use(u, false); }).catch(function () {});
    else if (prof) Photos.url(prof).then(function (u) { use(u, true); }).catch(function () {});
    else if (/^img\/crew-demo\/[a-z0-9-]+\.jpg$/.test(p.pic || "")) use(p.pic || "", true);
    return null;
  }
  /** @param {CanvasRenderingContext2D} g @param {HikeRoute} r @param {(ft: number) => [number, number]} xy @param {number} ftNow @param {number} pose @param {() => void} redraw */
  function crew(g, r, xy, ftNow, pose, redraw) {
    HikeLive.others(r.id).forEach(function (o) {
      var ft = HikeSim.at(r, Math.min(r.steps, o.steps)).mi * 5280;
      if (Math.abs(ft - ftNow) < 12 || Math.abs(ft - ftNow) > 500) return;
      var p = xy(ft), who = (Data.state.people || []).filter(function (x) { return x.id === o.person; })[0];
      if (!who) return;
      g.save(); g.translate(p[0], p[1]); g.globalAlpha = 0.45;
      HikeHiker.hiker(g, 0, pose, false, { head: headOf(who, redraw), pack: "day", colour: "#888888", gear: [], name: "", from: "" });
      g.globalAlpha = 0.8; g.font = "700 11px Roboto, sans-serif"; g.textAlign = "center"; g.fillStyle = INK; g.fillText(String(who.trail || who.name || ""), 0, -78);
      g.restore();
    });
  }

  return { late: late, night: night, owl: owl, idleFrame: idleFrame, drawSnowmen: drawSnowmen, snacking: snacking, snack: snack, met: met, bigParty: bigParty,
    rare: rare, rareAnimal: rareAnimal, crew: crew };
})();
