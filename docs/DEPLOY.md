# Sending server code to Apps Script automatically (clasp + GitHub Actions)

**What this replaces:** copying each file from `apps-script/` into the Apps Script editor by hand. After the one-time
setup below, merging a pull request that changes `apps-script/` makes GitHub send the files to Google by itself,
a minute or two later. **You still make it live** with one press of Deploy (below). The web address (`/exec`) never changes.

Words used here:
- **clasp**: Google's own command line tool for Apps Script ([github.com/google/clasp](https://github.com/google/clasp); version 3.4.1 pinned).
- **GitHub Actions**: GitHub's robot that runs steps on GitHub's computers after a merge. The steps are in
  `.github/workflows/deploy-apps-script.yml`. Runs are listed on the repo's **Actions** tab.
- **Helper account**: a separate free Google account that is an editor of the private sheet (and so of its script) and
  nothing else. The robot signs in as this account, never as you (owner's choice, Dec 14 2026).
- **Environment / secret**: a locked box on GitHub (`apps-script`) holding the helper account's key and the script id.
  Only the robot on `main` can open it; nobody can read a secret back, not even you.

## Each time server code merges
1. GitHub > [Actions](https://github.com/madisonjrich/peakbaggers/actions) shows a run "Send server code to Apps Script". Wait for the green tick.
2. **Signed in as yourself, never the helper**, open the private sheet > Extensions > Apps Script (on the phone: Chrome ⋯ >
   Request Desktop Site first). The web app runs as whoever deploys (`executeAs: USER_DEPLOYING`), so a helper deploy
   would send sign-in codes from the helper's Gmail and lose your Drive folders.
3. **Deploy > Manage deployments** > pencil icon > Version: **New version** > **Deploy**. That makes it live.
4. New tabs or columns need nothing from you: the server runs `setupSheets` itself on the first request after the
   tab list changes (`keepSheetsUpToDate` in `apps-script/Setup.gs`).

What the robot does: reads the live project (proves the key works; copies the settings file `appsscript.json` if the
repo has none), stops if that file has no web app part, then **replaces every file** in the live project with
`apps-script/`. Anything typed straight into the editor is lost on the next run: server changes go through the repo only.

## One-time setup
1. **Lock `main`** (done Dec 14): Settings > Rules > Rulesets, pull request required, force pushes blocked.
2. **Create the environment**: [settings/environments](https://github.com/madisonjrich/peakbaggers/settings/environments) >
   New environment `apps-script` > Deployment branches and tags: Selected > add `main` > Save protection rules.
3. **Make the helper account**: [accounts.google.com/signup](https://accounts.google.com/signup). Use a strong password and turn on 2-step sign-in.
4. **Share the private sheet with it as Editor** (the sheet's Share button). Editors of the sheet are editors of its script.
5. **Signed in as the helper**, turn on "Google Apps Script API": [script.google.com/home/usersettings](https://script.google.com/home/usersettings).
6. **Make the key on the laptop** (needs [Node.js](https://nodejs.org) LTS). In PowerShell:
   `npm install -g @google/clasp@3.4.1`, then `clasp login`. The browser opens: pick the **helper** account. On "Select what clasp can access" tick ONLY "Create and update Google Apps
   Script projects"; leave deployments, web app, Drive, logs, service configuration and Google Cloud unticked. Continue.
   Then `notepad $HOME\.clasprc.json`, select all, copy.
7. **Fill the box**: environment `apps-script` > Add environment secret: `CLASPRC_JSON` = the copied key;
   `APPS_SCRIPT_ID` = the Script ID (script editor > gear "Project Settings" > IDs > Copy).
   Then delete `.clasprc.json` from the laptop.
8. **First run**: [Actions](https://github.com/madisonjrich/peakbaggers/actions) > Send server code to Apps Script >
   Run workflow (branch `main`). Green tick = the key works. Send Claude the "Using the live appsscript.json" part of the log.

## What a stolen helper key could do (read this)
- Edit this one script (and anything else you ever share with the helper). It cannot touch your other scripts,
  your Google Cloud, or your account settings.
- NOT make code live, as long as the key was made with only the "Apps Script projects" permission (step 6): deploying
  needs the separate "deployments" permission. Only your Deploy press makes code live. Live code runs "as you" (Google's
  [web app guide](https://developers.google.com/apps-script/guides/web)) with what you approved for the app (your Drive,
  the sheet, Docs, sending Gmail), so check what a merge changed before pressing Deploy.
- Read and change the sheet directly (the helper is its editor).

What keeps the key safe: only the robot on `main` can open the box, `main` changes only through pull requests you merge,
and secrets are hidden in logs. Read any pull request touching `.github/` before merging.

**Switch it off at once:** remove the helper from the sheet's Share list. To also kill the key: signed in as the helper,
[myaccount.google.com/connections](https://myaccount.google.com/connections) > clasp > delete.

## Known limits and dates
- **March 1, 2027:** Google switches off clasp's built-in sign-in (clasp README). Before then the helper needs its own
  "Desktop app" OAuth client in a Google Cloud project, `clasp login --creds client_secret.json`, and a new `CLASPRC_JSON`.
  Set that project's consent screen to "In production": in "Testing" the key expires after 7 days.
- A key unused for about 6 months may expire (Google's OAuth rule as quoted on Google's forums; not checked on Google's own page).
  Then redo steps 6 and 7.
- Not tested end to end yet: it needs the key. Step 8 is the test.
- If a run fails, the live server is untouched (you haven't pressed Deploy). Press Run workflow to retry.
