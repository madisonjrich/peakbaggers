// @ts-check
// TREES ON THE SUMMITS: the ground and trees around someone standing on a High Peak (js/map3dtop.js), drawn over the 3D map at true size.
// data/summitview/PEAK.json: the ground around the eye, 151 x 151 spots 1 metre apart, and every tree in sight within 150 metres; past
// that, the ground every 4 metres out to 168. All come from USGS laser surveys (May 2015; the nine western summits May and June 2024): each tree
// stands where the survey hit it, as tall and as wide as it was, so the gaps between them are the real ones (owner, Dec 26 2026).
// Trees whose branches would reach you step straight back, up to 4.5 metres of room, and keep a full, natural width (owner, Dec 26 2026).
var Map3dTrees = (function () {
  "use strict";
  var N = 151, HALF = 75, MID = 42, CLOSE = 16, FAR = 45, BACK = 85, STEP = 4, on = true;
  /** @typedef {{ p: Float32Array, t: Float32Array, s: Float32Array, i: Uint16Array }} Shape */
  /** @typedef {{ v: any, n: number, bin: any[], many: number, far?: boolean }} Body one shape on the graphics chip */
  /** What a summit file holds, unpacked. built = Whiteface's buildings. @typedef {{ p: Float32Array, up: Float32Array, c: Uint8Array, i: Uint16Array, bp: Float32Array, bc: Uint8Array, bn: Float32Array, bi: Uint16Array, sets: Float32Array[], built: { p: Float32Array, c: Uint8Array } | null }} Ground */
  /** @type {any} */ var map = null;
  /** @type {any} */ var gl = null;
  /** @type {any} */ var ground = null;
  /** @type {any} */ var back;
  /** @type {any} */ var ring;
  /** @type {any} */ var leaf;
  /** @type {any} */ var bark;
  /** @type {Shape[]} */ var tree;
  /** @type {{ data: Ground | null, at: number[], made: Body[] | null, built: Body | null } | null} */ var scene = null;
  var NOISE = "float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\nfloat n(vec2 p){ vec2 a = floor(p), b = fract(p); b = b * b * (3.0 - 2.0 * b); return mix(mix(h(a), h(a + vec2(1, 0)), b.x), mix(h(a + vec2(0, 1)), h(a + vec2(1, 1)), b.x), b.y); }\n";
  // The aerial photo's colour a little way off, given back the detail it is too coarse for: bare rock turns stone gray with stains, cracks
  // and patches of growth, instead of a smooth pinkish sheet (owner, Dec 26 2026); woods and grass get some mottling.
  var AWAY = "vec3 away(vec3 k, vec2 p, float w){ float l = dot(k, vec3(.3, .59, .11)), bare = smoothstep(.27, .42, l) * (1.0 - smoothstep(.015, .07, k.g - (k.r + k.b) * .5)); float s1 = clamp(1.0 - w * .35, 0.0, 1.0), s2 = clamp(1.0 - w * 1.2, 0.0, 1.0), s3 = clamp(1.0 - w * 4.0, 0.0, 1.0);" +
    " float a = n(p * .22 + 5.0), b = n(p * .8), c = n(p * 2.7 + 9.0), d = n(p * 9.0); vec3 stone = min(l, .56) * vec3(.86, .85, .80) * (1.0 + (a - .5) * .5 * s1 + (b - .5) * .5 * s1 + (c - .5) * .45 * s2 + (d - .5) * .35 * s3); float crack = abs(n(vec2(p.x * .22 + p.y * .1, p.y * .3 - p.x * .12) + 3.0) - .5) + abs(c - .5) * .12; stone *= 1.0 - .4 * (1.0 - smoothstep(0.0, .03, crack)) * s1;" +
    " stone = mix(stone, vec3(.21, .24, .13) * (.8 + .5 * c), smoothstep(.56, .68, b * .55 + a * .45 + (c - .5) * .25 * s2) * .85 * s1); vec3 green = min(k, vec3(.6)) * (1.0 + (b - .5) * .35 * s1 + (c - .5) * .4 * s2 + (d - .5) * .3 * s3); return mix(green, stone, bare); }\n";
  var GV = "#version 300 es\nin vec3 p; in vec4 c; in vec3 up; out vec4 k; out vec3 q, u; uniform mat4 m; void main(){ k = c; q = p; u = up; gl_Position = m * vec4(p, 1.0); }";
  // Close to the feet the photo is too coarse, so rock and low growth get their own grain; far off it is the photo's colour alone.
  var GF = "#version 300 es\nprecision highp float; in vec4 k; in vec3 q, u; out vec4 f;\n" + NOISE + AWAY + "void main(){ vec2 p = q.xz; float far = length(q), w = length(fwidth(p)), fine = clamp(1.0 - w * 14.0, 0.0, 1.0), mid = clamp(1.0 - w * 3.0, 0.0, 1.0);" +
    " float a = n(p * 1.3), b = n(p * 4.1 + 9.0), c = n(p * 17.0), d = n(p * 61.0), g = n(p * 190.0); float edge = k.a + (a - .5) * .55 * mid + (b - .5) * .4 * mid + (c - .5) * .16 * fine; float rock = smoothstep(.40, .47, edge);" +
    " float light = clamp(.62 + .5 * dot(normalize(u), normalize(vec3(.45, .75, .4))), .45, 1.15); float lum = dot(k.rgb, vec3(.3, .59, .11));" +
    " vec3 stone = mix(vec3(.47, .46, .43), min(vec3(lum), vec3(.62)) * vec3(1.02, 1.0, .95), .35) * (1.0 + (b - .5) * .28 * mid + (c - .5) * .26 * fine + (d - .5) * .24 * fine + (g - .5) * .2 * fine); float moss = n(p * 2.3 + 31.0) * .5 + n(p * 9.0 + 11.0) * .3 + n(p * 37.0) * .2 * fine; stone = mix(stone, stone * vec3(.70, .74, .66), smoothstep(.50, .66, moss) * .75 * mid); stone = mix(stone, vec3(.62, .63, .57), smoothstep(.72, .8, n(p * 13.0 + 70.0)) * .35 * fine);" +
    " float crack = abs(n(vec2(p.x * .5 + p.y * .3, p.y * .9 - p.x * .4) + 3.0) - .5) + abs(n(p * 6.0) - .5) * .10; stone *= 1.0 - .45 * (1.0 - smoothstep(.0, .022, crack)) * mid;" +
    " vec3 low = mix(mix(vec3(.20, .19, .10), vec3(.33, .29, .16), smoothstep(.3, .7, b)), k.rgb * vec3(1.0, 1.02, .9), .45); low *= 1.0 + (c - .5) * .7 * fine + (d - .5) * .6 * fine + (g - .5) * .5 * fine; low = mix(low, vec3(.16, .23, .09), smoothstep(.55, .75, n(p * 2.6 + 50.0)) * .5 * mid);" +
    " vec3 o = mix(low, stone, rock) * light; o = mix(o, away(k.rgb, p, w) * mix(light, 1.0, .5), smoothstep(18.0, 60.0, far)); float show = 1.0 - smoothstep(60.0, 74.0, far); f = vec4(o * show, show); }";
  // A tree is a dark cone inside rings of drooping branches. a = where it stands and its height, b = its half width, turn and shade.
  var TV = "#version 300 es\nin vec3 p; in vec2 t; in float s; in vec4 a; in vec3 b; out vec3 k; out vec2 u; out float solid; uniform mat4 m; void main(){ float x = cos(b.y), y = sin(b.y); vec3 q = vec3(p.x * x - p.z * y, p.y, p.x * y + p.z * x); vec3 side = length(q.xz) > .001 ? normalize(vec3(q.x, .5, q.z)) : vec3(0, 1, 0); float light = .55 + .6 * max(0.0, dot(side, normalize(vec3(.45, .75, .4)))); float deep = mix(.45, 1.0, smoothstep(.1, .85, length(p.xz) / max(.05, pow(max(0.0, 1.0 - p.y), .8)))) * mix(.62, 1.08, p.y); if (s < .5) deep *= .55 + s * 1.7; else deep = .42; if (s > 2.5) deep = mix(.5, .95, p.y);" +
    " k = mix(vec3(.125, .18, .115), vec3(.19, .235, .135), b.z) * light * deep * 1.15; if (s > 1.5 && s < 2.5) k = vec3(.30, .26, .22) * light; u = t; solid = s; gl_Position = m * vec4(a.x + q.x * b.x, a.y + p.y * a.w, a.z + q.z * b.x, 1.0); }";
  var TF = "#version 300 es\nprecision mediump float; in vec3 k; in vec2 u; in float solid; uniform sampler2D i; out vec4 f; void main(){ if (gl_FragCoord.w > .8) discard; /* within 1.25 metres: a branch pushed out of your face */ if (solid > .5) { f = vec4(k, 1.0); return; } vec4 c = texture(i, u); if (c.a < .38) discard; f = vec4(k * (.35 + c.g * 1.75), 1.0); }";

  var BV = "#version 300 es\nin vec3 p; in vec4 c; out vec3 k; uniform mat4 m; void main(){ k = c.rgb; gl_Position = m * vec4(p, 1.0); }";
  var BF = "#version 300 es\nprecision mediump float; in vec3 k; out vec4 f; void main(){ f = vec4(k, 1.0); }";

  // The ground from about 55 to 168 metres: the photo's colour with some grain, lit by its own slope.
  var RF = "#version 300 es\nprecision highp float; in vec4 k; in vec3 q, u; out vec4 f;\n" + NOISE + AWAY + "void main(){ vec2 p = q.xz; float light = clamp(.62 + .5 * dot(normalize(u), normalize(vec3(.45, .75, .4))), .45, 1.15); f = vec4(away(k.rgb, p, length(fwidth(p))) * mix(light, 1.0, .5), 1.0); }";

  // ---- reading
  /** @param {string} text @returns {Promise<Uint8Array>} */
  function unzip(text) { var s = atob(text), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Response(/** @type {ReadableStream} */ (new Blob([b]).stream()).pipeThrough(/** @type {any} */ (new DecompressionStream("deflate")))).arrayBuffer().then(function (r) { return new Uint8Array(r); }); }
  /** @param {any} d @returns {Promise<Ground>} */
  function read(d) {
    return Promise.all([unzip(d.ground), d.n ? unzip(d.trees) : new Uint8Array(0), unzip(d.back), d.built ? unzip(d.built) : null]).then(function (r) {
      var g = r[0], t = r[1], m = N * N, high = new Float32Array(m), v = 0, i = 0, j, k = 0;
      for (i = 0; i < m; i++) { v = (v + (g[i] | g[m + i] << 8)) << 16 >> 16; high[i] = v / 100; }
      var p = new Float32Array(m * 3), up = new Float32Array(m * 3), c = new Uint8Array(m * 4), /** @type {number[]} */ at = [];
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
        k = j * N + i; p[k * 3] = i - HALF; p[k * 3 + 1] = high[k]; p[k * 3 + 2] = HALF - j; // east, up, south
        var e = high[j * N + Math.min(N - 1, i + 1)] - high[j * N + Math.max(0, i - 1)], s = high[Math.max(0, j - 1) * N + i] - high[Math.min(N - 1, j + 1) * N + i]; up[k * 3] = -e / 2; up[k * 3 + 1] = 1; up[k * 3 + 2] = -s / 2;
        for (var q = 0; q < 4; q++) c[k * 4 + q] = g[m * 2 + q * m + k];
        if (i < N - 1 && j < N - 1) at.push(k, k + 1, k + N, k + 1, k + N + 1, k + N);
      }
      var n = d.n, b = r[2], o = BACK * BACK, bp = new Float32Array(o * 3), bc = new Uint8Array(o * 4), bn = new Float32Array(o * 3), low = new Float32Array(o), /** @type {number[]} */ bi = [];
      /** @type {number[]} */ var near = [], /** @type {number[]} */ mid = [], /** @type {number[]} */ far = [], /** @type {number[]} */ last = [];
      for (j = 0; j < BACK; j++) for (i = 0; i < BACK; i++) { // the ring past the near ground, where the map's own ground is too coarse and leaves cracks
        k = j * BACK + i; low[k] = ((b[k * 2] | b[k * 2 + 1] << 8) << 16 >> 16) / 10; bp[k * 3] = (i - MID) * STEP; bp[k * 3 + 1] = low[k]; bp[k * 3 + 2] = (MID - j) * STEP; for (q = 0; q < 3; q++) bc[k * 4 + q] = b[o * 2 + k * 3 + q];
        var off = Math.hypot(i + .5 - MID, j + .5 - MID) * STEP; if (off > 52 && off < 165) bi.push(k, k + 1, k + BACK, k + 1, k + BACK + 1, k + BACK);
      }
      for (j = 1; j < BACK - 1; j++) for (i = 1; i < BACK - 1; i++) { k = j * BACK + i; bn[k * 3] = low[k - 1] - low[k + 1]; bn[k * 3 + 1] = 2 * STEP; bn[k * 3 + 2] = low[k + BACK] - low[k - BACK]; }
      for (i = 0; i < n; i++) {
        var w = [0, 1, 2].map(function (o) { return (t[(o * n + i) * 2] | t[(o * n + i) * 2 + 1] << 8) << 16 >> 16; }), x = w[0] / 100, y = w[1] / 100, rnd = Math.abs(Math.sin(i * 12.9898 + x * 78.233) * 43758.5453) % 1;
        var away = Math.hypot(x, y); (away < CLOSE ? near : away < FAR ? mid : away < HALF - 1 ? far : last).push(x, w[2] / 100 - .1, -y, t[n * 6 + i] * .06 + .1, t[n * 7 + i] * .012, rnd * 6.283, rnd * 7 % 1);
      }
      return { p: p, up: up, c: c, i: new Uint16Array(at), bp: bp, bc: bc, bn: bn, bi: new Uint16Array(bi), built: buildings(r[3]), sets: [near, mid, far, last].map(function (l) { return new Float32Array(l); }) };
    });
  }
  /** Whiteface's round station and stone house: corners in centimetres from the standing spot, then their colours. @param {Uint8Array | null} b */
  function buildings(b) {
    if (!b) return null; var n = b.length / 9, p = new Float32Array(n * 3), c = new Uint8Array(n * 4);
    for (var i = 0; i < n * 3; i++) p[i] = ((b[i * 2] | b[i * 2 + 1] << 8) << 16 >> 16) / 100;
    for (i = 0; i < n; i++) for (var k = 0; k < 3; k++) c[i * 4 + k] = b[n * 6 + i * 3 + k];
    return { p: p, c: c };
  }
  /** @param {string} id a peak */
  function load(id) { return fetch("data/summitview/" + id + ".json?3").then(function (r) { if (!r.ok) throw new Error("summit " + r.status); return r.json(); }).then(read); }

  // ---- shapes
  /** How wide a tree is at a height (0 foot, 1 tip). The survey's outlines were fitted with this same curve. @param {number} t */
  function wide(t) { return Math.pow(Math.max(0, 1 - t), .8); }
  /** One tree, 1 high and 1 across from trunk to tip: `rings` of `arms` branches round a dark cone. @param {number} rings @param {number} arms @param {number} sides @returns {Shape} */
  function fir(rings, arms, sides) {
    /** @type {number[]} */ var p = [], /** @type {number[]} */ t = [], /** @type {number[]} */ s = [], /** @type {number[]} */ i = [], n = 0, tall = .34; // a tree is about three times as tall as it is wide from trunk to tip
    /** @param {number} x @param {number} y @param {number} z @param {number} u @param {number} v @param {number} solid */
    function dot(x, y, z, u, v, solid) { p.push(x, y, z); t.push(u, v); s.push(solid); return n++; }
    for (var e = 0; e < 5; e++) for (var a = 0; a <= sides; a++) { var y = .04 + e / 4 * .93, r = wide(y) * .5, q = a / sides * 6.283; dot(Math.cos(q) * r, y, Math.sin(q) * r, 0, 0, 1); if (e && a) i.push(n - 1, n - 2, n - 2 - sides, n - 2, n - 3 - sides, n - 2 - sides); }
    [0, 1.57].forEach(function (q) { var c = Math.cos(q) * .07, d = Math.sin(q) * .07, o = n; dot(-c, 0, -d, 0, 0, 2); dot(c, 0, d, 0, 0, 2); dot(c * .3, .9, d * .3, 0, 0, 2); dot(-c * .3, .9, -d * .3, 0, 0, 2); i.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    for (var k = 0; k < rings; k++) {
      var at = .05 + Math.pow(k / rings, .95) * .9, reach = wide(at) * 1.06, count = Math.max(3, Math.round(arms * (1 - .5 * at)));
      for (var b = 0; b < count; b++) {
        var odd = Math.sin(k * 12.7 + b * 78.2) * 43758.5; odd -= Math.floor(odd); var turn = (b + (k % 2) * .5 + odd * .6) / count * 6.283, len = reach * (.78 + .26 * odd), half = Math.min(.36, 2 / count) * len + .02, cx = Math.cos(turn), cz = Math.sin(turn);
        var root = at + .02, lift = Math.max(0, Math.min(1, (at - .55) / .4)), end = at + (-.035 - .05 * (1 - at)) * (1 - lift) + .03 * lift + (odd - .5) * .04; // low branches droop, the top ones reach up, little by little
        [.75, -.75].forEach(function (roll) { // two crossed sprays along the branch, so it has body from every side
          var sx = -cz * half * Math.cos(roll), sz = cx * half * Math.cos(roll), sy = half * Math.sin(roll) * tall, o = n, dim = .4 * Math.abs(Math.sin(k * 3.3 + b * 9.1 + roll));
          dot(cx * .02 - sx, root - sy, cz * .02 - sz, 0, 0, dim); dot(cx * .02 + sx, root + sy, cz * .02 + sz, 0, 1, dim); dot(cx * len + sx, end + sy, cz * len + sz, 1, 1, dim); dot(cx * len - sx, end - sy, cz * len - sz, 1, 0, dim); i.push(o, o + 1, o + 2, o, o + 2, o + 3);
        });
      }
    }
    for (var f = 0; f < 2; f++) { var h = n, u = f ? 0 : .07, g = f ? .07 : 0; dot(-u, .88, -g, 0, 0, 0); dot(u, .88, g, 0, 1, 0); dot(u, 1.0, g, 1, 1, 0); dot(-u, 1.0, -g, 1, 0, 0); i.push(h, h + 1, h + 2, h, h + 2, h + 3); }
    return { p: new Float32Array(p), t: new Float32Array(t), s: new Float32Array(s), i: new Uint16Array(i) };
  }
  /** The same outline in a few flat faces, for trees too far off to show branches. @returns {Shape} */
  function spike() {
    /** @type {number[]} */ var p = [], /** @type {number[]} */ t = [], /** @type {number[]} */ s = [], /** @type {number[]} */ i = [], n = 0; [[0, .55], [.38, 1]].forEach(function (l) { for (var a = 0; a < 6; a++) { var q = a / 6 * 6.283 + l[0], r = wide(l[0] + .04) * (a % 2 ? .78 : 1); p.push(Math.cos(q) * r, l[0], Math.sin(q) * r); t.push(0, 0); s.push(3); } p.push(0, l[1], 0); t.push(0, 0); s.push(3); for (a = 0; a < 6; a++) i.push(n + a, n + (a + 1) % 6, n + 6); n += 7; });
    return { p: new Float32Array(p), t: new Float32Array(t), s: new Float32Array(s), i: new Uint16Array(i) };
  }
  /** A fir branch, drawn once: a stem with side twigs, all set with short needles and gaps between. Left = at the trunk. Green = how light. */
  function branch() {
    var c = document.createElement("canvas"), W = c.width = 512, H = c.height = 256, g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d")), seed = 7; function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    /** @param {number} x @param {number} y @param {number} a @param {number} len @param {number} needle */
    function twig(x, y, a, len, needle) {
      for (var d = 0; d < len; d += 2.1) { var px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, end = Math.min(1, (len - d) / 14 + .45);
        [-1, 1].forEach(function (s) { var b = a + s * (.6 + rnd() * .5), l = needle * (.7 + rnd() * .5) * end, v = Math.round(40 + 130 * Math.min(1, px / W * .7 + d / len * .45) + rnd() * 70); g.strokeStyle = "rgb(" + v + "," + v + "," + v + ")"; g.lineWidth = 2.1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); g.stroke(); }); }
    }
    for (var x = 4; x < W - 40; x += 27) [-1, 1].forEach(function (s) { var room = (H / 2 - 14) * Math.min(1, .45 + x / W * 1.3) * Math.pow(1 - x / W, .55) * 1.15, a = .75 + rnd() * .3, len = Math.min(room, H / 2 - 14) / Math.sin(a); twig(x + s * 5, H / 2, s * a, len, 11); });
    twig(0, H / 2, 0, W - 14, 13); return c;
  }

  // ---- drawing
  /** @param {string} v @param {string} f */
  function program(v, f) {
    var p = gl.createProgram(), o = /** @type {{ p: any, m: any }} */ ({ p: p, m: null }); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var x = gl.createShader(s[0]); gl.shaderSource(x, s[1]); gl.compileShader(x); gl.attachShader(p, x); }); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("summit drawing: " + gl.getProgramInfoLog(p)); o.m = gl.getUniformLocation(p, "m"); return o;
  }
  /** One shape on the graphics chip. fields: [name, numbers, how many each]; many = where each copy stands.
      @param {any} prog @param {any[][]} fields @param {Uint16Array | null} index @param {Float32Array} [many] @returns {Body} */
  function body(prog, fields, index, many) {
    var o = { v: gl.createVertexArray(), n: index ? index.length : fields[0][1].length / 3, bin: /** @type {any[]} */ ([]), many: many ? many.length / 7 : 0 }; gl.bindVertexArray(o.v);
    /** @param {any} kind @param {any} data */
    function put(kind, data) { var b = gl.createBuffer(); o.bin.push(b); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); }
    fields.forEach(function (f) { var l = gl.getAttribLocation(prog.p, f[0]), byte = f[1] instanceof Uint8Array; put(gl.ARRAY_BUFFER, f[1]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, f[2], byte ? gl.UNSIGNED_BYTE : gl.FLOAT, byte, 0, 0); });
    if (many) { put(gl.ARRAY_BUFFER, many); /** @type {[string, number, number][]} */ ([["a", 4, 0], ["b", 3, 16]]).forEach(function (f) { var l = gl.getAttribLocation(prog.p, f[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, f[1], gl.FLOAT, false, 28, f[2]); gl.vertexAttribDivisor(l, 1); }); }
    if (index) put(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null); return o;
  }
  function drop() { if (scene && scene.made && gl) scene.made.concat(scene.built || []).forEach(function (b) { b.bin.forEach(function (x) { gl.deleteBuffer(x); }); gl.deleteVertexArray(b.v); }); scene = null; }
  function upload() {
    if (!ground) {
      ground = program(GV, GF); leaf = program(TV, TF); tree = [fir(26, 10, 8), fir(9, 5, 6)]; tree.push(spike()); tree.push(tree[2]); back = program(BV, BF); ring = program(GV, RF); bark = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bark); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, branch()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
    }
    var now = scene, d = now && now.data; if (!now || !d) return; var made = now.made = [body(ground, [["p", d.p, 3], ["c", d.c, 4], ["up", d.up, 3]], d.i), body(ring, [["p", d.bp, 3], ["c", d.bc, 4], ["up", d.bn, 3]], d.bi)]; d.sets.forEach(function (list, k) { var g = tree[k]; if (!list.length) return; var o = body(leaf, [["p", g.p, 3], ["t", g.t, 2], ["s", g.s, 1]], g.i, list); o.far = k > 2; made.push(o); });
    now.built = d.built ? body(back, [["p", d.built.p, 3], ["c", d.built.c, 4]], null) : null; now.data = null;
  }
  /** What stands around you is drawn over a wiped depth sheet and with a depth range of its own: the map only draws what lies past it (far() in js/map3dtop.js). @param {any} from */
  function close(from) { var m = Array.prototype.slice.call(from); m[2] = .5 * m[3]; m[6] = .5 * m[7]; m[10] = .5 * m[11]; m[14] = .5 * m[15] - .375; return m; }
  /** The trees past 75 metres, or the nearer ones. @param {any} m @param {boolean} far */
  function grove(m, far) {
    if (!on || !scene || !scene.made) return; gl.useProgram(leaf.p); gl.uniformMatrix4fv(leaf.m, false, m); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bark);
    scene.made.slice(2).forEach(function (b) { if (!!b.far !== far) return; gl.bindVertexArray(b.v); gl.drawElementsInstanced(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0, b.many); });
  }
  var layer = { id: "summit-view", type: "custom", renderingMode: "3d",
    onAdd: /** @param {any} _ @param {any} g */ function (_, g) { gl = g; ground = null; },
    render: /** @param {any} _ @param {any} args */ function (_, args) {
      if (!scene) return; if (!scene.made) upload(); var made = scene.made, m = Map3dPaint.matrix(args, scene.at), here = close(m); if (!made) return;
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
      gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(ring.p); gl.uniformMatrix4fv(ring.m, false, here); gl.bindVertexArray(made[1].v); gl.drawElements(gl.TRIANGLES, made[1].n, gl.UNSIGNED_SHORT, 0);
      grove(here, true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); 
      if (scene.built) { gl.useProgram(back.p); gl.uniformMatrix4fv(back.m, false, here); gl.bindVertexArray(scene.built.v); gl.drawArrays(gl.TRIANGLES, 0, scene.built.n); }
      grove(here, false);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(ground.p); gl.uniformMatrix4fv(ground.m, false, here); gl.bindVertexArray(made[0].v); gl.drawElements(gl.TRIANGLES, made[0].n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
    } };
  return { load: load,
    /** Puts a loaded summit on show at [longitude, latitude, height]. @param {any} m the map @param {Ground} data @param {number[]} at */
    show: function (m, data, at) { drop(); map = m; scene = { data: data, at: at, made: null, built: null }; if (!map.getLayer(layer.id)) map.addLayer(layer, "peaks"); map.triggerRepaint(); },
    clear: function () { drop(); if (map && !map.gone) map.triggerRepaint(); },
    /** @param {boolean} yes */
    trees: function (yes) { on = yes; if (map && !map.gone) map.triggerRepaint(); } };
})();
