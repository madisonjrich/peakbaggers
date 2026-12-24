import CoreLocation
import Foundation
import UIKit

// HIKE RECORDER: asks the iPhone for GPS points and writes each one to a file the moment it arrives. It keeps working
// with the screen locked and with no signal, and it doesn't need the app's screens to be awake, which saves battery.
//
// One file per hike, one line per point: [time in ms, lat, lon, altitude m or null, accuracy m, altitude accuracy m or null].
// A line with just [] is a pause or a gap. The web side (js/tracksources.js) reads new lines when the app is opened.
// The files stay on this phone and are left out of iCloud backups: they show where people were.
final class HikeRecorder: NSObject, CLLocationManagerDelegate {
    static let shared = HikeRecorder()

    var onPoint: (() -> Void)?
    var onProblem: ((String) -> Void)?

    private let gps = CLLocationManager()
    private var file: FileHandle?
    private var hike: String?
    private var startedAt = Date.distantPast
    private var asked: ((String?) -> Void)?
    private var battery: (level: Float, charging: Bool, saver: Bool)?

    override private init() {
        super.init()
        gps.delegate = self
        gps.activityType = .fitness
        gps.desiredAccuracy = kCLLocationAccuracyBest
        // metres: no new point until you've moved this far, about every 11 seconds at 2 mph. In a simulated hike 10 m woke the
        // app half as often as 5 m, and the distance and climb came out closer to the truth. It isn't known to rest the GPS
        // chip itself: Apple only promises that for lower accuracy or a full stop.
        gps.distanceFilter = 10
        // The phone may otherwise stop by itself during a long rest, and could only start again if the app was opened.
        gps.pausesLocationUpdatesAutomatically = false
    }

    // MARK: Start, pause, stop (all called on the main thread)

    /// done(nil) = recording. done("why") = not recording.
    func start(_ id: String, done: @escaping (String?) -> Void) {
        if hike == id, file != nil { return done(nil) } // already recording this one
        switch gps.authorizationStatus {
        case .notDetermined:
            asked = { [weak self] why in
                if let why { done(why) } else { self?.start(id, done: done) }
            }
            gps.requestWhenInUseAuthorization()
        case .denied, .restricted:
            done(Self.off)
        default:
            done(begin(id))
        }
    }

    private func begin(_ id: String) -> String? {
        close()
        do {
            let url = try Self.url(id)
            if !FileManager.default.fileExists(atPath: url.path) {
                // Readable and writable after the phone's first unlock, so saving works while it's locked.
                try Data().write(to: url, options: .completeFileProtectionUntilFirstUserAuthentication)
            }
            let f = try FileHandle(forUpdating: url)
            file = f
            hike = id
            try mendEnd(f)
        } catch {
            close()
            return "This phone couldn't save the hike: \(error.localizedDescription)"
        }
        startedAt = Date()
        UIDevice.current.isBatteryMonitoringEnabled = true
        battery = nil
        noteBattery(mark: 2)
        gps.allowsBackgroundLocationUpdates = true
        gps.showsBackgroundLocationIndicator = true // the phone shows that location is in use
        gps.startUpdatingLocation()
        if gps.accuracyAuthorization == .reducedAccuracy { onProblem?(Self.vague) }
        return nil
    }

    func pause() {
        guard file != nil else { return }
        write("[]")
        noteBattery(mark: 1)
        close()
    }

    func stop() {
        if file != nil { noteBattery(mark: 1) }
        close()
    }

    private func close() {
        gps.stopUpdatingLocation()
        gps.allowsBackgroundLocationUpdates = false
        try? file?.close()
        file = nil
        hike = nil
    }

    // MARK: Points from the phone

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard file != nil else { return }
        var wrote = false
        for l in locations where l.horizontalAccuracy >= 0 && l.timestamp >= startedAt.addingTimeInterval(-5) { // no old, remembered spots
            let t = Int64((l.timestamp.timeIntervalSince1970 * 1000).rounded())
            let c = l.coordinate
            let high = l.verticalAccuracy > 0
            wrote = write("[\(t),\(Self.num(c.latitude, 6)),\(Self.num(c.longitude, 6)),\(high ? Self.num(l.altitude, 1) : "null"),"
                + "\(Self.num(l.horizontalAccuracy, 1)),\(high ? Self.num(l.verticalAccuracy, 1) : "null")]") || wrote
        }
        if wrote { noteBattery(); onPoint?() }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        guard let e = error as? CLError else { return }
        if e.code == .denied { onProblem?(Self.off) } else if e.code == .locationUnknown { onProblem?("Looking for GPS") }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard manager.authorizationStatus != .notDetermined else { return }
        let allowed = manager.authorizationStatus == .authorizedWhenInUse || manager.authorizationStatus == .authorizedAlways
        if let answer = asked { asked = nil; answer(allowed ? nil : Self.off) } else if !allowed, file != nil { onProblem?(Self.off) }
    }

    // MARK: The file

    @discardableResult
    private func write(_ line: String) -> Bool {
        do { try file?.write(contentsOf: Data((line + "\n").utf8)); return true } catch {
            onProblem?("This phone is out of space. The hike isn't being saved.")
            return false
        }
    }

    /// Picking up a hike again: finish a half-written last line, and mark the gap so no straight line is drawn across it.
    private func mendEnd(_ f: FileHandle) throws {
        let size = try f.seekToEnd()
        guard size > 0 else { return }
        try f.seek(toOffset: size > 4 ? size - 4 : 0)
        let tail = String(decoding: try f.readToEnd() ?? Data(), as: UTF8.self)
        if !tail.hasSuffix("\n") { write("") }
        if !tail.hasSuffix("[]\n") { write("[]") }
    }

    // MARK: Battery

    /// Writes the phone's battery level beside the hike each time it changes, so real hikes show what recording costs.
    /// One line: [time in ms, percent, 1 if plugged in, 1 if Low Power Mode is on, 1 if recording stops here or 2 if it starts here].
    private func noteBattery(mark: Int = 0) {
        let d = UIDevice.current
        guard let hike, d.batteryLevel >= 0 else { return } // the simulator has no battery
        let now = (level: d.batteryLevel, charging: d.batteryState == .charging || d.batteryState == .full, saver: ProcessInfo.processInfo.isLowPowerModeEnabled)
        if mark == 0, let b = battery, b == now { return }
        battery = now
        let line = "[\(Int64(Date().timeIntervalSince1970 * 1000)),\(Int((now.level * 100).rounded())),\(now.charging ? 1 : 0),\(now.saver ? 1 : 0),\(mark)]\n"
        // Only a measurement: if it can't be saved, the hike itself carries on.
        guard let url = try? Self.url(hike + "-battery") else { return }
        if !FileManager.default.fileExists(atPath: url.path) {
            try? Data().write(to: url, options: .completeFileProtectionUntilFirstUserAuthentication)
        }
        guard let f = try? FileHandle(forWritingTo: url) else { return }
        _ = try? f.seekToEnd()
        try? f.write(contentsOf: Data(line.utf8))
        try? f.close()
    }

    static func batteryLines(_ id: String) -> [[Any]] {
        guard let url = try? url(id + "-battery"), let data = try? Data(contentsOf: url) else { return [] }
        return String(decoding: data, as: UTF8.self).split(separator: "\n")
            .compactMap { (try? JSONSerialization.jsonObject(with: Data($0.utf8))) as? [Any] }
    }

    /// Lines from number `from` on. A line that can't be read counts as a gap, so the numbering never shifts.
    static func read(_ id: String, from: Int) throws -> (points: [[Any]], next: Int) {
        let text = String(decoding: try Data(contentsOf: url(id)), as: UTF8.self)
        guard let end = text.lastIndex(of: "\n") else { return ([], from) }
        let lines = text[..<end].split(separator: "\n", omittingEmptySubsequences: false)
        guard from < lines.count else { return ([], from) }
        let points = lines[from...].map { (try? JSONSerialization.jsonObject(with: Data($0.utf8))) as? [Any] ?? [] }
        return (points, lines.count)
    }

    static func url(_ id: String) throws -> URL {
        var dir = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            .appendingPathComponent("hikes", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try dir.setResourceValues(values)
        let safe = id.filter { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-") } // never a path
        guard !safe.isEmpty else { throw CocoaError(.fileNoSuchFile) }
        return dir.appendingPathComponent(safe + ".jsonl")
    }

    private static func num(_ v: Double, _ places: Int) -> String { String(format: "%.\(places)f", locale: Locale(identifier: "en_US_POSIX"), v) }
    private static let off = "Location is turned off for Peak Baggers. Turn it on in Settings > Apps > Peak Baggers > Location."
    private static let vague = "Precise Location is off, so the map could be off by miles. Turn it on in Settings > Apps > Peak Baggers > Location."
}
