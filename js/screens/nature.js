// @ts-check
// WHAT IS THIS? (#nature[/plant|scat|rock|sound], owner Dec 26 2026): names a plant, droppings or a rock from a photo, and birds and
// animals by ear. Opened from the yellow + menu.
// - Plant: the photo goes through our server to Pl@ntNet (apps-script/NatureID.gs). Needs signal.
// - Droppings and rocks: a photo guess through our server, plus the field guide in data/natureguide.js (no signal needed).
// - Sounds: all on the phone (js/naturesound.js). No signal needed once downloaded.
// Matches are shown in words (Strong match / Likely / Maybe), because the services' scores are not a tested chance of being right.
var Nature = (function () {
  "use strict";
  var h = U.h, NS = "http://www.w3.org/2000/svg";
  /** @typedef {"plant" | "scat" | "rock" | "sound"} Kind */
  /** @type {[Kind, string][]} */ var KINDS = [["plant", "Plant"], ["scat", "Droppings"], ["rock", "Rock"], ["sound", "Sound"]];
  /** One answer from the server. @typedef {{ name: string, latin?: string, word: string, why?: string, pic?: string, credit?: string }} Match */
  /** What the ear has heard since the app opened. @type {Record<number, any>} */ var heard = {};
  var shape = ""; // which droppings shape is picked

  /** @param {string[]} args @returns {View} */
  function view(args) {
    /** @type {Kind} */ var kind = KINDS.some(function (k) { return k[0] === args[0]; }) ? /** @type {Kind} */ (args[0]) : "plant";
    var body = h("main", { class: "screen nature" },
      h("div", { class: "chips nature-kinds" }, KINDS.map(function (k) {
        return h("button", { type: "button", class: "chip", "aria-pressed": String(k[0] === kind), onclick: function () { location.replace("#nature/" + k[0]); } }, k[1]);
      })),
      kind === "sound" ? ear() : lens(kind));
    return { top: App.top("What is this?", "", true), body: body };
  }

  // ---------- The camera side ----------
  /** @param {Kind} kind */
  function lens(kind) {
    var out = h("div", { class: "nature-out", "aria-live": "polite" });
    /** @param {boolean} camera */
    function pick(camera) {
      var file = h("input", { type: "file", accept: "image/*", capture: camera ? "environment" : null, class: "sr-only", tabindex: "-1", "aria-hidden": "true" });
      file.addEventListener("change", function () { var f = file.files && file.files[0]; file.value = ""; if (f) identify(kind, f, out); });
      return file;
    }
    var cam = pick(true), roll = pick(false);
    return [
      h("div", { class: "nature-shoot" }, cam, roll,
        h("button", { type: "button", class: "btn nature-go", onclick: function () { cam.click(); } }, "Take a photo"),
        h("button", { type: "button", class: "btn light", onclick: function () { roll.click(); } }, "Choose a photo")),
      out,
      kind === "scat" ? droppings() : kind === "rock" ? rocks() : null,
      h("p", { class: "fine" }, kind === "plant" ? "A match is a guess, never proof that a plant is safe to eat or touch. Plant matches by Pl@ntNet. No signal? Take the photo now and choose it here later."
        : kind === "scat" ? "Don't touch it: droppings can carry germs that make you sick. Sizes overlap, so look for more than one clue. Drawings are all to one scale."
          : "Color swatches are drawings, not photos. Weathered or wet rock can look quite different.")
    ];
  }

  /** @param {Kind} kind @param {File} file @param {HTMLElement} out */
  function identify(kind, file, out) {
    U.clear(out);
    var pic = URL.createObjectURL(file), img = h("img", { class: "nature-shot", src: pic, alt: "Your photo" });
    var state = h("p", { class: "nature-state", role: "status" }, "Looking...");
    out.appendChild(img); out.appendChild(state);
    /** @param {string} t */
    function say(t) { state.textContent = t; }
    if (Data.demo) return say("Photo matching works once you're signed in.");
    if (navigator.onLine === false) return say("No signal. The photo is still in your photos if you saved it: choose it here later.");
    Busy.wrap(Photos.shrink(file).then(Photos.toBase64).then(function (jpeg) {
      return Data.call("identify", { kind: kind, jpeg: jpeg, month: new Date().getMonth() + 1 });
    })).then(function (r) {
      if (!r.ok) return say(r.error === "Unknown action." ? "Photo matching isn't turned on yet." : r.error || "That didn't work. Try again."); // "Unknown action" = the server is older than the app
      var list = /** @type {Match[]} */ (r.matches || []);
      if (!list.length) return say(String(r.note || "No match. Try closer, with one thing filling the photo."));
      state.remove();
      out.appendChild(h("ol", { class: "nature-list" }, list.map(match)));
      if (r.note) out.appendChild(h("p", { class: "nature-note" }, String(r.note)));
    }, function (e) { say(e && e.message ? e.message : "Couldn't reach the server. Try again with a signal."); });
  }

  /** @param {Match} m */
  function match(m) {
    return h("li", { class: "nature-match" },
      m.pic ? h("img", { src: m.pic, alt: "", loading: "lazy", referrerpolicy: "no-referrer" }) : null,
      h("div", { class: "grow" }, h("b", null, m.name), m.latin && m.latin !== m.name ? h("i", null, m.latin) : null, m.why ? h("p", null, m.why) : null,
        m.credit ? h("small", null, "Photo: " + m.credit) : null),
      h("span", { class: "nature-word w-" + m.word.split(" ")[0].toLowerCase() }, m.word));
  }

  // ---------- The field guide ----------
  /** @param {string[]} keys */
  function sources(keys) {
    return h("small", { class: "nature-src" }, keys.map(function (k, i) { return [i ? ", " : "", h("a", { href: GUIDE_SOURCES[k][1], target: "_blank", rel: "noopener" }, GUIDE_SOURCES[k][0])]; }));
  }
  function droppings() {
    var SHAPES = [["", "All"], ["pellets", "Pellets"], ["rope", "Rope or tube"], ["pile", "Loose pile"], ["bird", "Bird"]];
    var list = h("ul", { class: "nature-guide" }), chips = h("div", { class: "chips" });
    function draw() {
      U.clear(list); U.clear(chips);
      SHAPES.forEach(function (s) { chips.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(s[0] === shape), onclick: function () { shape = s[0]; draw(); } }, s[1])); });
      DROPPINGS.filter(function (d) { return !shape || d.shape === shape; }).forEach(function (d) {
        list.appendChild(h("li", null, sketch(d.draw), h("b", null, d.name), h("span", { class: "nature-size" }, d.size), h("p", null, d.look), sources(d.src)));
      });
    }
    draw();
    return [h("h2", null, "Field guide"), chips, list];
  }
  function rocks() {
    return [h("h2", null, "Common High Peaks rocks"), h("ul", { class: "nature-guide rocks" }, ROCKS.map(function (r, i) {
      return h("li", null, swatch(r.tint, i), h("b", null, r.name), h("span", { class: "nature-size" }, r.where), h("p", null, r.look), sources(r.src));
    }))];
  }

  /** @param {string} tag @param {Record<string, string | number>} at */
  function svg(tag, at) { var e = document.createElementNS(NS, tag); Object.keys(at).forEach(function (k) { e.setAttribute(k, String(at[k])); }); return e; }
  // The droppings, all at 18 px to the inch, so a bear's really is that much bigger than a deer's.
  /** @param {[string, number, number, number]} d */
  function sketch(d) {
    var IN = 18, len = d[1] * IN, wide = d[2] * IN, n = d[3], kind = d[0], pellet = kind === "oval" || kind === "point" || kind === "curve";
    var W = pellet ? Math.ceil(n / 2) * (len + 5) + 6 : len + 8, H = pellet ? 2 * (wide + 6) + 4 : kind === "fold" ? wide * 2.6 + 6 : n * (wide + 6) + 4, i;
    if (kind === "fold") W = len / 1.7 + 12;
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, "aria-hidden": "true", class: "nature-sketch" });
    /** @param {string} p @param {number} w */
    function stroke(p, w) { s.appendChild(svg("path", { d: p, fill: "none", stroke: "#a9855c", "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" })); }
    if (pellet) for (i = 0; i < n; i++) {
      var cx = 5 + len / 2 + Math.floor(i / 2) * (len + 5) + (i % 2 ? 3 : 0), cy = 4 + wide / 2 + (i % 2) * (wide + 5), turn = "rotate(" + ((i * 37) % 50 - 25) + " " + cx + " " + cy + ")";
      var L = cx - len / 2, R = cx + len / 2, T = cy - wide / 2, B = cy + wide / 2;
      s.appendChild(kind === "oval" ? svg("ellipse", { cx: cx, cy: cy, rx: len / 2, ry: wide / 2, fill: "#a9855c", transform: turn })
        : kind === "point" ? svg("path", { d: "M" + L + " " + cy + "Q" + L + " " + T + " " + cx + " " + T + "Q" + (R - 1) + " " + T + " " + (R + 1) + " " + cy + "Q" + (R - 1) + " " + B + " " + cx + " " + B + "Q" + L + " " + B + " " + L + " " + cy + "Z", fill: "#a9855c", transform: turn })
          : svg("path", { d: "M" + (L + 2) + " " + (cy + 2) + "Q" + cx + " " + (cy - wide) + " " + (R - 2) + " " + (cy + 2), fill: "none", stroke: "#a9855c", "stroke-width": wide, "stroke-linecap": "round", transform: turn }));
    }
    else if (kind === "rope") { // a tube that narrows to a point at both ends
      var m = H / 2, a = wide / 2, e = Math.min(len * 0.22, wide * 1.3);
      s.appendChild(svg("path", { d: "M4 " + (m + 1) + "Q" + (4 + e * 0.6) + " " + (m - a) + " " + (4 + e) + " " + (m - a) + "Q" + (W * 0.5) + " " + (m - a * 0.75) + " " + (W - 4 - e) + " " + (m - a) + "Q" + (W - 4 - e * 0.4) + " " + (m - a) + " " + (W - 4) + " " + (m - 1) +
        "Q" + (W - 4 - e * 0.6) + " " + (m + a) + " " + (W - 4 - e) + " " + (m + a) + "Q" + (W * 0.5) + " " + (m + a * 0.8) + " " + (4 + e) + " " + (m + a) + "Q" + (4 + e * 0.4) + " " + (m + a) + " 4 " + (m + 1) + "Z", fill: "#a9855c" }));
    } else if (kind === "segment") for (i = 0; i < n; i++) {
      for (var j = 0, c = Math.max(3, Math.round(d[1] / 0.85)); j < c; j++) s.appendChild(svg("rect", { x: 4 + j * len / c, y: 4 + i * (wide + 5) + (j % 2), width: len / c - 1.2, height: wide, rx: wide * 0.36, fill: "#a9855c" }));
    } else if (kind === "fold") { var x0 = wide / 2 + 4, x1 = W - wide / 2 - 4, y0 = wide / 2 + 3; stroke("M" + x0 + " " + (y0 + wide * 1.4) + "C" + x1 + " " + (y0 + wide * 1.7) + " " + (x1 + 4) + " " + y0 + " " + (x0 + 6) + " " + y0, wide * 0.85); }
    else if (kind === "loose") for (i = 0; i < 26; i++) { var t = i * 2.4, q = Math.sqrt(i / 26); s.appendChild(svg("circle", { cx: W / 2 + Math.cos(t) * q * (len / 2 - 3), cy: H / 2 + Math.sin(t) * q * (wide / 2 - 2), r: 3 + (i % 3) * 1.3, fill: i % 4 ? "#a9855c" : "#7a5b3b" })); }
    else { stroke("M6 " + (H / 2 + 5) + "Q" + (W * 0.2) + " " + (H / 2 - 1) + " " + (W - 9) + " " + (H / 2 - 1) + "q5 0 4 6", wide); stroke("M6 " + (H / 2 + 5) + "l2 -1.4", wide); s.lastElementChild && s.lastElementChild.setAttribute("stroke", "#f1efe9"); }
    return h("span", { class: "nature-draw" }, /** @type {any} */ (s));
  }
  // A patch of rock texture: angular grains in the rock's three colours, the same every time.
  /** @param {[string, string, string]} c @param {number} seed */
  function swatch(c, seed) {
    var s = svg("svg", { viewBox: "0 0 72 72", width: 72, height: 72, "aria-hidden": "true", class: "nature-rock" }), r = seed * 97 + 13;
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    s.appendChild(svg("rect", { width: 72, height: 72, fill: c[0] }));
    for (var i = 0; i < 46; i++) {
      var x = rnd() * 72, y = rnd() * 72, a = (seed === 0 ? 5 : 2.5) + rnd() * (seed === 0 ? 11 : 4), pts = [];
      for (var k = 0; k < 5; k++) { var t = k * 1.257 + rnd() * 0.7; pts.push((x + Math.cos(t) * a * (seed === 1 ? 2 : 1)).toFixed(1) + "," + (y + Math.sin(t) * a * 0.7).toFixed(1)); }
      s.appendChild(svg("polygon", { points: pts.join(" "), fill: c[1 + (i % 3 ? 0 : 1)], opacity: 0.35 + rnd() * 0.55 }));
    }
    return s;
  }

  // ---------- The ear ----------
  function ear() {
    /** @type {ReturnType<typeof NatureSound.listen> | null} */ var on = null;
    var state = h("p", { class: "nature-state", role: "status" }), list = h("ol", { class: "nature-list", "aria-live": "polite" });
    var strip = h("canvas", { class: "nature-strip", width: "700", height: "220", "aria-hidden": "true" });
    var go = h("button", { type: "button", class: "btn nature-go", onclick: press }, "Listen");
    var get = h("button", { type: "button", class: "btn light", onclick: save }, "Download for no signal (24 MB)"); get.hidden = true;
    var wipe = h("button", { type: "button", class: "btn light", onclick: function () { heard = {}; draw(); } }, "Clear list");
    NatureSound.onPhone().then(function (yes) { get.hidden = yes || !window.caches; });
    function save() {
      get.disabled = true; get.textContent = "Downloading...";
      return Busy.wrap(NatureSound.download()).then(function () { get.hidden = true; App.toast("Sounds now work with no signal."); return true; },
        function () { get.disabled = false; get.textContent = "Download for no signal (24 MB)"; App.toast("The download stopped. Try again with a better signal."); return false; });
    }
    function stop() { if (on) on.stop(); on = null; go.textContent = "Listen"; go.classList.remove("on"); state.textContent = ""; window.removeEventListener("hashchange", stop); document.removeEventListener("visibilitychange", hide); }
    function hide() { if (document.hidden) stop(); }
    function press() {
      if (on) return stop();
      go.textContent = "Stop"; go.classList.add("on"); state.textContent = "Getting ready...";
      window.addEventListener("hashchange", stop); document.addEventListener("visibilitychange", hide);
      on = NatureSound.listen({
        ready: function () { state.textContent = "Listening"; paint(); },
        fail: function (why) { stop(); state.textContent = why; },
        scores: function (s) {
          NatureSound.add(heard, s, new Date(), Date.now());
          state.textContent = NatureSound.voices(s) ? "Hearing voices. Quiet for a moment helps." : "Listening";
          draw();
        }
      });
    }
    // The sound as a moving picture (a spectrogram): time runs left, high notes at the top, up to 12,000 Hz. Bird song shows as bright marks.
    function paint() {
      var g = /** @type {CanvasRenderingContext2D} */ (strip.getContext("2d")), bins = new Uint8Array(512);
      (function step() {
        var a = on && on.analyser();
        if (!a || !strip.isConnected) return;
        a.getByteFrequencyData(bins);
        g.drawImage(strip, -2, 0);
        var top = Math.min(512, Math.round(12000 / (a.context.sampleRate / 1024)));
        for (var y = 0; y < 220; y += 2) { var v = bins[Math.floor((1 - y / 220) * top)] / 255; g.fillStyle = v < 0.25 ? "#1c1d21" : "rgb(" + [28 + 220 * v, 29 + 157 * v * v, 33 * (1 - v)].map(Math.round).join() + ")"; g.fillRect(698, y, 2, 2); }
        requestAnimationFrame(step);
      })();
    }
    function draw() {
      U.clear(list);
      var show = Object.keys(heard).map(function (k) { return heard[+k]; }).filter(NatureSound.show).sort(function (a, b) { return b.last - a.last || b.best - a.best; });
      wipe.hidden = !show.length;
      show.forEach(function (x) {
        list.appendChild(match({ name: x.name, latin: x.latin, word: NatureSound.word(x.best), why: x.rare ? "Unusual here this week, so check it." : "" }));
        if (Date.now() - x.last < 3000 && list.lastElementChild) list.lastElementChild.classList.add("now");
      });
    }
    draw();
    return [h("div", { class: "nature-shoot" }, go, get), strip, state, list, wipe,
      h("p", { class: "fine" }, "Knows birds, seven frogs and toads, coyote, dog, deer, red and gray squirrel, and chipmunk. It can't name moose, bear or fox. The sound stays on this phone and isn't kept. Names by ",
        h("a", { href: "https://birdnet.cornell.edu/", target: "_blank", rel: "noopener" }, "BirdNET"), " (Cornell Lab of Ornithology, Chemnitz University of Technology), ",
        h("a", { href: "https://creativecommons.org/licenses/by-nc-sa/4.0/", target: "_blank", rel: "noopener" }, "CC BY-NC-SA 4.0"), ", cut down to this area.")];
  }

  return { view: view };
})();
