// MICROPHONE TAP: hands the raw sound to js/naturesound.js in small pieces (an "audio worklet": the browser runs it on its sound thread).
"use strict";
/* global AudioWorkletProcessor, registerProcessor */
registerProcessor("nature-tap", class extends AudioWorkletProcessor {
  process(inputs) { var ch = inputs[0] && inputs[0][0]; if (ch) this.port.postMessage(ch.slice()); return true; }
});
