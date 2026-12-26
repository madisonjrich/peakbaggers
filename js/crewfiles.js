// @ts-check
// CREW 3D FILES: the crew's own 3D figures and placed photos for the 3D map (owner, Dec 26 2026). PRIVATE: they show faces
// and where everyone has been, so none of it is in this repo. They sit in a folder in the owner's Drive ("Crew 3D"), come
// from the server only after sign-in (getCrew3d, apps-script/Crew3d.gs), and are then kept on the phone until sign-out.
// Not set up, signed out, or the demo: load() gives null and the 3D map simply shows without them.
// The folder: crew3d.json (the lists: CrewBook in types/model.d.ts), small.json (little pictures, base64, one a photo),
// photos-0.webp, photos-1.webp... (ten photos end to end in each), scene-<id>.webp (one 3D scene; js/map3dscenes.js reads it).
var CrewFiles = (function () {
  "use strict";
  var CACHE = "pb-3d";
  /** @type {Promise<CrewBook | null> | null} */ var book = null;
  /** @type {Promise<string[]> | null} */ var small = null;
  /** @type {Record<string, Promise<ArrayBuffer[]>>} */ var packs = {};
  /** @type {Record<string, string>} */ var urls = {}; // pictures ready to show
  var version = "";

  /** @param {string} name */
  function key(name) { return new Request(location.origin + "/__crew3d/" + version + "/" + name); }
  /** @param {string} name @returns {Promise<ArrayBuffer>} */
  function ask(name) {
    return Data.call("getCrew3d", { name: name }).then(function (r) {
      if (!r.ok) throw Object.assign(new Error(r.error || "Couldn't load that."), { code: r.code });
      var bin = atob(r.data), a = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      return a.buffer;
    });
  }
  function shelf() { return window.caches ? caches.open(CACHE).catch(function () { return null; }) : Promise.resolve(null); }
  /** The phone's copy, else the server's (and keep it). @param {string} name @returns {Promise<ArrayBuffer>} */
  function file(name) {
    var k = key(name);
    return shelf().then(function (c) {
      return (c ? c.match(k) : Promise.resolve(undefined)).then(function (hit) {
        if (hit) return hit.arrayBuffer();
        return ask(name).then(function (b) { if (c && Data.signedIn()) c.put(k, new Response(b.slice(0))).catch(function () {}); return b; });
      });
    });
  }
  /** @param {ArrayBuffer} b */
  function json(b) { return JSON.parse(new TextDecoder().decode(b)); }

  /** The lists: asked fresh each time the app starts, so new photos show up; the phone's copy when there's no signal.
      @returns {Promise<CrewBook | null>} */
  function load() {
    if (Data.demo || !Data.signedIn()) return Promise.resolve(null);
    return book = book || shelf().then(function (c) {
      version = ""; var k = key("crew3d.json");
      return ask("crew3d.json").then(function (b) { if (c) c.put(k, new Response(b.slice(0))).catch(function () {}); return b; }, function (e) {
        if (e.code) throw e; // the server said no: don't fall back
        return c ? c.match(k).then(function (hit) { if (!hit) throw e; return hit.arrayBuffer(); }) : Promise.reject(e);
      }).then(json).then(function (/** @type {CrewBook} */ d) { version = d.v; tidy(c); return d; });
    }).catch(function () { book = null; return null; });
  }
  /** Clears out files from an earlier version of the folder. @param {Cache | null} c */
  function tidy(c) {
    if (c) c.keys().then(function (all) { all.forEach(function (q) { var p = new URL(q.url).pathname; if (p.indexOf("/" + version + "/") < 0 && !/\/crew3d\.json$/.test(p)) c.delete(q); }); }).catch(function () {});
  }

  /** @param {string} id @param {BlobPart} part */
  function picture(id, part) { return urls[id] = urls[id] || URL.createObjectURL(new Blob([part], { type: "image/webp" })); }
  /** The little picture of photo n. @param {number} n @returns {Promise<string>} */
  function thumb(n) {
    small = small || file("small.json").then(json).catch(function (e) { small = null; throw e; });
    return small.then(function (d) { return urls["s" + n] || picture("s" + n, Uint8Array.from(atob(d[n]), function (c) { return c.charCodeAt(0); })); });
  }
  /** Ten photos sit end to end in one file; each says its own length in its first eight bytes. @param {ArrayBuffer} b */
  function split(b) {
    var v = new DataView(b), /** @type {ArrayBuffer[]} */ out = [];
    for (var at = 0, n = 0; at < b.byteLength; at += n) { n = v.getUint32(at + 4, true) + 8; out.push(b.slice(at, at + n)); }
    return out;
  }
  /** The big picture of photo n. @param {number} n @returns {Promise<string>} */
  function photo(n) {
    var name = "photos-" + Math.floor(n / 10) + ".webp";
    packs[name] = packs[name] || file(name).then(split).catch(function (e) { delete packs[name]; throw e; });
    return packs[name].then(function (d) { return picture("b" + n, d[n % 10]); });
  }
  /** @param {string} id */
  function scene(id) { return file("scene-" + id + ".webp"); }
  /** Signing out takes all of it off this phone. */
  function forget() {
    book = small = null; packs = {}; Object.keys(urls).forEach(function (k) { URL.revokeObjectURL(urls[k]); }); urls = {};
    if (window.caches) caches.delete(CACHE).catch(function () {});
  }
  return { load: load, thumb: thumb, photo: photo, scene: scene, forget: forget };
})();
