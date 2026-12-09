// PHOTOS: a hiker's own picture of a peak (replaces the stock photo on that peak's card), their profile
// picture (peak "profile", on their Crew tile), and trip photos (any number per trip, on the trip card).
// You can add them for yourself or for anyone you log for.
// - Before sending, the phone shrinks the photo to about 1000 px and re-saves it as a JPEG.
//   That also strips the hidden details a phone camera stores in a photo (like the GPS location).
// - The picture is kept on the server (the sheet owner's Google Drive) and, once seen, on this phone
//   in the browser's cache, so it shows with no signal afterwards.
// - In DEMO mode nothing is sent; pictures stay on this phone only.
var Photos = (function () {
  "use strict";
  var CACHE = "pb-photos", LONG_SIDE = 1000, MAX_BYTES = 420000;
  var urls = {}; // file id -> picture address made on this phone (blob:...)

  function find(personId, peakId) {
    return (Data.state.photos || []).filter(function (x) { return x.person === personId && x.peak === peakId && x.deleted !== "Y"; })[0] || null;
  }

  // Shrink to LONG_SIDE pixels on the long side and save as JPEG; lower the quality until it's small enough.
  function shrink(file) {
    return new Promise(function (ok, fail) {
      var img = new Image(), src = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(src);
        var side = LONG_SIDE, tries = [0.82, 0.72, 0.62, 0.55];
        function attempt(i) {
          var k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement("canvas");
          c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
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

  function toBase64(blob) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(",")[1]); };
      r.onerror = function () { fail(new Error("Couldn't read the photo.")); };
      r.readAsDataURL(blob);
    });
  }
  function fromBase64(b64) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: "image/jpeg" });
  }

  // The phone's own copy of each picture (browser Cache Storage). If the browser won't allow it, skip quietly.
  function key(fileId) { return new Request(location.origin + "/__photo/" + encodeURIComponent(fileId)); }
  function keep(fileId, blob) {
    if (!window.caches) return Promise.resolve();
    return caches.open(CACHE).then(function (c) { return c.put(key(fileId), new Response(blob)); }).catch(function () {});
  }
  function fromPhone(fileId) {
    if (!window.caches) return Promise.resolve(null);
    return caches.open(CACHE).then(function (c) { return c.match(key(fileId)); })
      .then(function (r) { return r ? r.blob() : null; }).catch(function () { return null; });
  }

  // Address of the picture for an <img> or background, fetched from the server only if this phone doesn't have it.
  function url(rec) {
    if (urls[rec.file]) return Promise.resolve(urls[rec.file]);
    return fromPhone(rec.file).then(function (blob) {
      if (blob) return blob;
      if (Data.demo) throw new Error("Photo not on this phone.");
      return Data.call("getPhoto", { file: rec.file }).then(function (r) {
        if (!r.ok) throw new Error(r.error || "Couldn't load the photo.");
        var b = fromBase64(r.jpeg); keep(rec.file, b); return b;
      });
    }).then(function (blob) { urls[rec.file] = URL.createObjectURL(blob); return urls[rec.file]; });
  }

  // A trip's photos, oldest first.
  function ofTrip(tripId) {
    return (Data.state.photos || []).filter(function (x) { return x.trip === tripId && x.deleted !== "Y"; });
  }

  // Shrink, send, and remember. Resolves with the new photo record. tripId: a trip photo (peakId is ignored).
  function save(personId, peakId, file, tripId) {
    return shrink(file).then(function (blob) {
      if (Data.demo) {
        var stamp = Date.now() + "-" + Math.random().toString(36).slice(2, 7);
        var rec = tripId ? { id: "trip--" + tripId + "--" + stamp, person: personId, peak: "", trip: tripId }
          : { id: personId + "--" + peakId, person: personId, peak: peakId };
        rec.file = "demo-" + stamp; rec.updated_at = new Date().toISOString(); rec.by = Data.state.me;
        return keep(rec.file, blob).then(function () { urls[rec.file] = URL.createObjectURL(blob); Data.setPhoto(rec); return rec; });
      }
      return toBase64(blob).then(function (b64) {
        return Data.call("savePhoto", tripId ? { person: personId, trip: tripId, jpeg: b64 } : { person: personId, peak: peakId, jpeg: b64 });
      }).then(function (r) {
        if (!r.ok) throw new Error(r.error || "Couldn't save the photo.");
        return keep(r.photo.file, blob).then(function () { urls[r.photo.file] = URL.createObjectURL(blob); Data.setPhoto(r.photo); return r.photo; });
      });
    });
  }

  // Several trip photos at once (the phone's picker allows choosing many). Resolves when all are done.
  function saveTrip(personId, tripId, files) {
    return Array.prototype.reduce.call(files, function (p, f) { return p.then(function () { return save(personId, "", f, tripId); }); }, Promise.resolve());
  }

  // remove(personId, peakId), or remove(record) for a trip photo.
  function remove(personId, peakId) {
    var rec = typeof personId === "object" ? personId : find(personId, peakId);
    if (!rec) return Promise.resolve();
    var done = function () { Data.setPhoto(rec, true); };
    if (Data.demo) { done(); return Promise.resolve(); }
    return Data.call("deletePhoto", rec.trip ? { id: rec.id } : { person: rec.person, peak: rec.peak }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "Couldn't remove the photo."); done();
    });
  }

  return { find: find, ofTrip: ofTrip, url: url, save: save, saveTrip: saveTrip, remove: remove };
})();
