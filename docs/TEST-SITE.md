# The test app: try a feature before the crew gets it

A second copy of Peak Baggers with its own link, its own icon (black, with a yellow TEST band) and its own copy of the sheet.

| | The crew's app | The test app |
|---|---|---|
| Code | the `main` branch | the `test` branch |
| Website host | GitHub Pages | Cloudflare Pages (free plan), which rebuilds after every push |
| Data | the private sheet | a copy of it, named with TEST |
| Sign-in codes | go to each person's email | all go to the owner |

**Why a different website host.** A phone keeps an app's saved data (sign-in, unsent changes, offline files) per website name.
Two apps on `madisonjrich.github.io` would share it in a browser, so the test app could send or erase the real app's
unsent changes. A different website name keeps them apart.

## How it stays away from the real log
- `js/config.js` hands out the live server address only on `madisonjrich.github.io` and inside the iPhone app. Any other address gets the test one.
- `apps-script/TestCopy.gs` turns on test rules in the copied sheet's server: codes go only to the owner, trip docs are not
  shared, and photo files the test copy didn't make are never trashed.
- Tests: `tests/test-site-test.js` (the site) and the "test copy" part of `tests/server-test.js` (the server, on a fake Google).

## Trying a feature (what Claude does)
1. Bring the feature branch up to date with `main`, then put it on `test`: `git push --force origin HEAD:test`.
   `test` holds one thing at a time and is thrown away each time; nothing lives only there. To try two features together, merge both first.
2. If `apps-script/` changed: run **Send server code to the TEST copy** (Actions tab), then the owner presses Deploy > New version in the TEST sheet's editor.
3. The owner tries it. When it's good: a pull request to `main`, as always.

A branch other than `test` also gets its own link (`<branch-name>.<project>.pages.dev`, listed in Cloudflare under the project's Deployments).
Each such link is a separate app to the phone and needs its own sign-in.

## One-time setup: the website
[Cloudflare dashboard > Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) > Create application > at the bottom
of the page, the link to Cloudflare Pages > Import an existing Git repository > GitHub, and give it the `peakbaggers` repo only > Begin setup.
([Cloudflare's own steps](https://developers.cloudflare.com/pages/get-started/git-integration/), read Dec 26 2026. Cloudflare now steers new
projects to its newer "Workers"; Pages is used here because it is still supported and simpler for plain files. Free plan: 500 builds a month.)
Production branch `test`; framework preset None; build command `node tools/build-test-site.js`; output directory `dist`.
Until the test server below exists, the site shows the made-up demo hikers.

## One-time setup: the test sheet
Do this after `TestCopy.gs` is on `main` and the "Send server code to Apps Script" run is green (a copied sheet brings its script along).
1. Open the private sheet > File > Make a copy. Name it **Peak Baggers app TEST (private)**. The name must contain TEST. Don't share it.
2. In the copy: Extensions > Apps Script > pick `setupTestCopy` in the function menu > Run, and allow it. The log ends with "DONE. This sheet is now the TEST copy."
   If it says STOPPED, nothing was changed: tell Claude. **Don't deploy before you see DONE.**
3. Deploy > New deployment > Web app > Execute as Me, access Anyone > Deploy. Send Claude the web app URL.
4. Claude opens the URL, checks it answers `peak-baggers TEST`, and only then puts it in `js/config.js` as `TEST`.
5. Sign in on the test app as `<roster id>@example.com` (the log lists them). The code comes to the owner's Gmail. This also lets you see the app as any hiker.

For server changes later, once: share the TEST sheet with the helper account as Editor, and add the TEST script's id as the secret
`TEST_APPS_SCRIPT_ID` in the GitHub environment `apps-script` (docs/DEPLOY.md explains both).

## Know this
- The test sheet holds a copy of the crew's real log and notes, taken the day it was made. It doesn't follow the live sheet.
- The site's address is public, like the crew's app: strangers see only the sign-in screen (or the made-up hikers).
- The TEST server runs as the owner, with the same Google permissions as the live one. Check what a server change does before pressing Deploy there too.
- It still can't show how a merge will behave with everyone's phones at once, or the iPhone app.
