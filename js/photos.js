// @ts-check
// PHOTOS: a hiker's own picture of a peak (replaces the stock photo on that peak's card), their profile
// picture (peak "profile", on their Crew tile), their head cut-out (peak "head", a see-through PNG used as their
// little floating head on trips), trip photos (any number per trip, on the trip card), and bonus-list peak photos
// (any number per hiker per bonus peak, peak "b-<key>", owner Dec 15 2026).
// You can add them for yourself or for anyone you log for.
// - Before sending, the phone shrinks the photo to about 1000 px and re-saves it as a JPEG.
//   That also strips the hidden details a phone camera stores in a photo (like the GPS location).
// - The picture is kept on the server (the sheet owner's Google Drive) and, once seen, on this phone
//   in the browser's cache, so it shows with no signal afterwards.
// - In DEMO mode nothing is sent; pictures stay on this phone only.
var Photos = (function () {
  "use strict";
  var CACHE = "pb-photos", LONG_SIDE = 1000, MAX_BYTES = 420000;
  /** @type {Record<string, string>} */ var urls = {}; // file id -> picture address made on this phone (blob:...)

  /** @param {Id} personId @param {string | undefined} peakId @returns {PhotoRec | null} */
  function find(personId, peakId) {
    return (Data.state.photos || []).filter(function (x) { return x.person === personId && x.peak === peakId && x.deleted !== "Y"; })[0] || null;
  }

  // A head cut-out (peak "head", owner's choice Dec 9 2026) keeps its see-through background, so it is saved as a
  // small PNG (300 px) instead of a JPEG, and refused if it has no see-through pixels at all (not a cut-out).
  /** @param {Blob} file @returns {Promise<Blob>} */
  function shrinkHead(file) {
    return new Promise(function (ok, fail) {
      var img = new Image(), src = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(src);
        var k = Math.min(1, 300 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        var g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d")); g.drawImage(img, 0, 0, c.width, c.height);
        var px = g.getImageData(0, 0, c.width, c.height).data, clear = 0;
        for (var i = 3; i < px.length; i += 4) if (px[i] < 20) clear++;
        if (clear < px.length / 4 * 0.05) return fail(new Error("An avatar needs a see-through background. Use the iPhone cut-out (press and hold the person in Photos)."));
        c.toBlob(function (blob) {
          if (!blob) return fail(new Error("This phone couldn't read that picture."));
          if (blob.size > MAX_BYTES) return fail(new Error("That picture is too big."));
          ok(blob);
        }, "image/png");
      };
      img.onerror = function () { URL.revokeObjectURL(src); fail(new Error("This phone couldn't read that picture.")); };
      img.src = src;
    });
  }

  // Shrink to LONG_SIDE pixels on the long side and save as JPEG; lower the quality until it's small enough.
  /** @param {Blob} file @returns {Promise<Blob>} */
  function shrink(file) {
    return new Promise(function (ok, fail) {
      var img = new Image(), src = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(src);
        var side = LONG_SIDE, tries = [0.82, 0.72, 0.62, 0.55];
        /** @param {number} i */
        function attempt(i) {
          var k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement("canvas");
          c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
          /** @type {CanvasRenderingContext2D} */ (c.getContext("2d")).drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (blob) {
            if (!blob) return fail(new Error("This phone couldn't read that photo."));
            if (blob.size <= MAX_BYTES) return ok(blob);
            if (i + 1 < tries.length) return attempt(i + 1);
            if (side > 700) { side = 700; return attempt(0); }
            fail(new Error("That photo is too big, even after shrinking."));
          }, "image/jpeg", tries[i]);
        }
        attempt(0);
      };
      img.onerror = function () { URL.revokeObjectURL(src); fail(new Error("This phone couldn't read that photo.")); };
      img.src = src;
    });
  }

  /** @param {Blob} blob @returns {Promise<string>} */
  function toBase64(blob) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(",")[1]); };
      r.onerror = function () { fail(new Error("Couldn't read the photo.")); };
      r.readAsDataURL(blob);
    });
  }
  /** @param {string} b64 @param {string} [type] */
  function fromBase64(b64, type) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    // The server's type when it sent one (peak patches are WebP); else PNG files start with 89 50 4E 47
    return new Blob([bytes], { type: type || (bytes[0] === 0x89 ? "image/png" : "image/jpeg") });
  }

  // The phone's own copy of each picture (browser Cache Storage). If the browser won't allow it, skip quietly.
  /** @param {string} fileId */
  function key(fileId) { return new Request(location.origin + "/__photo/" + encodeURIComponent(fileId)); }
  /** @param {string} fileId @param {Blob} blob @returns {Promise<void>} */
  function keep(fileId, blob) {
    if (!window.caches) return Promise.resolve();
    return caches.open(CACHE).then(function (c) { return c.put(key(fileId), new Response(blob)); }).catch(function () {});
  }
  /** @param {string} fileId @returns {Promise<Blob | null>} */
  function fromPhone(fileId) {
    if (!window.caches) return Promise.resolve(null);
    return caches.open(CACHE).then(function (c) { return c.match(key(fileId)); })
      .then(function (r) { return r ? r.blob() : null; }).catch(function () { return null; });
  }

  // Address of the picture for an <img> or background, fetched from the server only if this phone doesn't have it.
  /** @param {PhotoRec} rec @returns {Promise<string>} */
  function url(rec) {
    var file = rec.file || "";
    if (urls[file]) return Promise.resolve(urls[file]);
    return fromPhone(file).then(function (blob) {
      if (blob) return blob;
      if (Data.demo) throw new Error("Photo not on this phone.");
      return Data.call("getPhoto", { file: file }).then(function (r) {
        if (!r.ok) throw new Error(r.error || "Couldn't load the photo.");
        var b = fromBase64(r.jpeg); keep(file, b); return b;
      });
    }).then(function (blob) { urls[file] = URL.createObjectURL(blob); return urls[file]; });
  }

  // The 46er patches (owner, Dec 10 2026: kept out of the public repo). Live: fetched once from the owner's Drive
  // through the server, then kept on the phone. Demo: only a copy placed in img/private/ (never committed), so the
  // public demo shows none. name: "46r" (round patch), "winter" (winter rocker) or "peak-<peak id>" (that peak's
  // own patch, owner Dec 11 2026; demo copies go in img/private/peaks/<peak id>.webp) or "scoop-<flavor id>" (the
  // see-through scoop cut from Stewart's picture, owner Dec 12 2026; demo copies in img/private/scoops/<flavor id>.webp)
  // or "bonus-<list id>" (a bonus list's patch, owner Dec 15 2026; demo copies in img/private/bonus/<list id>.webp).
  /** @type {Record<string, string>} */ var patchUrls = {};
  /** @param {string} name @returns {Promise<string>} */
  function patch(name) {
    if (patchUrls[name]) return Promise.resolve(patchUrls[name]);
    if (Data.demo) return Promise.resolve(name.indexOf("peak-") === 0 ? "img/private/peaks/" + name.slice(5) + ".webp" :
      name.indexOf("scoop-") === 0 ? "img/private/scoops/" + name.slice(6) + ".webp" :
      name.indexOf("bonus-") === 0 ? "img/private/bonus/" + name.slice(6) + ".webp" : "img/private/patch-" + name + ".png");
    var k = "patch-" + name;
    return fromPhone(k).then(function (blob) {
      if (blob) return blob;
      return Data.call("getPatch", { name: name }).then(function (r) {
        if (!r.ok) throw new Error(r.error || "No patch.");
        var b = fromBase64(r.data, r.type); keep(k, b); return b;
      });
    }).then(function (blob) { patchUrls[name] = URL.createObjectURL(blob); return patchUrls[name]; });
  }

  // Ready-made heads (owner, Dec 11 2026): head cut-outs made from the crew's photos, kept in the owner's Drive (never
  // in the public repo). heads() lists the ones named for this hiker; headUrl() shows one; pickHead() makes it theirs.
  // None in DEMO mode.
  /** @param {Id} personId @returns {Promise<string[]>} */
  function heads(personId) {
    if (Data.demo) return Promise.resolve([]);
    return Data.call("listHeads", { person: personId }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "Couldn't load the avatars.");
      return /** @type {string[]} */ (r.heads || []);
    });
  }
  /** @param {Id} personId @param {string} fileId @returns {Promise<string>} */
  function headUrl(personId, fileId) {
    var k = "head-" + fileId;
    if (urls[k]) return Promise.resolve(urls[k]);
    return fromPhone(k).then(function (blob) {
      if (blob) return blob;
      return Data.call("getHead", { person: personId, file: fileId }).then(function (r) {
        if (!r.ok) throw new Error(r.error || "Couldn't load that avatar.");
        var b = fromBase64(r.data); keep(k, b); return b;
      });
    }).then(function (blob) { urls[k] = URL.createObjectURL(blob); return urls[k]; });
  }
  /** @param {Id} personId @param {string} fileId @returns {Promise<PhotoRec>} */
  function pickHead(personId, fileId) {
    return Data.call("pickHead", { person: personId, file: fileId }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "Couldn't use that avatar.");
      /** @type {PhotoRec} */ var rec = r.photo;
      // The phone already has the picture: keep it under the new file id too, so it shows at once with no signal.
      return headUrl(personId, fileId).then(function (u) { urls[rec.file || ""] = u; return fetch(u); })
        .then(function (res) { return res.blob(); }).then(function (b) { return keep(rec.file || "", b); })
        .catch(function () {}).then(function () { Data.setPhoto(rec); return rec; });
    });
  }

  // A trip's photos, oldest first.
  /** @param {Id} tripId @returns {PhotoRec[]} */
  function ofTrip(tripId) {
    return (Data.state.photos || []).filter(function (x) { return x.trip === tripId && x.deleted !== "Y"; });
  }

  // A hiker's photos of one bonus-list peak (key from BonusRules.itemKey), oldest first.
  /** @param {Id} personId @param {string} key @returns {PhotoRec[]} */
  function ofBonus(personId, key) {
    return (Data.state.photos || []).filter(function (x) { return x.person === personId && x.peak === "b-" + key && x.deleted !== "Y"; });
  }
  /** A bonus-peak photo (many per peak, removed by its id like a trip photo). @param {PhotoRec} rec */
  function isMany(rec) { return !!rec.trip || String(rec.peak || "").indexOf("b-") === 0; }

  // Shrink, send, and remember. Resolves with the new photo record. tripId: a trip photo (peakId is ignored).
  // bonusKey: a bonus-list peak photo (peakId and tripId are ignored).
  /** @param {Id} personId @param {string} peakId @param {Blob} file @param {Id} [tripId] @param {string} [bonusKey] @returns {Promise<PhotoRec>} */
  function save(personId, peakId, file, tripId, bonusKey) {
    return Busy.wrap(saveNow(personId, peakId, file, tripId, bonusKey)); // the busy bar covers shrinking too
  }
  /** @param {Id} personId @param {string} peakId @param {Blob} file @param {Id} [tripId] @param {string} [bonusKey] @returns {Promise<PhotoRec>} */
  function saveNow(personId, peakId, file, tripId, bonusKey) {
    return (peakId === "head" && !tripId && !bonusKey ? shrinkHead(file) : shrink(file)).then(function (blob) {
      if (Data.demo) {
        var stamp = Date.now() + "-" + Math.random().toString(36).slice(2, 7);
        var file = "demo-" + stamp, at = new Date().toISOString();
        /** @type {PhotoRec} */
        var rec = bonusKey ? { id: "bonus--" + personId + "--" + stamp, person: personId, peak: "b-" + bonusKey, trip: "", file: file, updated_at: at, by: Data.state.me }
          : tripId ? { id: "trip--" + tripId + "--" + stamp, person: personId, peak: "", trip: tripId, file: file, updated_at: at, by: Data.state.me }
          : { id: personId + "--" + peakId, person: personId, peak: peakId, file: file, updated_at: at, by: Data.state.me };
        return keep(file, blob).then(function () { urls[file] = URL.createObjectURL(blob); Data.setPhoto(rec); return rec; });
      }
      return toBase64(blob).then(function (b64) {
        return Data.call("savePhoto", bonusKey ? { person: personId, bonus: bonusKey, jpeg: b64 }
          : tripId ? { person: personId, trip: tripId, jpeg: b64 } : { person: personId, peak: peakId, jpeg: b64 });
      }).then(function (r) {
        if (!r.ok) throw new Error(r.error || "Couldn't save the photo.");
        return keep(r.photo.file, blob).then(function () { urls[r.photo.file] = URL.createObjectURL(blob); Data.setPhoto(r.photo); return r.photo; });
      });
    });
  }

  // Several photos (the phone's picker allows choosing many), sent 3 at a time to save waiting (owner, Dec 17 2026:
  // "make it faster"). Because they overlap, they can land on the sheet in a slightly different order than picked.
  // onStep(done, total) is called after each one. Resolves when all are done; rejects with the first problem
  // (photos already sent stay sent).
  /** @param {Blob[]} list @param {(f: Blob) => Promise<unknown>} one @param {(done: number, total: number) => void} [onStep] @returns {Promise<unknown>} */
  function several(list, one, onStep) {
    var next = 0, done = 0, total = list.length;
    /** @returns {Promise<unknown>} */
    function lane() {
      if (next >= total) return Promise.resolve();
      var f = list[next++];
      return one(f).then(function () { done++; if (onStep) onStep(done, total); return lane(); });
    }
    var lanes = [];
    for (var i = 0; i < Math.min(3, total); i++) lanes.push(lane());
    return Promise.all(lanes);
  }

  // Trip photos.
  /** @param {Id} personId @param {Id} tripId @param {FileList | Blob[]} files @param {(done: number, total: number) => void} [onStep] @returns {Promise<unknown>} */
  function saveTrip(personId, tripId, files, onStep) {
    return several(Array.prototype.slice.call(files), function (f) { return save(personId, "", f, tripId); }, onStep);
  }

  // Bonus-peak photos.
  /** @param {Id} personId @param {string} key @param {FileList | Blob[]} files @param {(done: number, total: number) => void} [onStep] @returns {Promise<unknown>} */
  function saveBonus(personId, key, files, onStep) {
    return several(Array.prototype.slice.call(files), function (f) { return save(personId, "", f, undefined, key); }, onStep);
  }

  // remove(personId, peakId), or remove(record) for a trip or bonus-peak photo.
  /** @param {Id | PhotoRec} personId @param {string} [peakId] @returns {Promise<void>} */
  function remove(personId, peakId) {
    var rec = typeof personId === "object" ? personId : find(personId, peakId);
    if (!rec) return Promise.resolve();
    var r0 = rec, done = function () { Data.setPhoto(r0, true); };
    if (Data.demo) { done(); return Promise.resolve(); }
    return Data.call("deletePhoto", isMany(rec) ? { id: rec.id } : { person: rec.person, peak: rec.peak }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "Couldn't remove the photo."); done();
    });
  }

  return { shrink: shrink, toBase64: toBase64, find: find, ofTrip: ofTrip, url: url, patch: patch, save: save, saveTrip: saveTrip, ofBonus: ofBonus, saveBonus: saveBonus, remove: remove, heads: heads, headUrl: headUrl, pickHead: pickHead };
})();
