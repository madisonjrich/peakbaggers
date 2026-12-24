// GPS recording (js/trackmath.js, js/tracker.js, js/tilestore.js).
/** [time in ms, lat, lon, altitude m or null, accuracy m, altitude accuracy m or null] */
type TrackPoint = [number, number, number, number | null, number, number | null];
/** A hike being counted (TrackMath.begin / add). */
interface TrackSum {
  metres: number; up: number; down: number; /** ms */ moving: number; first: number; last: number;
  used: number; dropped: number; /** one list of [lat, lon] per stretch between pauses */ line: number[][][];
  summits: { peak: string; at: number; metres: number }[];
  at: TrackPoint | null; anchor: TrackPoint | null; odd: TrackPoint | null; recent: TrackPoint[]; heights: number[]; ref: number | null; gap: boolean;
}
/** A recorded hike on this phone. Its points are kept beside it, never in the sheet or the repo. */
interface TrackHike { id: Id; me: Id; start: number; end: number; state: "on" | "paused" | "done"; /** what recording cost, iPhone app only */ battery?: BatteryUse; }
/** [time in ms, percent, 1 = plugged in, 1 = Low Power Mode on, 1 = recording stopped here, 2 = started here] */
type BatteryLine = [number, number, number, number, number];
/** Battery used while recording and not plugged in. */
interface BatteryUse { percent: number; /** ms */ time: number; }
/** Where points come from: the phone's own recorder in the iPhone app, or the web page's (screen on only). */
interface TrackSource { native: boolean; start(id: Id, onPoints: (pts: (TrackPoint | null)[]) => void, onError: (why: string) => void): Promise<void>; pause(): Promise<void>; stop(): Promise<void>; battery(id: Id): Promise<BatteryLine[]>; }
/** The iPhone app's recorder (ios-app/, HikeRecorder.swift), reached through Capacitor. */
interface HikeRecorderPlugin {
  start(o: { id: string }): Promise<void>; pause(): Promise<void>; stop(): Promise<void>;
  /** points saved on the phone from number `from` on; an empty list in the list = a pause */
  read(o: { id: string; from: number }): Promise<{ points: (TrackPoint | [])[]; next: number }>;
  battery(o: { id: string }): Promise<{ lines: BatteryLine[] }>;
  addListener(name: "points" | "problem", f: (e: { why?: string }) => void): Promise<unknown>;
}
interface Window { Capacitor?: { isNativePlatform(): boolean; Plugins: { HikeRecorder?: HikeRecorderPlugin } }; }
