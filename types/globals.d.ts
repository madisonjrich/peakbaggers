// Things the type checker can't see from our own files: the Leaflet map library (loaded from vendor/) and Node's
// `module` (rules.js also runs in the tests).
declare const L: any;
/** The 3D map library (vendor/maplibre, loaded when 3D is first opened; js/map3d.js). */
declare const maplibregl: any;
declare var module: { exports: unknown } | undefined;
