// @ts-check
// PAINTING THE CREW SCENES: the small programs (written in GLSL) that the phone's graphics chip runs for js/map3dscenes.js.
var Map3dPaint = (function () {
  "use strict";
  /** @type {any} */ var solid = null;
  /** @type {any} */ var rock = null;
  /** @type {any} */ var leaf = null;
  var NOISE = "float h(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\n" +
    "float n(vec3 p){ vec3 a = floor(p), b = fract(p); b = b * b * (3.0 - 2.0 * b); return mix(mix(mix(h(a), h(a + vec3(1, 0, 0)), b.x), mix(h(a + vec3(0, 1, 0)), h(a + vec3(1, 1, 0)), b.x), b.y), mix(mix(h(a + vec3(0, 0, 1)), h(a + vec3(1, 0, 1)), b.x), mix(h(a + vec3(0, 1, 1)), h(a + vec3(1, 1, 1)), b.x), b.y), b.z); }\n";
  // The map's own ground is coarser and pokes through in places, so a scene is sorted against it as if it stood up to 5 metres
  // nearer the eye. What's in the scene keeps its order.
  var OVER = "vec4 over(vec4 v){ if (v.w > 0.0) v.z = v.w * (lift.x + lift.y / (v.w - min(lift.z, max(0.0, v.w + lift.y / (1.0 + lift.x)) * .5))); return v; } ";
  // The colour's fourth value is how grainy the surface is: rock and bark get a speckle finer than the shapes can hold, skin and cloth none.
  var VERT = "#version 300 es\nin vec3 p; in vec4 c; uniform mat4 m; uniform float s; uniform vec3 lift; out vec4 k; out highp vec3 q; " + OVER +
    "void main(){ k = c; q = p * s + 40.0; gl_Position = over(m * vec4(p * s, 1.0)); }";
  var FRAG = "#version 300 es\nprecision highp float; in vec4 k; in vec3 q; out vec4 f;\n" + NOISE +
    "void main(){ vec3 c = k.rgb; if (k.a > .02) { float w = length(fwidth(q)); float g = (n(q * 90.0) - .5) * clamp(1.0 - w * 60.0, 0.0, 1.0) * .42 + (n(q * 27.0 + 7.0) - .5) * clamp(1.0 - w * 18.0, 0.0, 1.0) * .40 + (n(q * 8.0 + 3.0) - .5) * .22; c *= 1.0 + g * k.a; } f = vec4(clamp(c, 0.0, 1.0), 1.0); }";
  var GVERT = "#version 300 es\nin vec3 p; in vec2 t; uniform mat4 m; uniform float s; uniform vec3 lift; out vec2 u; " + OVER +
    "void main(){ u = t; gl_Position = over(m * vec4(p * s, 1.0)); }";
  // Close up, the ground gets a finer grain than the picture holds.
  var GFRAG = "#version 300 es\nprecision highp float; in vec2 u; uniform sampler2D i; uniform float size, grain; out vec4 f;\n" + NOISE +
    "void main(){ vec4 c = texture(i, u); vec3 q = vec3(u * size, 1.0); float w = length(fwidth(q)); float g = ((n(q * 95.0) - .5) * clamp(1.0 - w * 60.0, 0.0, 1.0) * .30 + (n(q * 31.0 + 7.0) - .5) * clamp(1.0 - w * 20.0, 0.0, 1.0) * .22) * grain; f = vec4(clamp(c.rgb * (1.0 + g), 0.0, 1.0) * c.a, c.a); }";
  // Trees: one shape stood in many places. Those between the eye and the person being looked at step aside.
  var TVERT = "#version 300 es\nin vec3 p; in vec4 c; in vec4 a; in vec2 r; uniform mat4 m; uniform float s, wide; uniform vec3 lift; uniform vec3 eye, to; out vec4 k; " + OVER +
    "void main(){ k = vec4(c.rgb * r.y, 0.0); vec2 e = eye.xz, d = to.xz - e; float t = clamp(dot(a.xz - e, d) / max(dot(d, d), .001), 0.0, .93); float gap = length(a.xz - e - d * t); " +
    "if (eye.y < 900.0 && (gap < wide * a.w * .8 + .45 || length(a.xz - e) < wide * a.w + .7)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } " +
    "vec3 q = p * s * a.w; float x = cos(r.x), y = sin(r.x); gl_Position = over(m * vec4(a.xyz + vec3(q.x * x - q.z * y, q.y, q.x * y + q.z * x), 1.0)); }";
  var TFRAG = "#version 300 es\nprecision mediump float; in vec4 k; out vec4 f; void main(){ f = vec4(min(k.rgb, 1.0), 1.0); }";

  /** @param {any} gl @param {string} v @param {string} f */
  function program(gl, v, f) {
    /** @type {any} */ var o = { p: gl.createProgram() };
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var x = gl.createShader(s[0]); gl.shaderSource(x, s[1]); gl.compileShader(x); gl.attachShader(o.p, x); });
    gl.linkProgram(o.p); if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error("crew drawing: " + gl.getProgramInfoLog(o.p));
    ["m", "s", "size", "grain", "wide", "eye", "to", "lift"].forEach(function (k) { o[k] = gl.getUniformLocation(o.p, k); });
    return o;
  }
  /** One shape on the graphics chip. fields: [name, numbers, how many each, type, scaled to 0..1, bytes apart, bytes in, once per tree]
      @param {any} gl @param {any} prog @param {any} g @param {any[][]} fields @param {any[]} bin */
  function shape(gl, prog, g, fields, bin) {
    var v = gl.createVertexArray(), last = /** @type {any} */ (null); gl.bindVertexArray(v);
    fields.forEach(function (a) {
      var l = gl.getAttribLocation(prog.p, a[0]);
      if (a[1] !== last) { var b = gl.createBuffer(); bin.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a[1], gl.STATIC_DRAW); last = a[1]; }
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[2], a[3], a[4], a[5], a[6]); if (a[7]) gl.vertexAttribDivisor(l, 1);
    });
    var e = gl.createBuffer(); bin.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
    return { v: v, n: g.k };
  }
  /** Hands a scene to the graphics chip and lets go of the phone's own copy. @param {any} gl @param {any} d */
  function upload(gl, d) {
    if (!solid) { solid = program(gl, VERT, FRAG); rock = program(gl, GVERT, GFRAG); leaf = program(gl, TVERT, TFRAG); }
    /** @type {any[]} */ var bin = [];
    /** @param {any} g */
    function body(g) { return [["p", g.p, 3, gl.SHORT, false, 8, 0], ["c", g.c, 4, gl.UNSIGNED_BYTE, true, 4, 0]]; }
    var groups = d.groups.map(/** @param {any} g */ function (g) { return shape(gl, solid, g, body(g), bin); });
    var trees = (d.trees || []).map(/** @param {any} g */ function (g) {
      var a = new Float32Array(g.at), t = shape(gl, leaf, g, body(g).concat([["a", a, 4, gl.FLOAT, false, 24, 0, true], ["r", a, 2, gl.FLOAT, false, 24, 16, true]]), bin);
      return Object.assign(t, { many: a.length / 6, z: g.z, wide: g.wide });
    });
    var ground = shape(gl, rock, d.ground, [["p", d.ground.p, 3, gl.SHORT, false, 8, 0], ["t", d.ground.t, 2, gl.UNSIGNED_SHORT, true, 4, 0]], bin); gl.bindVertexArray(null);
    var tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d.image); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
    var x = gl.getExtension("EXT_texture_filter_anisotropic"); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    d.image.close(); d.groups = d.ground = d.trees = d.image = null;
    return { groups: groups, trees: trees, ground: ground, tex: tex, bin: bin };
  }
  /** @param {any} gl @param {any} made */
  function free(gl, made) {
    made.bin.forEach(/** @param {any} b */ function (b) { gl.deleteBuffer(b); });
    made.groups.concat(made.trees, made.ground).forEach(/** @param {any} g */ function (g) { gl.deleteVertexArray(g.v); }); gl.deleteTexture(made.tex);
  }
  /** From a scene's metres (east, up, south of the phone) to the screen. @param {any} args @param {number[]} o */
  function matrix(args, o) {
    var p = maplibregl.MercatorCoordinate.fromLngLat([o[0], o[1]], o[2]), k = p.meterInMercatorCoordinateUnits(), a = args.defaultProjectionData.mainMatrix, r = [];
    for (var i = 0; i < 4; i++) r.push(a[i] * k);
    for (i = 0; i < 4; i++) r.push(a[8 + i] * k);
    for (i = 0; i < 4; i++) r.push(a[4 + i] * k);
    for (i = 0; i < 4; i++) r.push(a[i] * p.x + a[4 + i] * p.y + a[8 + i] * p.z + a[12 + i]);
    return r;
  }
  /** What the OVER sum needs: how the map turns distance into depth, and 5 metres in its units. @param {number[]} m */
  function sorted(m) { var ww = m[3] * m[3] + m[7] * m[7] + m[11] * m[11], a = (m[2] * m[3] + m[6] * m[7] + m[10] * m[11]) / ww; return [a, m[14] - a * m[15], 5 * Math.sqrt(ww)]; }
  /** @param {any} gl @param {any} made @param {number[]} m @param {{ eye: number[], to: number[], s: number, size: number, winter: boolean }} o */
  function draw(gl, made, m, o) {
    var lift = sorted(m);
    /** @param {any} p */
    function use(p) { gl.useProgram(p.p); gl.uniformMatrix4fv(p.m, false, m); gl.uniform3fv(p.lift, lift); gl.uniform1f(p.s, o.s); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
    use(solid); made.groups.forEach(/** @param {any} q */ function (q) { gl.bindVertexArray(q.v); gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0); });
    if (made.trees.length) {
      use(leaf); gl.uniform3fv(leaf.eye, o.eye); gl.uniform3fv(leaf.to, o.to);
      made.trees.forEach(/** @param {any} q */ function (q) { gl.uniform1f(leaf.s, o.s * q.z); gl.uniform1f(leaf.wide, q.wide); gl.bindVertexArray(q.v); gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0, q.many); });
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    use(rock); gl.uniform1f(rock.size, o.size); gl.uniform1f(rock.grain, o.winter ? .3 : 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, made.tex);
    gl.bindVertexArray(made.ground.v); gl.drawElements(gl.TRIANGLES, made.ground.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
  }
  /** A new map: its graphics memory is empty. */
  function start() { solid = rock = leaf = null; }
  return { start: start, upload: upload, free: free, matrix: matrix, draw: draw };
})();
