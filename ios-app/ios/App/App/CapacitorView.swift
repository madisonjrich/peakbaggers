import Capacitor
import SwiftUI

// The app's one screen: a web view showing the web app's own files (www/), with the GPS recorder plugged in.
final class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(HikeRecorderPlugin())
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-HikeTest") { startTestHike() }
        #endif
    }

    #if DEBUG
    // For the simulator test (.github/workflows/ios-test.yml): starts a hike by pressing the real Start button once the
    // app is up, then writes what the screen says to a file every few seconds so the test can read it.
    private func startTestHike() {
        let js = """
        (function () {
          var go = document.querySelector('.btn.go'), rec = document.querySelector('.rec');
          if (!document.querySelector('.tabs')) return 'app not up yet';
          if (location.hash !== '#record') { location.hash = '#record'; return 'opening Record'; }
          if (go && !Tracker.hike) { go.click(); return 'pressed Start'; }
          return JSON.stringify({ iphoneRecorder: Tracker.locked, points: Tracker.count, summits: Tracker.sum.summits.length,
            mapSquares: document.querySelectorAll('.leaflet-tile-loaded').length, says: rec ? rec.innerText : '' });
        })()
        """
        Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak self] _ in
            self?.webView?.evaluateJavaScript(js) { got, error in
                let file = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("screen.txt")
                try? "\(got ?? error ?? "nothing")".write(to: file, atomically: true, encoding: .utf8)
            }
        }
    }
    #endif
}

struct CapacitorView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> MainViewController { MainViewController() }
    func updateUIViewController(_ vc: MainViewController, context: Context) {}
}
