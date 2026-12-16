// Official website and rules page for each bonus list (owner asked, Dec 14 2026).
// Keyed by the list id in data/bonuslists.js and data/challenges.js.
// site: the group that runs the challenge (town, club, trail group). rules: a separate rules or form page,
// only when it isn't on the site page itself. A list with no entry here has no official site that
// Claude could find (Peakbagger-only lists such as the 3700-footers, or challenges known only from
// adirondack.net). Links were found Dec 14 2026 through adirondack.net's challenge pages and web search;
// many of these sites can't be opened from Claude's cloud, so a link can go stale: fix it here.
/** @type {Record<string, {site?: string, rules?: string}>} */
var BONUS_LINKS = {
  "saranac-6": { site: "https://saranaclakeny.gov/faqs/how-do-i-become-a-saranac-lake-6er" },
  "tupper-triad": { site: "https://www.tupperlake.com/tupper-lake-hiking-triad" },
  "placid-9": { site: "https://lakeplacid9er.com/" },
  "lg-12ster": { site: "http://www.lakegeorge12ster.com/" },
  "adk-29er": { site: "https://adk29er.com/" },
  "adk-29er-junior": { site: "https://adk29er.com/" },
  "fire-towers": { site: "https://members.adk.org/members/members/get-involved/adk-fire-tower-challenge.aspx",
    rules: "https://members.adk.org/common/Uploaded%20files/ADK_WebsiteFiles/Fire%20Tower%20Challenge/ADK%20Fire%20Tower%20Challenge%20Pledge.pdf" },
  "chester": { site: "https://www.townofchesterny.org/community/page/chester-challenge-brochure" },
  "brant-lake": { site: "https://www.visitlakegeorge.com/blog/post/a-hikers-guide-to-the-brant-lake-challenge/" },
  "wilmington": { site: "https://www.adkdata.com/p/challenges/register/wonders-of-wilmington" },
  "wilmington-family": { site: "https://www.adkdata.com/p/challenges/register/wonders-of-wilmington" },
  "moriah": { site: "https://www.lakechamplainregion.com/hiking/moriah-challenge" },
  "northern-pathways": { site: "https://www.champlainareatrails.com/northern-pathways-challenge/" },
  "inlet-family": { site: "https://www.inletny.com/inlet/inlet-outdoor-family-challenge" },
  "tri-lakes-369er": { site: "https://trilakestrifecta.com/" },
  "adk-gateway-8": { site: "https://adkgateway8.com/" },
  "adk-gateway-lite": { site: "https://adkgateway8.com/" },
  "great8-river": { site: "https://www.stlctrails.com/great-8-challenge" },
  "great8-nature": { site: "https://www.stlctrails.com/great-8-challenge" },
  "great8-falls": { site: "https://www.stlctrails.com/great-8-challenge" },
  "indian-lake": { site: "https://www.indian-lake.com/", rules: "https://www.indian-lake.com/files/public/Indian_Lake/HikingPatch4-3-2-1.pdf" },
  "adk-27r": { site: "https://adk27r.com/" },
  "hamilton-towers": { site: "https://adirondackexperience.com/recreation/hiking/fire-tower-hikes-challenge" },
  "hamilton-falls": { site: "https://www.adkdata.com/p/challenges/register/adirondack-experience-waterfall" },
  "fifty-falls": { site: "https://digthefalls.com/" },
  "npt": { site: "https://nptrail.org/", rules: "https://nptrail.org/npt-completion-patch/" },
  "nct-100": { site: "https://northcountrytrail.org/", rules: "https://northcountrytrail.org/hike-100-challenge/" },
  "cranberry-50": { site: "https://cranberrylake50.org/" },
  "ne8": { site: "https://northeastultra8.com/" },
  "ne8-winter": { site: "https://northeastultra8.com/" },
  "neu8": { site: "https://northeastultra8.com/" },
  "neu8-winter": { site: "https://northeastultra8.com/" },
  "sky-runner": { site: "https://northeastultra8.com/" },
  "sky-runner-winter": { site: "https://northeastultra8.com/" }
};
