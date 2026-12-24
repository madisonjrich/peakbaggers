import Capacitor
import Foundation
import UIKit

// The bridge between the app's screens (JavaScript) and HikeRecorder.swift. Same names as HikeRecorderPlugin in types/track.d.ts.
@objc(HikeRecorderPlugin)
public class HikeRecorderPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HikeRecorderPlugin"
    public let jsName = "HikeRecorder"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pause", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "battery", returnType: CAPPluginReturnPromise)
    ]

    override public func load() {
        HikeRecorder.shared.onPoint = { [weak self] in
            // Only when someone is looking. With the screen off the web page sleeps and the file has everything.
            if UIApplication.shared.applicationState == .active { self?.notifyListeners("points", data: [:]) }
        }
        HikeRecorder.shared.onProblem = { [weak self] why in self?.notifyListeners("problem", data: ["why": why]) }
    }

    @objc func start(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("No hike id") }
        DispatchQueue.main.async {
            HikeRecorder.shared.start(id) { why in
                if let why { call.reject(why) } else { call.resolve() }
            }
        }
    }

    @objc func pause(_ call: CAPPluginCall) { DispatchQueue.main.async { HikeRecorder.shared.pause(); call.resolve() } }
    @objc func stop(_ call: CAPPluginCall) { DispatchQueue.main.async { HikeRecorder.shared.stop(); call.resolve() } }

    @objc func battery(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("No hike id") }
        DispatchQueue.main.async { call.resolve(["lines": HikeRecorder.batteryLines(id)]) }
    }

    @objc func read(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("No hike id") }
        do {
            let got = try HikeRecorder.read(id, from: call.getInt("from") ?? 0)
            call.resolve(["points": got.points, "next": got.next])
        } catch { call.reject("Can't read the hike: \(error.localizedDescription)") }
    }
}
