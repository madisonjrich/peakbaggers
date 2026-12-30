// THE DATA MODEL, as types the checker (npx tsc) enforces in every file that starts with // @ts-check.
// Each sheet tab is one type. Where a record can be one of several KINDS, the kind is a field with fixed values
// (a "discriminated union"), so code that reads `trip.status === "plan"` is then only allowed to use plan fields.

/** Dates are text: "2026-09-12" (day), "2026-09" (month), "2026" (year) or "" (unknown). Never Date objects. */
type DateText = string;
type Id = string;
/** "Y" = yes (the sheet's convention), "" = no. */
type YesBlank = "Y" | "";

interface Person {
  id: Id; name: string; trail?: string; color?: string; team?: string; hiker?: string; managed_by?: Id;
  finish?: string; club_number?: string; tips?: string; pic?: string;
}

/** Shared by every kind of trip. Every Trips row has every column, so a plan's log columns are just empty. */
interface TripBase {
  id: Id; start: DateText; end?: DateText; title?: string; deleted?: YesBlank | string;
  created_by?: Id; updated_by?: Id; updated_at?: string;
  stayed?: string; others?: string; trails?: string;
  key?: YesBlank | string; keyLabel?: string; keyFor?: string;
  /** Hiking order (owner, Dec 14 2026): peak ids, comma separated. Missing peaks go after, in climbing-guide order. */ order?: string;
  /** The trip card's photo: a Photos id (owner, Dec 14 2026). "" = the first trip photo. */ cover?: string;
  /** bonus-list stops done on it (other trips Dec 15, any trip Dec 17 2026): BonusRules.itemKey keys, comma separated. They tick for everyone who went. */ bonus?: string;
  /** trips linked to this one, the same outing (owner, Dec 17 2026): trip ids, comma separated, written on both rows. */ links?: string;
}
/** A hike that happened: its peaks are its climbs. */
interface LoggedTrip extends TripBase {
  status?: "" | undefined;
  /** Kept from the plan it started as (every Trips row has every column). */ plan?: string; going?: string; doc?: string;
}
/** A planned trip (owner, Dec 9 2026): no climbs yet, just the plan's peaks and who's going. */
interface PlannedTrip extends TripBase {
  status: "plan";
  /** peak ids, comma separated */ plan: string;
  /** person ids, comma separated */ going: string;
  doc?: string;
}
/** A trip that isn't a 46 hike (owner, Dec 15 2026): a canoe, kayak, camping or backpacking trip. No climbs; who went is
 * in `going`, what kind of trip in `kind` (OTHER_KINDS keys, comma separated), where in `place`. Shown under "Other trips". */
interface OtherTrip extends TripBase {
  status: "other";
  /** OTHER_KINDS keys, comma separated, e.g. "canoe,camp" */ kind?: string;
  /** where: a lake, a trail, a campground */ place?: string;
  /** person ids, comma separated */ going?: string;
  plan?: string; doc?: string;
}
type Trip = LoggedTrip | PlannedTrip | OtherTrip;

interface Climb { id: Id; trip: Id; person: Id; peak: string; date: DateText; deleted?: YesBlank | string; }
interface Note { id: Id; trip: Id; person: Id; text?: string; snack?: string; gear?: string; lessons?: string; leave?: string; updated_at?: string; deleted?: YesBlank | string; }
interface Rating { id: Id; flavor: string; person: Id; score: string | number; trip?: Id; date?: DateText; note?: string; updated_at?: string; deleted?: YesBlank | string; }
interface CrewFlavor { id: string; name: string; added_by?: Id; added_at?: string; }
/** A finished Hiking Simulator hike (SimHikes tab). Anyone with one has the "Sore Thumbs" badge. */
interface SimHike { id: Id; person: Id; route: string; steps: number | string; date: DateText; updated_at?: string; }
/** A hiker's simulator hike in progress (SimLive tab, Dec 18 2026): steps so far, 0 when no hike is going. */
interface SimLive { person: Id; route: string; steps: number | string; updated_at?: string; }
/** A bonus-list peak ticked by hand (Bonus tab, owner Dec 11 2026). One row per person + peak; on "" = unticked again.
 * peak = BonusRules.key (Peakbagger name + rounded elevation). */
interface BonusTick { id: Id; person: Id; peak: string; on: YesBlank | string; date?: DateText; /** the hiker's own words about that peak (owner, Dec 15 2026) */ note?: string; updated_at?: string; }
interface PhotoRec { id: Id; person: Id; peak: string; file?: string; trip?: Id; by?: Id; updated_at?: string; deleted?: YesBlank | string; /** a trip photo's note (owner, Dec 14 2026) */ caption?: string; }

/** Hiking Simulator settings from developer mode (SimConfig tab, owner only; owner Dec 12 2026): the order of the
 * accessories and cheat codes, what unlocks each, who signs the million dollar check, whose bike is broken. */
interface SimConfig { order?: { gear?: string[]; codes?: string[] }; rules?: Record<string, { by: string; need: number }>; checkFrom?: Id; bikeBroken?: Id[];
  /** new ideas (drafts) the owner has put in the game (Dec 16 2026) */ live?: string[];
  /** taglines the owner rewrote, by item id */ tags?: Record<string, string>;
  /** the crew's bird experts and rock experts, and who can't use sunglasses (people: private sheet only) */ birds?: Id[]; rocks?: Id[]; noShades?: Id[]; }

/** Everything the phone knows: the sheet's tabs plus who's signed in. */
interface AppState {
  me: Id; people: Person[]; trips: Trip[]; climbs: Climb[]; notes: Note[]; ratings: Rating[];
  flavors: CrewFlavor[]; photos: PhotoRec[]; simhikes: SimHike[]; simlive?: SimLive[]; bonus?: BonusTick[]; simconfig?: SimConfig | null; simlines?: { kind: string; text: string }[]; canDev?: boolean; asOf: string;
}

// ---- Changes the phone sends (the outbox). `action` says which kind, and fixes the payload's shape. ----
/** A small change made on the trip card (owner, Dec 14 2026): only the fields sent change. stayed: one line per night. */
interface TripEdit { id: Id; title?: string; stayed?: string; others?: string; order?: string; cover?: string; bonus?: string; links?: string; }
interface ClimbIn { id: Id; person: Id; peak: string; date?: DateText; }
interface NoteIn { id: Id; person: Id; text?: string; snack?: string; gear?: string; lessons?: string; leave?: string; }
type Change =
  | { action: "saveTrip"; payload: { trip: Omit<LoggedTrip, "deleted">; climbs: ClimbIn[]; known?: Id[]; note?: NoteIn; force?: boolean } }
  | { action: "savePlan"; payload: { trip: Omit<PlannedTrip, "status" | "deleted"> } }
  | { action: "saveOther"; payload: { trip: Omit<OtherTrip, "status" | "deleted" | "key" | "keyLabel" | "keyFor" | "trails" | "order" | "cover" | "plan" | "doc">; note?: NoteIn } }
  | { action: "joinTrip"; payload: { trip: Id; climbs: ClimbIn[]; note?: NoteIn } }
  | { action: "deleteTrip"; payload: { id: Id } }
  | { action: "editTrip"; payload: TripEdit }
  | { action: "savePhotoCaption"; payload: { id: Id; caption: string } }
  | { action: "saveNote"; payload: { note: Note } }
  | { action: "saveRating"; payload: { rating: Rating } }
  | { action: "saveFlavor"; payload: { flavor: CrewFlavor } }
  | { action: "saveSimHike"; payload: { hike: Omit<SimHike, "person" | "updated_at"> } }
  | { action: "saveBonus"; payload: { tick: Omit<BonusTick, "updated_at"> } }
  | { action: "saveSimConfig"; payload: { config: SimConfig } }
  | { action: "saveSuggestion"; payload: { suggestion: { id: Id; kind: "accessory" | "cheat"; text: string } } }
  | { action: "saveProfile"; payload: { person: Id; trail?: string; color?: string; finish?: string } };
type Action = Change["action"];
type PayloadOf<A extends Action> = Extract<Change, { action: A }>["payload"];
/** A change waiting in the outbox. held = the server asked a question (join that trip?) that isn't answered yet. */
type OutboxItem = Change & { id: Id; me: Id; at: number; held?: ServerResult };

/** What the server answers. ok: false always comes with a code saying what kind of "no" it is. */
type ServerResult =
  | { ok: true; queued?: boolean; updated_at?: string; added?: number; doc?: string; [k: string]: unknown }
  | { ok: false; code: "duplicate"; trip: Id; by?: Id; error?: string }
  | { ok: false; code: "forbidden" | "bad" | "error" | "signin" | undefined; error?: string };

// ---- Reference data (data/*.js) ----
/** One stop on a bonus list: name, elevation (ft; 0 = not a summit, none shown), a tag ("alt" = 29er alternate,
 * "C" = Catskill tower, "bonus" = optional extra, "1".."4" = waterfall points, or a county), and a small line under the name. */
type BonusPeak = [string, number] | [string, number, string] | [string, number, string, string];
/** A bonus list (data/bonuslists.js, data/challenges.js). count: how the list is finished (js/bonusrules.js progress);
 * need: how many ("some") or how many points ("points"). lid: Peakbagger list; src/srcName: any other source. */
interface BonusList {
  id: string; name: string; lid?: number; src?: string; srcName?: string; set?: string; rule?: string; own?: boolean;
  count: "all" | "29er" | "tower" | "some" | "points" | "tiers"; need?: number; peaks: BonusPeak[];
}
interface Peak { id: string; name: string; short: string; elev: number; lat: number; lon: number; diff?: number; ascent?: number; miles?: number; hours?: number; }
interface Group { id: string; name: string; peaks: string[]; miles?: number; gain?: number; src?: string; trailhead?: string; }
interface Flavor { id: string; name: string; onSite?: boolean; }

// ---- What the counting rules (js/rules.js) give back ----
type DatePrecision = "day" | "month" | "year" | "unknown";
interface PersonStats {
  id: Id; climbs: number; done: Record<string, boolean>; winter: Record<string, Climb>; first: Record<string, Climb>;
  order: Climb[]; tally: Record<string, number>; winterTally: Record<string, number>; count: number; winterCount: number;
}
/** One Grid square: how many climbs of a peak fell in a month, and whether one was a winter climb. */
interface GridCell { n: number; winter: boolean; }
/** cells[peakId][month 0-11]; missing = not climbed that month. */
interface GridStats { cells: Record<string, (GridCell | undefined)[]>; filled: number; unplaced: number; }
interface TeamPeak { date: DateText; people: Record<Id, boolean>; allWinter: boolean; }
interface TeamStats { done: Record<string, TeamPeak>; winter: Record<string, TeamPeak>; order: { peak: string; date: DateText }[]; count: number; winterCount: number; }
interface Badge { id: string; name: string; got: boolean; have: number; need: number; hint: string; }
type MilestoneKind = "first" | "finish" | "winter" | "winter46";
type KeyEvent =
  | { kind: MilestoneKind; person: Id; peak: string; trip: Id; date: DateText; label: string }
  | { kind: "star"; trip: Id; date: DateText; keyFor: Id[]; label: string };
interface PersonKeyEvent { kind: MilestoneKind | "star"; trip: Id; date: DateText; peak: string; what: string; }
interface PlanPick { group: Group; newFor: { id: Id; n: number }[]; firstPeople: number; firstPeaks: number; extra: number; blocked: string | null; }
interface FlavorScore { latest: Record<Id, Rating>; avg: number | null; n: number; tried: boolean; }

// Screen building (js/util.js h()): a child is text, an element, nothing, or a list of those.
type Child = string | number | Node | null | undefined | false | any[];
// Attributes for h(): on* = event handler; style = inline style text; true = present with no value.
type Attrs = Record<string, any>;

// Map data (data/trails.js, made by tools/build-trails.py): a trail is [name, [lat, lon, lat, lon, ...]].
type TrailLine = [name: string, coords: number[]];
// A map point (trailhead parking, lean-to, campsite): [name, lat, lon].
type MapPoint = [name: string, lat: number, lon: number];
// The numbers PeakArt draws a peak tile or patch with.
interface ArtInfo { bagged?: boolean; winter?: boolean; times?: number; winterTimes?: number; }

// Weather (js/weather.js, Open-Meteo): one day at one spot (°F, inches, mph), and a trip's answer.
interface WxDay { date: DateText; code: number; what: string; hi: number; lo: number; rain: number; snow: number; wind: number; gust: number;
  feelsHi?: number; feelsLo?: number; wetHours?: number; windFrom?: number; sunrise?: string; sunset?: string; daylight?: number; }
interface WxResult { peak: string; days: WxDay[]; base: { name: string; days: WxDay[] } | null; }
// Which summit and days to ask about; a forecast asked too early says when it opens instead.
interface WxQuestion { peak: Peak; start: DateText; end: DateText; }
type WxForecastQuestion = (WxQuestion & { tooFar?: undefined }) | { tooFar: true; opens: DateText };

// A screen (js/screens/*.js view(args)): its header, its page, buttons frozen above the menu, and work to do once shown.
interface View { top: HTMLElement; body: HTMLElement; dock?: Child; after?: () => void; }
type ScreenFn = (args: string[]) => View;
// The crew's own map routes (js/routes.js, private): lines are [lat, lon, lat, lon, ...] lists.
interface Route { group: string; name: string; route?: string; lines: number[][]; }
// A planner trailhead (data/plangroups.js): its name in the guides, the matching DEC lot, and where it is.
interface TrailheadPoint { name: string; dec?: string; lat: number; lon: number; }

// The 3D map's camera when standing somewhere: metres above sea level, degrees; pitch 90 = level, fov = lens top to bottom.
interface Eye3d { lat: number; lon: number; alt: number; bearing: number; pitch: number; fov: number; reach?: number; }
// The crew's own 3D scenes and placed photos (js/crewfiles.js; private, from the owner's Drive).
interface CrewBook { v: string; photos: CrewPhoto[]; trips: Record<string, { name: string; date: string }>; scenes: CrewScene[]; }
// One photo. g = its trip; t = when; la, lo = where; s = how the place is known; w, h = its size; f = lens (mm); al = metres up;
// d = direction the phone faced; e = GPS error (m); mn = minutes from the photo its place comes from; k = nearly black; v = from a video;
// n = its own title; a = matched to the ridges: [direction, tilt up, lean, lens]; o = panorama: [middle direction, lens, level line, first direction];
// see = peaks in sight there; hid = of those, the ones behind a person or tree in the photo.
interface CrewPhoto { g: string; t: string | null; la: number; lo: number; s: string; w: number; h: number; f?: number; al?: number; d?: number; e?: number | null;
  mn?: number; k?: number; v?: number; n?: string; a?: number[]; o?: number[]; see: string; hid?: string; }
// One 3D scene, made from photo number `photo`. tab, name, day = its words; peak = the 46er it's on; near = metres in front of the phone
// left out of the photo view; low = how far below the phone the camera may go; line = as a photo's `a`; empty = nobody in it;
// stops = [who, metres right, away, up from the phone, how far back, turn, height angle].
interface CrewScene { id: string; tab: string; name: string; day: string; photo: number; peak: string | null; near: number; low: number; winter?: boolean; empty?: boolean;
  line?: number[]; stops: [who: string, x: number, y: number, z: number, far: number, turn: number, high: number][]; }

// Cloud by elevation (js/skymodel.js, NOAA's HRRR model). One hour: when it's for, when it was made (ms), the height of each level (m), light
// lost per km to cloud at each level (one number per 3 km square) and to falling rain or snow.
interface GridBox { i0: number; i1: number; j0: number; j1: number; }
interface SkyHour { hour: number; run: number; z: number[]; day: boolean | null; cloud: Float32Array[]; falling: Float32Array; snowing: Float32Array; }
// One summit at one hour. share = how many of the 27 readings are in cloud, 0 to 1; why = the reason for a maybe.
interface SkyCall { state: "clear" | "above" | "maybe" | "cloud"; share: number; why: "" | "cloud" | "below" | "seen" | "rain" | "snow"; }
// What a map gives the weather panel to draw with (js/skymap.js). into: where the panel goes; cloud: the cloud picture (null = none);
// radar: the picture times and which one shows; dim: darken the map under the weather and put the parking away; fit: slide the peaks into the part of the map the panel leaves free; peaks: draw the peaks again.
interface SkyHost { into: HTMLElement; who: () => Id; cloud: (picture: HTMLCanvasElement | null) => void; radar: (times: number[] | null, show: number) => void; dim: (on: boolean) => void; fit: () => void; peaks: () => void; }
// One airport's cloud report (js/skyseen.js). ceiling = feet above sea level of the lowest mostly-covered layer, null = none.
interface SkyReport { name: string; time: number; ceiling: number | null; text: string; }
