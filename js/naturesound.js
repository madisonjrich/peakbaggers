// @ts-check
// NATURE SOUNDS: listens through the microphone and names birds, frogs and a few mammals, all on the phone, so it works with no signal.
// - The model is BirdNET 2.4 (vendor/birdnet). It listens to 3 seconds at a time; this file hands it the last 3 seconds every 1.5 s.
// - The sound files (about 24 MB) are downloaded once, when asked for, into their own copy (cache "pb-nature-1") that app updates keep.
// - The sound itself is never saved and never leaves the phone.
// - A score is how sure the model is, NOT a tested chance of being right, so the screen shows words, never a percentage.
var NatureSound = (function () {
  "use strict";
  var KEEP = "pb-nature-1", RATE = 48000, LONG = RATE * 3, EVERY = 1500;
  var FILES = ["vendor/litert/litert.js", "vendor/litert/litert_wasm_compat_internal.js", "vendor/litert/litert_wasm_compat_internal.wasm", "vendor/birdnet/adk.tflite"];
  /** One kind heard. @typedef {{ i: number, name: string, latin: string, kind: string, best: number, times: number, last: number, rare: boolean }} Heard */

  /** Is everything on the phone already? @returns {Promise<boolean>} */
  function onPhone() {
    if (!window.caches) return Promise.resolve(false);
    return Promise.all(FILES.map(function (f) { return caches.match(f); })).then(function (r) { return r.every(Boolean); }, function () { return false; });
  }
  /** @returns {Promise<void>} */
  function download() {
    if (!window.caches) return Promise.resolve();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); // ask the phone not to clear it
    return caches.open(KEEP).then(function (c) { return c.addAll(FILES); });
  }

  // How likely a bird is in the High Peaks this week, 0 to 1; null = no yearly pattern known. 48 letters, 4 a month.
  /** @param {string} weeks @param {Date} day @returns {number | null} */
  function chance(weeks, day) {
    if (!weeks) return null;
    var v = (weeks.charCodeAt(day.getMonth() * 4 + Math.min(3, Math.floor((day.getDate() - 1) / 7.75))) - 97) / 25;
    return v * v;
  }
  // What to show from the scores so far. One loud guess isn't enough: under "Likely" it has to come up twice, and a bird that
  // isn't expected this week needs a strong score.
  /** @param {Heard} x */
  function show(x) { return x.rare ? x.best >= 0.8 : x.best >= 0.5 || (x.best >= 0.25 && x.times >= 2); }
  /** @param {number} score */
  function word(score) { return score >= 0.8 ? "Strong match" : score >= 0.5 ? "Likely" : "Maybe"; }

  /** Adds one 3-second result to the list. @param {Record<number, Heard>} heard @param {ArrayLike<number>} scores @param {Date} day @param {number} at */
  function add(heard, scores, day, at) {
    for (var i = 0; i < NATURE_SOUNDS.length; i++) {
      if (scores[i] < 0.25 || NATURE_SOUNDS[i][2] === "not") continue;
      var s = NATURE_SOUNDS[i], c = chance(s[3], day);
      var x = heard[i] || (heard[i] = { i: i, name: s[0], latin: s[1], kind: s[2], best: 0, times: 0, last: 0, rare: c !== null && c < 0.02 });
      x.best = Math.max(x.best, scores[i]); x.times++; x.last = at;
    }
  }
  /** Are people talking over it? @param {ArrayLike<number>} scores */
  function voices(scores) { return NATURE_SOUNDS.some(function (s, i) { return s[0].indexOf("Human") === 0 && scores[i] >= 0.5; }); }

  // Any sample rate -> 48,000 a second (a Bluetooth microphone may give less).
  /** @param {Float32Array} a @param {number} from */
  function resample(a, from) {
    if (from === RATE) return a;
    var n = Math.round(a.length * RATE / from), out = new Float32Array(n);
    for (var i = 0; i < n; i++) { var p = i * from / RATE, k = Math.floor(p), f = p - k; out[i] = a[k] * (1 - f) + (k + 1 < a.length ? a[k + 1] : a[k]) * f; }
    return out;
  }

  // Starts listening. on.scores: every 1.5 s. Returns stop(). Must be called from a tap (iPhone rule for the microphone).
  /** @param {{ ready: () => void, scores: (s: Float32Array) => void, fail: (why: string) => void }} on @returns {{ stop: () => void, analyser: () => AnalyserNode | null }} */
  function listen(on) {
    var stopped = false, busy = false, loaded = false, timer = 0, have = 0;
    /** @type {MediaStream | null} */ var mic = null;
    /** @type {AnalyserNode | null} */ var meter = null;
    /** @type {any} */ var lock = null; // keeps the screen awake
    var ctx = new AudioContext(), size = Math.ceil(ctx.sampleRate * 3), ring = new Float32Array(size), head = 0;
    var worker = new Worker("js/nature-worker.js");
    /** @param {string} why */
    function fail(why) { if (stopped) return; stop(); on.fail(why); }
    worker.onerror = function () { fail("The sound names couldn't load. Try again with a signal."); };
    worker.onmessage = function (e) {
      if (stopped) return;
      if (e.data.error) { console.warn(e.data.error); return fail("The sound names couldn't load. Try again with a signal."); }
      if (e.data.ready) { loaded = true; if (mic) on.ready(); return; }
      busy = false; on.scores(e.data.scores);
    };
    function turn() {
      if (!loaded || busy || have < size) return;
      var a = new Float32Array(size); a.set(ring.subarray(head)); a.set(ring.subarray(0, head), size - head); // oldest first
      var s = resample(a, ctx.sampleRate), sound = new Float32Array(LONG); sound.set(s.subarray(0, LONG));
      busy = true; worker.postMessage({ id: Date.now(), sound: sound }, [sound.buffer]);
    }
    function stop() {
      if (stopped) return;
      stopped = true; clearInterval(timer); worker.terminate();
      if (mic) mic.getTracks().forEach(function (t) { t.stop(); });
      if (lock) lock.release().catch(function () {});
      ctx.close().catch(function () {});
    }
    ctx.resume().catch(function () {});
    // The phone's voice clean-up (made for calls) would wipe out bird song, so it is switched off.
    (navigator.mediaDevices ? navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }) : Promise.reject(new Error("no microphone")))
      .then(function (m) {
        if (stopped) return m.getTracks().forEach(function (t) { t.stop(); });
        mic = m;
        return ctx.audioWorklet.addModule("js/nature-tap.js").then(function () {
          if (stopped) return;
          var src = ctx.createMediaStreamSource(m), tap = new AudioWorkletNode(ctx, "nature-tap", { numberOfOutputs: 0 });
          meter = ctx.createAnalyser(); meter.fftSize = 1024; meter.smoothingTimeConstant = 0;
          src.connect(meter); src.connect(tap);
          tap.port.onmessage = function (e) {
            /** @type {Float32Array} */ var d = e.data;
            for (var i = 0; i < d.length; i++) { ring[head] = d[i]; head = (head + 1) % size; }
            have = Math.min(size, have + d.length);
          };
          timer = window.setInterval(turn, EVERY);
          if (loaded) on.ready();
          var wl = /** @type {any} */ (navigator).wakeLock;
          if (wl) wl.request("screen").then(function (/** @type {any} */ l) { if (stopped) l.release(); else lock = l; }, function () {});
        });
      }).catch(function (e) {
        fail(e && e.name === "NotAllowedError" ? "The microphone is off for this app. Allow it when the phone asks, then try again." : "The microphone couldn't start.");
      });
    return { stop: stop, analyser: function () { return meter; } };
  }

  return { onPhone: onPhone, download: download, listen: listen, add: add, show: show, word: word, voices: voices, chance: chance, resample: resample };
})();
