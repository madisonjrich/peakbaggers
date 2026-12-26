# Setting up Peak Baggers (owner steps)

These are one-time steps. Each one says what it does in plain words.
Do them on a computer; the Apps Script editor is painful on a phone.

## 1. Make a new, private sheet for the app
The app's server lives inside a Google Sheet, and anyone who can edit that sheet can also edit the server code,
which runs as you (it sends email from your Gmail and can reach your Drive). So the app gets its own sheet that
only you can open. Your old 46er sheet stays as it is; Claude prepares its history for import (step 7).
1. In Google Sheets: Blank spreadsheet. Name it e.g. "Peak Baggers app (private)".
2. Don't share it with anyone. The crew reaches the data only through the app.

## 2. Add the server code to the sheet
1. In the new sheet, go to Extensions > Apps Script. This opens a code editor tied to the sheet.
2. For each file in this repo's `apps-script/` folder (Code, Store, Auth, Check, Writes, Photos, TripDocs, Routes,
   SimHikes, SimConfig, Bonus, Suggestions, Setup: 13 files): click **+** > Script, name it the same (e.g. `Auth`),
   and paste the whole file in. Delete the starter `Code.gs` text first, then paste ours into it.
3. Press the save icon.

## 3. Add the Script Properties (where the private Drive files are)
Project Settings (gear, left side) > Script Properties > Add script property. Each value is a Drive id: the long
part of the file's or folder's link (between `/d/` or `/folders/` and the next `/`). Claude has the ids.

| Property | Points to | Without it |
|---|---|---|
| `TRIP_DOC_TEMPLATE` | the trip doc template | no trip docs are made |
| `PATCH_46R`, `PATCH_WINTER` | the 46-R patch and the winter rocker | no patch on Crew tiles |
| `PATCH_PEAKS_FOLDER` | folder of the 46 peak patches | no patch on peak cards |
| `SCOOPS_FOLDER` | folder of the scoop cut-outs | Scoops buttons keep the faded photo |
| `BONUS_PATCHES_FOLDER` | folder of the bonus list patches (optional: found by name) | found by its name "Bonus patches" |
| `HEADS_FOLDER` | folder of ready-made heads | no head choices on Update profile |
| `ROUTES_FILE` | the routes file | map shows the DEC trails |

Don't add `SECRET`, `PHOTO_FOLDER` or `TRIP_DOC_FOLDER`: the server makes those itself.

## 4. Create the app's tabs
1. In the editor's function menu (top bar), pick `setupSheets` and press **Run**.
2. Google asks for permission the first time. It lists: see and edit this spreadsheet, send email as you,
   and see, edit, create and delete your Google Drive files.
   - Spreadsheet: where all the data lives.
   - Email: sends the sign-in codes from your Gmail.
   - Google Docs: makes each planned trip's doc from your template (see "Trip docs" below).
   - Drive: the crew's own peak photos are saved in a folder called **Peak Baggers photos** in your Drive.
     Google only offers this permission as "all of Drive". The code only touches the folders and files named above.
     Nothing is shared with anyone; the app hands a file only to someone signed in.
   Google may first say "Google hasn't verified this app": that is normal for your own script.
   Click Advanced > Go to (your project) > Allow.
3. New tabs appear (Roster, Sessions, Codes, Trips, Climbs, Notes, Ratings, Flavors, Photos, SimHikes, Bonus,
   Suggestions, SimConfig, and others). It also sets the sheet's time zone to New York and makes the
   **Peak Baggers photos** folder in your Drive. Running it again later is safe: it only adds what is missing.
4. Never rename or reorder the columns on these tabs: the server finds each column by its header.

## 5. Fill in the Roster tab (one row per person)
| Column | What to put |
|---|---|
| id | A short id with no spaces, e.g. `p-1`. **Never change it later** (every climb points to it). |
| email | The email they will sign in with. Leave blank for someone who never signs in (e.g. a child who hikes along). |
| name | First name as shown in the app. |
| trail | Leave blank. Each person fills in their own trail name in the app. |
| color | Optional, e.g. `#B3362B`. |
| team | The same word (e.g. `couple`) on two rows makes a shared goal on Stats; blank for everyone else. |
| hiker | `Y` |
| managed_by | For someone who never signs in: the id of the person who logs their hikes. Blank for everyone else. |
| role | `owner` on your own row (you can fix anyone's entries and save Simulator settings); blank for everyone else. |
| finish | Blank. People can set their planned 46th peak in the app. |
| club_number | Optional 46er number if you want it shown. |
| tips | A letter for the crew member whose trail tips show on the Crew page ("Tips from" their trail name): A for the first set of tips (Y also works), B for the second (see data/tips.js). Leave empty for everyone else. |

## 6. Put the app online (deploy the web app)
1. In the Apps Script editor: Deploy > New deployment > gear icon > **Web app**.
2. Execute as: **Me**. Who has access: **Anyone**.
   "Anyone" only means anyone can *reach* the address. The code refuses everything except sign-in
   unless the request carries a valid session from someone on the Roster.
3. Press Deploy and copy the **Web app URL** (ends in `/exec`).
4. Send that URL to Claude (or put it in `js/config.js` as `API_URL`). It is not a secret, but don't post it around.

**After any change to the .gs files later:** once docs/DEPLOY.md is set up, merging into `main` sends the files to Google.
Then, either way: Deploy > Manage deployments > pencil icon > Version: **New version** > Deploy. Without this the old code keeps running.

## 7. Safety check
Pick `checkTextSafety` in the function menu and press Run. The Execution log should say
`SAFE: every test note stayed exactly as typed.` If it says NOT SAFE, stop and tell Claude.

## 8. Bring the old data in
Claude prepares the import rows privately (they never go in the public repo). You paste them into
Trips, Climbs, Notes and Ratings, then check the flagged rows list.

## 9. Install on each iPhone
Open the app's address in **Safari** > Share button > **Add to Home Screen**. Then sign in with your email code.
(Other browsers on iPhone cannot add it as an app.)

## 10. Real-phone test (only a human can do this)
Sign in on two phones, log a hike on one, pull it up on the other, try it in airplane mode, and say how it feels.

## Trip docs (how they work)
- When someone saves a planned trip and leaves the trip doc link empty, the server copies your trip doc
  template, fills in the nickname, dates, peaks and trail names, and saves the link on the plan.
- Setup: in the Apps Script editor, open Project Settings (gear) > Script Properties > Add script property.
  Property `TRIP_DOC_TEMPLATE`, value = the template's id (the long part of its link between `/d/` and `/edit`).
  Without it, no docs are made and the crew pastes links by hand.
- Copies go in a folder **Peak Baggers trip docs** in your Drive (made the first time). You own every copy.
- Everyone going (with an email on the Roster) is added as an editor, and Google emails them a normal
  "shared with you" note from your account. People added to the plan later get access the same way.
  Taking someone off a plan does NOT remove their access: do that in the doc's Share button.
- A link someone pastes is kept as is; the app only shares it if the doc is yours.

## Crew photos (how they work)
- On a peak card, **ADD YOUR OWN PHOTO** replaces the stock picture on your passport. You can also add one for
  someone you log for. The owner can add or remove anyone's.
- The phone shrinks the photo (about 1000 px, under 420 KB) before sending, which also removes the location
  the camera hid inside it. Adding a photo needs signal.
- Each photo is a file in **Peak Baggers photos** in your Drive, listed on the Photos tab. Replaced or removed
  photos go to your Drive trash (emptied after 30 days). Don't rename or move the folder.
- Your free Google storage is 15 GB, shared with Gmail. A photo is about 150-400 KB, so 46 photos for each of 10 people is at most about 190 MB.

## Taking someone's access away
Delete their row in **Sessions** (signs them out everywhere) and clear their email in **Roster** (can't sign back in).

## Someone can't get a sign-in code ("Too many codes today")
Each email gets 8 codes and 8 wrong guesses a day. If someone hits that (or a stranger used up their tries on purpose),
delete that email's row on the **Codes** tab and they can ask again right away. Phones already signed in are not affected.

## 46er patches (kept out of the public repo)
- The Crew tiles show the round 46-R patch for anyone with all 46, and the winter rocker under it for anyone with
  all 46 in winter. The pictures are never in the repo: put them in your Drive (any folder), then in the Apps Script
  editor open Project Settings > Script Properties and add `PATCH_46R` and `PATCH_WINTER`, each = that file's id
  (the long part of its Drive link). Copies are in the project files folder `patches/`.
- Each peak's own patch shows on its peak card for anyone who has bagged it (owner, Dec 11 2026). Those 46 pictures
  are in your Drive folder **ADK / Peak patches**, one file per peak named by its peak id (`marcy.webp`,
  `rocky-peak.webp`, ... as in data/peaks.js). Add the Script Property `PATCH_PEAKS_FOLDER` = that folder's id
  (the long part of its Drive link). Copies are in the project files folder `patches/peak-cutouts/`.
- Bonus list patches (owner, Dec 15 2026): each bonus list shows its patch next to its name. The pictures are in your
  Drive folder **ADK / Bonus patches**, one file per list named by its list id (`saranac-6.webp`, `adk-29er.webp`, ...
  as in data/bonuslists.js and data/challenges.js; `.png` also works). Add the Script Property `BONUS_PATCHES_FOLDER` =
  that folder's id (optional: without it, the server finds your one folder named "Bonus patches" by itself). To add a patch later, drop a file with the right name into that folder: no redeploy needed.
- Scoop cut-outs (owner, Dec 12 2026): each flavor button shows the scoop cut out of Stewart's picture, in front of
  the fade. Upload the folder **Scoop cut-outs** (62 see-through files named by flavor id, `f-vanilla.webp`, ...; zip in
  the project files `scoops-photos/scoop-cutouts.zip`) into your Drive, then add the Script Property `SCOOPS_FOLDER` =
  that folder's id. Without it, the buttons keep the faded picture.
- Only signed-in crew can fetch them, and only these files. Without the properties, no patch shows.

## Ready-made heads (kept out of the public repo)
- "Update profile" can offer head cut-outs already made from the crew's photos. They live only in your Drive: the
  folder "App heads" (inside "PeakBagger Head Pics"; copies in the project files folder `heads/app-heads/`). Each file is
  a see-through PNG named "<first name> - anything.png", where the first name matches the Roster `name` column (or its
  first word). In the Apps Script editor open Project Settings > Script Properties and add `HEADS_FOLDER` = that
  folder's id (the long part of its Drive link). Redeploy after updating Photos.gs and Code.gs.
- Each hiker (or whoever logs for them) sees only the heads named for them. To add more later, drop PNGs with the
  right name into that folder; to hide one, move it out. Without the property the button doesn't show.
- A file named "Everyone - anything.png" in that folder is offered to every hiker (the notebook doodle heads Sparky,
  Mud and Nutner, added Dec 15 2026). Redeploy after updating Photos.gs.

## Map routes (kept out of the public repo)
- The map draws the crew's 19 picked routes (one per hike group) instead of the DEC trail lines. They come from
  AllTrails downloads, so they live only in your Drive: the file `peak-baggers-routes.json` (in the "My GeoJSON
  Tracks" folder; a copy is in the project files folder `routes/`). In the Apps Script editor open Project Settings >
  Script Properties and add `ROUTES_FILE` = that file's id (the long part of its Drive link). Redeploy after adding Routes.gs.
- Only signed-in crew can fetch it. Without the property the map shows the DEC trails.
- For local screenshots, a copy at `img/private/routes.json` (git-ignored) makes the demo draw them.

## Hiking Simulator badges (Dec 2026)
- Finished simulator hikes are saved on the `SimHikes` tab so the whole crew sees each other's "Sore Thumbs" badge.
  After adding `SimHikes.gs` and the updated `Store.gs` and `Code.gs`: run `setupSheets` once (it adds the tab), then redeploy.

## Bonus lists (Dec 2026)
- Ticks on the bonus peak lists (Peaks page) are saved on the `Bonus` tab: one row per person + peak (`peak` is the
  app's key, e.g. `ampersand-mountain-3352`; `on` is Y or blank). After adding `Bonus.gs` and the updated `Store.gs`
  and `Code.gs`: run `setupSheets` once (it adds the tab), then redeploy.
- Dec 12 2026: ticks also keep a `date` (asked right after ticking). Copy the updated `Bonus.gs` and `Store.gs`,
  run `setupSheets` again (it adds the `date` column at the end of the Bonus tab), then redeploy.

## Simulator suggestions (Dec 12 2026)
- The Customize page has two boxes, "Suggest an accessory" and "Suggest a Peak Power-up". Each suggestion lands as a row on
  the `Suggestions` tab (who sent it, what kind, the text). The app never downloads that tab, so only you see it.
  After adding `Suggestions.gs` and the updated `Store.gs` and `Code.gs`: run `setupSheets` once (it adds the tab), then redeploy.

## Simulator developer mode (Dec 12 2026)
- "Pick your hiker" has a Developer mode section for the sheet's owner: drag accessories and Peak Power-ups into a new
  order, change what unlocks each one, pick who signs the million dollar check and whose bike pedal is broken.
  "Save for everyone" writes one row on the `SimConfig` tab. Only a Roster row with role `owner` can save it (set that
  on your own Roster row). After adding `SimConfig.gs` and the updated `Store.gs` and `Code.gs`: run `setupSheets`
  once (it adds the tab), then redeploy.

## Trip card edits (Dec 14 2026)
- Adds `TripEdits.gs` and changes `Store.gs`, `Code.gs` and `Writes.gs`. New columns: Trips `order` (hiking order) and
  `cover` (the trip card's photo), Photos `caption` (the note under a trip photo). The upload robot (docs/DEPLOY.md) sends
  the code; press Deploy > New version; the first request after that adds the 3 columns by itself (keepSheetsUpToDate).

## Other trips (Dec 15 2026)
- Adds `OtherTrips.gs` and changes `Store.gs`, `Code.gs` and `Writes.gs`. New Trips columns: `kind` (canoe, kayak, camp,
  backpack, hike, other; commas), `place` and `bonus` (bonus-list peaks done on the trip). An other trip is a Trips row with `status` "other" and who went in `going`. The upload
  robot (docs/DEPLOY.md) sends the code; press Deploy > New version; the first request after that adds the 3 columns by itself.

## "What is this?" photo matching (plants, droppings, rocks)
The sound finder and the field guides need no setup. Photo matching stays off until its key is added. A **key** is a
long password that lets our server use someone else's service. Keys go only in Script Properties, never in the repo.
1. **Plants (free, 500 photos a day):** make an account at https://my.plantnet.org/ and copy the API key from your
   account page. In the Apps Script editor open Project Settings (gear, left side) > Script Properties > Add script
   property: name `PLANTNET_KEY`, value = the key.
2. **Droppings and rocks (paid, optional):** make an account at https://platform.claude.com/ , add credit, set a monthly
   spend limit, and create an API key. Add it the same way, named `CLAUDE_KEY`. Each photo is roughly 4 cents (an estimate, not measured).
   Anthropic keeps what is sent for 30 days.
3. **Allow the server to reach other sites:** this is the first part of the server that calls an outside service, so
   Google asks once for a new permission. In the Apps Script editor open `NatureID.gs`, choose `allowNature` in the
   function list at the top, press **Run**, and accept. Do this BEFORE pressing Deploy.
4. **Deploy > Manage deployments > pencil > New version > Deploy.**
- Only the photo is sent (for droppings and rocks also the month and "Adirondack High Peaks"): no names, no exact location, no trip. Photos are not kept by the app.
- Daily limits for the whole crew: 100 plants, 40 droppings, 40 rocks (top of `NatureID.gs`).
