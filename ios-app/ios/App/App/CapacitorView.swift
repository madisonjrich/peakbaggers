import Capacitor
import SwiftUI

// The app's one screen: a web view showing the web app's own files (www/), with the GPS recorder plugged in.
final class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(HikeRecorderPlugin())
        #if DEBUG
        // The simulator test (.github/workflows/ios-test.yml) starts a hike through the real Record screen.
        if ProcessInfo.processInfo.arguments.contains("-HikeTest") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in
                self?.webView?.evaluateJavaScript("location.hash = '#record'; setTimeout(function () { document.querySelector('.btn.go').click(); }, 1500); 1")
            }
        }
        #endif
    }
}

struct CapacitorView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> MainViewController { MainViewController() }
    func updateUIViewController(_ vc: MainViewController, context: Context) {}
}
