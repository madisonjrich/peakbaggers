# Setting up Peak Baggers (owner steps)

These are one-time steps. Each one says what it does in plain words.
Do them on a computer; the Apps Script editor is painful on a phone.

## 1. Make a copy of the sheet first
In Google Sheets: File > Make a copy. Keep it as a backup, because the next steps add tabs to the real sheet.

## 2. Add the server code to the sheet
1. Open the real sheet, then go to Extensions > Apps Script. This opens a code editor tied to the sheet.
2. For each file in this repo's `apps-script/` folder (Code, Store, Auth, Check, Writes, Photos, TripDocs, Routes, SimHikes, Bonus, Suggestions, Setup):
   click **+** > Script, name it the same (e.g. `Auth`), and paste the whole file in.
   Delete the starter `myFunction` file if it is empty.
3. Press the save icon.

## 3. Create the app's tabs
1. In the editor's function menu (top bar), pick `setupSheets` and press **Run**.
2. Google asks for permission the first time. It lists: see and edit this spreadsheet, send email as you,
   and see, edit, create and delete your Google Drive files.
   - Spreadsheet: where all the data lives.
   - Email: sends the sign-in codes from your Gmail.
   - Google Docs: makes each planned trip's doc from your template (see "Trip docs" below).
   - Drive: the crew's own peak photos are saved in a folder called **Peak Baggers photos** in your Drive.
     Google only offers this permission as "all of Drive". The code in `Photos.gs` only ever touches that one folder.
     The folder is not shared with anyone; the app hands a photo only to someone signed in.
3. New tabs appear: Roster, Sessions, Codes, Trips, Climbs, Notes, Ratings, Flavors, Photos.
   It also makes the **Peak Baggers photos** folder in your Drive.
   Your old tabs (List, Summary, Calc...) are not changed.

## 4. Fill in the Roster tab (one row per person)
| Column | What to put |
|---|---|
| id | A short id with no spaces, e.g. `p-mad`. **Never change it later** (every climb points to it). |
| email | The email they will sign in with. Leave blank for someone who never signs in (the baby). |
| name | First name as shown in the app. |
| trail | Leave blank. Each person fills in their own trail name in the app. |
| color | Optional, e.g. `#B3362B`. |
| team | `couple` for the two of you; blank for everyone else. |
| hiker | `Y` |
| managed_by | For the baby: your id. That lets you log his hikes. Blank for everyone else. |
| role | `owner` for you (you can fix anyone's entries); blank for everyone else. |
| finish | Blank. People can set their planned 46th peak in the app. |
| club_number | Optional 46er number if you want it shown. |
| tips | A letter for the crew member whose trail tips show on the Crew page ("Tips from" their trail name): A for the first set of tips (Y also works), B for the second (see data/tips.js). Leave empty for everyone else. |

## 5. Put the app online (deploy the web app)
1. In the Apps Script editor: Deploy > New deployment > gear icon > **Web app**.
2. Execute as: **Me**. Who has access: **Anyone**.
   "Anyone" only means anyone can *reach* the address. The code refuses everything except sign-in
   unless the request carries a valid session from someone on the Roster.
3. Press Deploy and copy the **Web app URL** (ends in `/exec`).
4. Send that URL to Claude (or put it in `js/config.js` as `API_URL`). It is not a secret, but don't post it around.

**After any change to the .gs files later:** Deploy > Manage deployments > pencil icon > Version: **New version** > Deploy.
Without this the old code keeps running.

## 6. Safety check
Pick `checkTextSafety` in the function menu and press Run. View > Logs (or Execution log) should say
`SAFE: the note stayed as text.` If it says NOT SAFE, stop and tell Claude.

## 7. Bring the old data in
Claude prepares the import rows privately (they never go in the public repo). You paste them into
Trips, Climbs, Notes and Ratings, then check the flagged rows list.

## 8. Install on each iPhone
Open the app's address in **Safari** > Share button > **Add to Home Screen**. Then sign in with your email code.
(Other browsers on iPhone cannot add it as an app.)

## 9. Real-phone test (only a human can do this)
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

## 46er patches (kept out of the public repo)
- The Crew tiles show the round 46-R patch for anyone with all 46, and the winter rocker under it for anyone with
  all 46 in winter. The pictures are never in the repo: put them in your Drive (any folder), then in the Apps Script
  editor open Project Settings > Script Properties and add `PATCH_46R` and `PATCH_WINTER`, each = that file's id
  (the long part of its Drive link). Copies are in the project files folder `patches/`.
- Each peak's own patch shows on its peak card for anyone who has bagged it (owner, Dec 11 2026). Those 46 pictures
  are in your Drive folder **ADK / Peak patches**, one file per peak named by its peak id (`marcy.webp`,
  `rocky-peak.webp`, ... as in data/peaks.js). Add the Script Property `PATCH_PEAKS_FOLDER` = that folder's id
  (the long part of its Drive link). Copies are in the project files folder `patches/peak-cutouts/`.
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
- The Customize page has two boxes, "Suggest an accessory" and "Suggest a cheat code". Each suggestion lands as a row on
  the `Suggestions` tab (who sent it, what kind, the text). The app never downloads that tab, so only you see it.
  After adding `Suggestions.gs` and the updated `Store.gs` and `Code.gs`: run `setupSheets` once (it adds the tab), then redeploy.

## Simulator developer mode (Dec 12 2026)
- "Pick your hiker" has a Developer mode section for the sheet's owner: drag accessories and cheat codes into a new
  order, change what unlocks each one, pick who signs the million dollar check and whose bike pedal is broken.
  "Save for everyone" writes one row on the `SimConfig` tab. Only a Roster row with role `owner` can save it (set that
  on your own Roster row). After adding `SimConfig.gs` and the updated `Store.gs` and `Code.gs`: run `setupSheets`
  once (it adds the tab), then redeploy.
