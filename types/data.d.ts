// Globals whose type can't be written next to them: the config (js/config.js) and Rules (also a Node module for tests).
// The data files (data/*.js) carry their own types in JSDoc comments.
declare var PB_CONFIG: { API_URL: string };
declare var Rules: typeof import("../js/rules.js");
declare var BonusRules: typeof import("../js/bonusrules.js");
declare var TrackMath: typeof import("../js/trackmath.js");
