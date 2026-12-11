// @ts-check
// START: runs the app once every file has loaded. (Kept in its own file so the page needs no inline script.)
App.start();
// A moment later, start loading Stewart's flavor pictures in the background so Scoops opens with them ready.
setTimeout(function () { if (typeof Scoops !== "undefined" && Scoops.warm) Scoops.warm(); }, 1200);
