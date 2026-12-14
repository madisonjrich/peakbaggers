# Automatic server deploys (clasp + GitHub Actions)

**What this replaces:** pasting the server files into the Apps Script editor and pressing
Deploy > Manage deployments > New version. After the one-time setup below, merging a pull request that
changes `apps-script/` makes GitHub do both by itself, a minute or two later. The web address (`/exec`)
stays the same, so the app needs no change.

Think of it like a drawing revision: `main` is the issued set. When a revision is issued (merged), the
workflow sends it to Google and stamps it as the current version on the existing deployment.

- The workflow: `.github/workflows/deploy-apps-script.yml`.
- **clasp** is Google's own command line tool for Apps Script (github.com/google/clasp, version 3.4.1 pinned).
- **GitHub Actions** is GitHub's built-in robot that runs steps on its own computers after a merge.
- **A secret** is a value GitHub stores locked: workflows can use it, nobody can read it back, not even you.

## What it does each time
1. Reads the live project first (this proves the key works, and copies its settings file `appsscript.json`).
2. Stops if that settings file has no web app part, so "Execute as: Me / Anyone" can't change by accident.
3. Replaces **every** file in the live project with the files in `apps-script/`. Anything typed straight into the
   editor and not in the repo is lost on the next deploy. From now on, server changes go through the repo only.
4. Points the existing web app deployment at a new version (description "main" + the commit).
5. Checks that the `/exec` address answers.
6. New tabs or columns: the server runs `setupSheets` by itself on the first request after new code
   changes the tab list (`keepSheetsUpToDate` in `apps-script/Setup.gs`). No more pressing Run.

The live project already holds the 13 files, pasted one by one on Dec 13, so the first deploy should change nothing you can see. Any extra file in the editor (an old starter file, say) will be removed.

## One-time setup (owner)
**1. Turn on the Apps Script API for your Google account** (phone is fine).
Open https://script.google.com/home/usersettings and switch "Google Apps Script API" on.

**2. Make the key** (needs a computer once: clasp signs in through a browser on the same machine).
On the laptop, in PowerShell:
1. Install Node.js (LTS) from https://nodejs.org if `node --version` says it is missing.
2. `npm install -g @google/clasp@3.4.1`
3. `clasp login` opens the browser. Sign in with the Google account that owns the app's sheet, and Allow.
   Google may say the app "clasp" wants access to Apps Script, Drive file names, and Google Cloud: see "What the key can do".
4. `notepad $HOME\.clasprc.json` opens the key file. Select all and copy it.

**3. Find the script id.** Apps Script editor (from the sheet: Extensions > Apps Script) > Project Settings (gear) >
IDs > **Script ID** > Copy.

**4. Store both in GitHub, locked to `main`.** github.com/madisonjrich/peakbaggers > Settings > Environments >
New environment, name it exactly `apps-script`.
- Deployment branches and tags: **Selected branches and tags** > Add rule > `main`. (Only the issued set can use the key;
  a work branch, a fork or a pull request can't.)
- Environment secrets > Add secret: `CLASPRC_JSON` = the whole key file from step 2.
- Add secret: `APPS_SCRIPT_ID` = the Script ID from step 3. (Not a password, but the repo is public, so it stays out of it.)
Then delete `.clasprc.json` from the laptop (or keep it if you want to use clasp there).

**5. First run.** GitHub > Actions > Deploy Apps Script > Run workflow (branch main). Green tick = done.
Send Claude the "Using the live appsscript.json" part of the log so the settings file can be kept in the repo.

## What the key can do (read this)
The key is a long-lived sign-in for **your** Google account, limited to what clasp asks for:
- **Change and deploy any Apps Script project you own**, not only this one. Because the app's server runs as you,
  whoever has the key could put code there that reads your Drive, the sheet, or sends Gmail as you. In practice the key
  is as powerful as your Google account for anything a script can do.
- See the names (not contents) of your Drive files; edit files that clasp itself made.
- Google Cloud access ("cloud-platform") for cloud projects you own.

Who can use it: only workflows that run on `main` (the environment rule), and you are the one who merges to `main`.
GitHub hides secrets in logs and never gives them back. The weak point is a merged change to the workflow file itself,
so read any pull request that touches `.github/` before merging.

**To switch it off at once:** https://myaccount.google.com/connections (Third-party apps & services) > clasp >
Delete all connections. Deploys then fail until you make a new key (steps 2 and 4).

## Known limits and dates
- **March 1, 2027:** clasp's built-in Google sign-in client is switched off (clasp README). Before then: make your own
  "Desktop app" OAuth client in a Google Cloud project, run `clasp login --creds client_secret.json`, and replace
  `CLASPRC_JSON`. Set that Cloud project's consent screen to "In production"; in "Testing" Google expires the key after 7 days.
- Google expires a key that is not used for about 6 months (Google's OAuth rule, as quoted on Google's developer forums; Google's own page couldn't be opened from the cloud to check the wording). If no server change merges for that long, redo steps 2 and 4.
- Not tested end to end yet: the workflow can only run with your key. The first run (step 5) is the test.
- If a deploy fails, the old server keeps running unchanged unless the failure is after "Send the code to Google". In that case
  the editor has the new files but the web address still runs the old version: press Run workflow again.
- Doing it by hand still works (docs/SETUP.md step 6), but the next automatic deploy overwrites hand edits.
