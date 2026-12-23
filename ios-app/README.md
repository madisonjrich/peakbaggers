# The iPhone app

The same web app, carried inside an iPhone app so it can record a hike with the screen locked. Apple stops web pages
when the phone locks; an installed app may keep getting GPS if it says so (`UIBackgroundModes` = `location` in `Info.plist`).

| File | Job |
|---|---|
| `build-www.js` | Copies the web app's files (the list in `sw.js`) into `www/`, which goes inside the app. `DEMO=1` = made-up hikers. |
| `ios/App/App/HikeRecorder.swift` | The recorder: saves each GPS point to a file on the phone as it arrives. |
| `ios/App/App/HikeRecorderPlugin.swift` | Lets the app's screens start, pause, stop and read the recorder. |
| `ios/App/App/CapacitorView.swift` | The app's one screen, showing the web app. |
| `simulate.sh`, `.github/workflows/ios-test.yml` | Builds the app on GitHub's Mac and takes it for a simulated walk over Cascade. |
| the rest of `ios/` | Made by Capacitor 9 (the tool that wraps a web app). Rarely edited. |

- After changing web files: nothing to do here. The build copies them again.
- By hand (needs a Mac with Xcode): `npm ci && npm run sync`, then open `ios/App/App.xcodeproj`. Capacitor 9 needs Node 24.
- Hikes are files in the app's private folder, left out of iCloud backup. Deleting the app deletes them.
- Not set up yet: signing and sending builds to TestFlight. That needs the owner's Apple developer account. Its keys go in
  GitHub secrets, never in this repo.
- The app id `app.peakbaggers.crew` can change until it's registered with Apple. After that it's permanent.
