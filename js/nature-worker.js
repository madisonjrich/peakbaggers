// SOUND WORKER: scores 3 seconds of sound against the sounds in data/naturesounds.js. Runs beside the app (a "web worker") so the
// screen never stutters. Nothing it hears is saved or sent anywhere. Started by js/naturesound.js.
// In:  {id, sound: Float32Array of 144,000 samples (3 s at 48,000 a second)}.  Out: {ready} | {id, scores: Float32Array, 0 to 1} | {error}.
"use strict";
var BASE = new URL("../vendor/", self.location.href).href;
self.Module = { locateFile: function (f) { return BASE + "litert/" + f; }, print: function () {}, printErr: function () {} };
importScripts("../vendor/litert/litert.js");
/* global LiteRT */
var model = LiteRT.loadLiteRt(BASE + "litert/litert_wasm_compat_internal.js")
  .then(function () { return fetch(BASE + "birdnet/adk.tflite"); })
  .then(function (r) { if (!r.ok) throw new Error("No sound model (" + r.status + ")"); return r.arrayBuffer(); })
  .then(function (b) { return LiteRT.loadAndCompile(new Uint8Array(b), { accelerator: "wasm" }); });
model.then(function () { self.postMessage({ ready: true }); }, function (e) { self.postMessage({ error: String(e && e.message || e) }); });
self.onmessage = async function (e) {
  try {
    var m = await model, input = new LiteRT.Tensor(e.data.sound, [1, 144000]), out = await m.run(input);
    var scores = Float32Array.from(out[0].toTypedArray(), function (/** @type {number} */ v) { return 1 / (1 + Math.exp(-v)); });
    out[0].delete(); input.delete();
    self.postMessage({ id: e.data.id, scores: scores });
  } catch (x) { self.postMessage({ error: String(x && x.message || x) }); }
};
