// CONFIG: the one setting you change after deploying the Apps Script.
// Paste the web app address from Deploy > Manage deployments (it ends in /exec).
// Left empty, the app runs in DEMO mode with made-up hikers (nothing is saved to the sheet).
// This address is not a secret: the server only answers people who signed in with a code.
var PB_CONFIG = {
  API_URL: "",
  TEAM_NAME: "The couple",
  // The look everyone gets in the real app (the skin picker is only reachable at #skins in DEMO mode; the LOOK button was removed Dec 8 2026).
  // One of: juice, trailhead, topo, poster, notebook, night, lodge, marker
  SKIN: "juice"
};
