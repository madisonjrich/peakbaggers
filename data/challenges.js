// @ts-check
// MORE BONUS LISTS: hiking challenges that aren't Peakbagger lists (owner, Dec 12 2026: town challenges, waterfall and
// fire tower challenges, long trails, Cranberry Lake 50, Northeast Ultra 8). Public reference data only.
// Added after the Peakbagger lists in data/bonuslists.js, same shape (see BonusList in types/model.d.ts).
// A stop that is also on a Peakbagger list uses Peakbagger's name and elevation, so one tick counts on both lists
// (Snowy Mountain, Swede Mountain...). Other stops: the challenge's own name; elevation from its source, or 0 when
// it isn't a summit or no source gives one (no elevation is shown then).
// Tags: "bonus" = an optional extra that doesn't count; "1".."4" = waterfall points. Fourth value = small line under the name.
// Sources read Dec 12 2026 (adirondack.net pages unless noted). Not checked against the organisers' own sites (North East Ultra 8 was, Dec 12, via the owner's laptop),
// which this app's server can't reach: cranberrylake50.org, adkdata.com, the Hamilton County brochures.
BONUS_LISTS.push(
  // ---- Town challenges ----
  { id: "chester", name: "Chester Challenge", set: "Town challenges", count: "some", need: 6,
    src: "https://www.adirondack.net/hiking/challenges/chester-challenge/", srcName: "adirondack.net",
    rule: "Any 6 of the 11 trails. Winter (Dec 20 to Mar 20) earns a special patch.", peaks: [
      ["Stewart Mountain", 0, "", "Chester"], ["Cougar Hill, short trail", 0, "", "Cougar Nature Trails"],
      ["Cougar Hill, long trail", 0, "", "Cougar Nature Trails"], ["Palmer Pond Trail", 0],
      ["Chester Creek Trails, short", 0], ["Chester Creek Trails, long", 0], ["Kipp Mountain", 0, "", "Chester"],
      ["Meade and Beckman Mountains", 0], ["Dynamite Hill and Caroline M. Fish Memorial Trails", 0],
      ["Green Hill", 0, "", "Stone Bridge and Caves, Pottersville"], ["Catamount Mountain", 0, "", "Stone Bridge and Caves, Pottersville"]] },
  // Tri-Lakes TRIFECTA (owner sent trilakestrifecta.com, Dec 16 2026; read that day): all 18 peaks of the Tupper Lake
  // Triad, Saranac Lake 6 and Lake Placid 9er together ("3-6-9er"). Same peaks as those three lists (copied from them,
  // so one tick counts on all). The site keeps summer and winter finishers; this list doesn't split them.
  { id: "tri-lakes-369er", name: "Tri-Lakes Trifecta (3-6-9er)", set: "Town challenges", count: "all",
    src: "https://trilakestrifecta.com/", srcName: "trilakestrifecta.com",
    rule: "All 3 Tupper Lake, 6 Saranac Lake and 9 Lake Placid peaks.",
    peaks: ["tupper-triad", "saranac-6", "placid-9"].reduce(function (all, id) {
      var l = BONUS_LISTS.filter(function (x) { return x.id === id; })[0];
      return all.concat(l.peaks.map(function (p) { return /** @type {BonusPeak} */ ([p[0], p[1], "", l.name]); }));
    }, /** @type {BonusPeak[]} */ ([])) },
  { id: "brant-lake", name: "Brant Lake Challenge", set: "Town challenges", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/brant-lake-challenge/", srcName: "adirondack.net", peaks: [
      ["Bartonville Mountain", 1388], ["Fox Hill", 1505], ["Swede Mountain", 1914.4], ["Pharaoh Mountain", 2558.0]] },
  { id: "wilmington", name: "Wonders of Wilmington", set: "Town challenges", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/wonders-of-wilmington/", srcName: "adirondack.net",
    rule: "The 6 hiking trails. Whiteface summit is an optional bonus.", peaks: [
      ["Stag Brook Falls", 0], ["Cooper Kiln Pond", 0], ["Flume Knob", 0], ["Jay Mountain", 0, "", "Wilmington hike"],
      ["Marble Mountain", 0], ["Owens, Copperas and Winch Ponds", 0], ["Whiteface Mountain", 4862.0, "bonus"]] },
  { id: "moriah", name: "Moriah Challenge", set: "Town challenges", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/moriah-challenge/", srcName: "adirondack.net",
    rule: "Hikes done on or after May 1, 2017.", peaks: [
      ["Belfry Mountain", 1866.5], ["Big Hollow / Coot Hill Trail", 0], ["Cheney Mountain Trail", 0], ["Crowfoot Pond Trail", 0]] },
  { id: "fulton-chain", name: "Fulton Chain Trifecta", set: "Town challenges", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/fulton-chain-trifecta/", srcName: "adirondack.net",
    rule: "Winter (Dec 21 to Mar 20) earns a special patch.", peaks: [
      ["Black Bear Mountain", 2449.8], ["Rocky Mountain", 2221.6], ["Bald Mountain", 2351.7]] },

  { id: "wilmington-family", name: "Wonders of Wilmington Family Fun", set: "Town challenges", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/wonders-of-wilmington/", srcName: "adirondack.net",
    rule: "The 6 family hikes. Whiteface is an optional bonus.", peaks: [
      ["Connery Pond", 0], ["Monument Falls (Millbrook Falls)", 0, "", "Lake Placid (Essex County)"], ["Lake Stevens Trail", 0],
      ["Silver Lake Bog and Bluffs", 0], ["Nature Walk at Wilmington Beach", 0], ["Cobble Lookout", 0], ["Whiteface Mountain", 4862.0, "bonus"]] },
  { id: "northern-pathways", name: "Northern Pathways Challenge", set: "Town challenges", count: "some", need: 3,
    src: "https://www.adirondack.net/hiking/challenges/northern-pathways-challenge/", srcName: "adirondack.net",
    rule: "Any 3 of the 5 Clinton County trails (Champlain Area Trails).", peaks: [
      ["Mud Pond Road / Old Military Road Trail", 0, "", "Peru"], ["Ausable Marsh Trail", 0, "", "Peru"],
      ["Lyon Mountain", 3832.7, "", "Fire tower"], ["Little Ausable River Trail", 0, "", "Peru"], ["Point au Roche Long Point Trail", 0, "", "Plattsburgh"]] },
  { id: "inlet-family", name: "Inlet Outdoor Family Challenge", set: "Town challenges", count: "some", need: 12,
    src: "https://www.adirondack.net/hiking/challenges/inlet-outdoor-family-challenge/", srcName: "adirondack.net",
    rule: "Hike, bike or paddle any 12 of the 17, on or after October 3, 2015.", peaks: [
      ["Bald Mountain", 2351.7, "", "Rondaxe"], ["Bubb Lake and Sis Lake", 0], ["Cascade Lake", 0], ["Moss Lake", 0], ["West Pond Falls", 0],
      ["Ferd's Bog", 0], ["Shallow Lake", 0], ["Rocky Mountain", 2221.6], ["Black Bear Mountain", 2449.8], ["Limekiln Lake", 0, "", "Paddle"],
      ["Old Dam Nature Trail", 0], ["Mitchell Ponds", 0], ["Beaver Lake", 0], ["Cathedral Pines", 0], ["Bug Lake", 0],
      ["Fulton Chain of Lakes", 0, "", "Paddle any one"], ["T.O.B.I.E. Trail", 0]] },
  gateway("adk-gateway-8", "ADK Gateway 8", 8, "Any 8 of the hikes, bike rides and paddles (patch and sticker)."),
  gateway("adk-gateway-lite", "ADK Gateway 8 Lite", 4, "Any 4 of the hikes, bike rides and paddles (sticker)."),
  { id: "great8-river", name: "Great 8: Riverside Run", set: "Town challenges", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/great-8-challenge/", srcName: "adirondack.net",
    rule: "St. Lawrence County trails, mostly outside the Park.", peaks: [
      ["Copper Rock Falls", 0, "", "Clare (St. Lawrence County)"], ["Crooked Creek Preserve MacSherry Trail", 0], ["Maple City Trail", 0], ["Moore Trail", 0],
      ["Red Sandstone Trail", 0], ["Richards Landing Dike Trail", 0], ["Southville State Forest Trail", 0], ["Stone Valley Trail", 0]] },
  { id: "great8-nature", name: "Great 8: Nature Nuts", set: "Town challenges", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/great-8-challenge/", srcName: "adirondack.net",
    rule: "St. Lawrence County trails, mostly outside the Park.", peaks: [
      ["Abbe Picquet Trail", 0], ["Edwards Nature Trail", 0], ["Indian Creek Nature Trail", 0], ["Lost Pond Trail", 0], ["Munter Trail", 0],
      ["Nicandri Nature Center, Robert Moses State Park", 0], ["Red Barn Preserve", 0], ["Wilson Hill WMA Nature Trails", 0]] },
  { id: "great8-falls", name: "Great 8: Waterfall Crawl", set: "Town challenges", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/great-8-challenge/", srcName: "adirondack.net",
    rule: "St. Lawrence County falls. Falls also on the Fifty Falls list share its tick.", peaks: [
      ["Basford Falls", 0, "", "Clare (St. Lawrence County)"], ["Greenwood Creek State Forest", 0], ["Harpers Falls (Harper Falls)", 0, "", "Clare (St. Lawrence County)"],
      ["Hart's Falls Preserve", 0], ["Heritage Park Trail", 0], ["Lampson Falls", 0, "", "Clare (St. Lawrence County)"],
      ["Rainbow Falls (Large Marge)", 0, "", "Degrasse (St. Lawrence County)"], ["Sinclair Falls", 0, "", "Degrasse (St. Lawrence County)"]] },

  // Indian Lake 4-3-2-1 (owner typed the options, Dec 12 2026; adirondack.net only says "10 hikes of various
  // difficulty" from the chamber's map). Tag = tier. Peaks on Peakbagger lists use those keys; Watch Hill and
  // Castle Rock don't, because there are several of each and the match isn't certain.
  { id: "indian-lake", name: "Indian Lake 4-3-2-1", set: "Town challenges", count: "tiers",
    src: "https://www.adirondack.net/hiking/challenges/indian-lake-4-3-2-1/", srcName: "adirondack.net",
    rule: "10 hikes: 4 easy, 3 moderate, 2 difficult and 1 signature peak. The signature peak you don't use can count as a difficult one. Options from the owner's list.", peaks: [
      ["Sawyer Mountain", 2618.6, "4", "About 2 mi"], ["Watch Hill", 0, "4", "Jessup River Wild Forest, about 3.5 mi"],
      ["Castle Rock", 0, "4", "Blue Mountain Lake, about 2.8 mi"], ["Chimney Mountain", 2708.2, "4", "About 2.5 mi"],
      ["John Pond, Bullhead Pond, Rock Lake or Tirrell Pond", 0, "4"],
      ["OK Slip Falls", 0, "3", "Indian Lake, about 6.2 mi"], ["Peaked Mountain", 2923.5, "3", "Siamese Ponds, about 6.8 mi"],
      ["Pillsbury Mountain", 3606.5, "3", "Fire tower, about 3.2 mi"], ["Moxham Mountain", 2460.7, "3", "Minerva, about 5.5 mi"],
      ["Vanderwhacker Mountain", 3388.7, "3", "Fire tower, about 6.1 mi"],
      ["Wakely Mountain", 3765.0, "2", "Fire tower, about 6.4 mi"], ["Owls Head Mountain", 2781.0, "2", "Fire tower, Long Lake, about 6.3 mi"],
      ["Mount Adams", 3536.0, "2", "Fire tower, Newcomb, about 4.9 mi"],
      ["Snowy Mountain", 3900.0, "1", "Fire tower, about 7.6 mi"], ["Blue Mountain", 3762.4, "1", "Fire tower, about 4 to 5.5 mi"]] },

  // ---- Fire towers and waterfalls ----
  { id: "hamilton-towers", name: "Hamilton County Fire Tower Challenge", set: "Fire towers and waterfalls", count: "all",
    src: "https://adirondackexperience.com/recreation/hiking/fire-tower-hikes-challenge", srcName: "adirondackexperience.com",
    // Buck Mountain (Long Lake) added: adirondackexperience.com lists 7 towers (checked Dec 12 2026; the owner remembered 7).
    rule: "The 7 mountains. The museum's Whiteface tower is an optional bonus. Climbing the towers isn't required.", peaks: [
      ["Snowy Mountain", 3900.0], ["Wakely Mountain", 3765.0], ["Blue Mountain", 3762.4], ["Pillsbury Mountain", 3606.5],
      ["Owls Head Mountain", 2781.0], ["Buck Mountain", 0, "", "Long Lake"], ["Makomis Mountain", 0],
      ["Adirondack Experience museum tower", 0, "bonus", "Blue Mountain Lake (the old Whiteface tower)"]] },
  { id: "adk-27r", name: "ADK 27r Adirondack Fire Towers", set: "Fire towers and waterfalls", count: "all",
    src: "https://adk27r.com/", srcName: "adk27r.com",
    // Read on adk27r.com Dec 15 2026 (owner sent the link): the same 27 Adirondack towers as the ADK Fire Tower Challenge,
    // so Peakbagger names/elevations from that list are used and one tick counts on both.
    rule: "All 27 Adirondack fire tower mountains.", peaks: [
      ["Azure Mountain", 2516.1], ["Bald Mountain", 2351.7, "", "Rondaxe"], ["Belfry Mountain", 1866.5], ["Black Mountain", 2659.0],
      ["Blue Mountain", 3762.4], ["Buck Mountain", 2424.3], ["Cathedral Rock", 1727.4], ["Goodnow Mountain", 2701.6],
      ["Gore Mountain", 3589.7], ["Hadley Mountain", 2682.0], ["Hurricane Mountain", 3696.9], ["Kane Mountain", 2167.3],
      ["Loon Lake Mountain", 3337.1], ["Lyon Mountain", 3832.7], ["Mount Adams", 3536.0], ["Arab Mountain", 2550.1],
      ["Owls Head Mountain", 2781.0], ["Pillsbury Mountain", 3606.5], ["Poke-O-Moonshine Mountain", 2178.6], ["Snowy Mountain", 3900.0],
      ["Spruce Mountain", 2010.3], ["Stillwater Mountain", 2259.6], ["Saint Regis Mountain", 2880.1], ["Swede Mountain", 1914.4],
      ["Vanderwhacker Mountain", 3388.7], ["Wakely Mountain", 3765.0], ["Woodhull Mountain", 2353.4]] },
  { id: "hamilton-falls", name: "Hamilton County Waterfall Challenge", set: "Fire towers and waterfalls", count: "points", need: 12,
    src: "https://www.adirondack.net/hiking/challenges/waterfall/", srcName: "adirondack.net",
    rule: "12 points from any of the 19 falls: easy 1, easy to moderate 2, moderate 3, difficult 4.", peaks: [
      ["Austin Falls", 0, "1", "Wells"], ["Bray House Falls", 0, "1", "Arietta"], ["Buttermilk Falls", 0, "1", "Long Lake"],
      ["Christine Falls", 0, "1", "Speculator"], ["Death Falls", 0, "1", "Raquette Lake"], ["East Jimmy Creek Falls", 0, "1", "Wells"],
      ["Griffin Falls", 0, "1", "Wells"], ["Squaw Brook Falls", 0, "1", "Indian Lake"], ["Whiskey Brook Falls", 0, "1", "Speculator"],
      ["Auger Falls", 0, "2", "Wells"], ["Buckhorn Lake Outlet", 0, "2", "Arietta"], ["Limekiln Falls", 0, "2", "Inlet"],
      ["Tenant Creek Falls", 0, "2", "Hope"], ["Cascade Falls", 0, "3", "Inlet"], ["West Stony Creek Falls", 0, "3", "Benson"],
      ["Dug Mountain Brook Falls", 0, "4", "Speculator"], ["Groff Creek Falls", 0, "4", "Hope"], ["OK Slip Falls", 0, "4", "Indian Lake"],
      ["West Branch Sacandaga and Cold Brook Falls", 0, "4", "Wells"]] },

  { id: "fifty-falls", name: "Adirondack Fifty Falls", set: "Fire towers and waterfalls", count: "some", need: 50,
    // The list as the owner typed it in the app thread, Dec 12 2026 (67 falls). Rule "any 50" is Claude's reading, unconfirmed.
    srcName: "the owner's list",
    rule: "Any 50 of the 67 falls.", peaks: [
      ["Alice Falls (Little Falls)", 0, "", "Keeseville (Essex/Clinton County)"], ["Allen Falls", 0, "", "Parishville (St. Lawrence County)"],
      ["Anderson Falls", 0, "", "Keeseville (Essex/Clinton County)"], ["Augar Falls, Upper (Auger Falls)", 0, "", "Wells (Hamilton County)"],
      ["Ausable Chasm Rainbow Falls (Adgate Falls, Birmingham Falls, Anderson Falls)", 0, "", "Ausable Chasm (Clinton/Essex County)"], ["Austin Falls", 0, "", "Wells (Hamilton County)"],
      ["Basford Falls", 0, "", "Clare (St. Lawrence County)"], ["Beecher Creek Falls", 0, "", "Edinburg (Saratoga County)"],
      ["Blue Ridge Falls", 0, "", "North Hudson (Essex County)"], ["Blueberry Falls (Blueberry Mountain Falls)", 0, "", "Keene Valley (Essex County)"],
      ["Bog River Falls (Upper, Lower)", 0, "", "Tupper Lake (St. Lawrence County)"], ["Bulkhead Falls", 0, "", "Russell (St. Lawrence County)"],
      ["Buttermilk Falls", 0, "", "Deerland / Long Lake (Hamilton County)"], ["Carillon, Falls of", 0, "", "Ticonderoga (Essex County)"],
      ["Cascade Lake and Falls", 0, "", "Eagle Bay (Hamilton County)"], ["Christine Falls", 0, "", "Wells (Hamilton County)"],
      ["Copper Rock Falls", 0, "", "Clare (St. Lawrence County)"], ["Death Brook Falls (Death Falls, Secret Falls)", 0, "", "Raquette Lake (Hamilton County)"],
      ["Deer Brook Falls", 0, "", "Keene Valley (Essex County)"], ["Dug Mountain Brook Falls", 0, "", "Adirondack Park"],
      ["Dunkley Falls", 0, "", "Weavertown (Warren County)"], ["Flume Falls #2 \u2013 Split Rock (Wilmington Flume)", 0, "", "Wilmington (Essex County)"],
      ["Flume Falls #3 \u2013 Demon Falls (Wilmington Flume, Flume Pool Falls)", 0, "", "Wilmington (Essex County)"], ["Gleasmans Falls", 0, "", "Watson (Lewis County)"],
      ["Griffen Falls (Griffin Falls)", 0, "", "Wells (Hamilton County)"], ["Hanging Spear Falls", 0, "", "Newcomb (Essex County)"],
      ["Harpers Falls (Harper Falls)", 0, "", "Clare (St. Lawrence County)"], ["High Falls Dam, Saranac River", 0, "", "Adirondack Park"],
      ["High Falls, Oswegatchie", 0, "", "Adirondack Park"], ["Jamestown Falls", 0, "", "Sevey Corners (St. Lawrence County)"],
      ["Jay Falls", 0, "", "Jay (Essex County)"], ["Jimmy Creek Falls, East (East Jimmy Creek Falls)", 0, "", "Wells (Hamilton County)"],
      ["LaChute Falls, Upper", 0, "", "Ticonderoga (Essex County)"], ["Lampson Falls", 0, "", "Clare (St. Lawrence County)"],
      ["Mill Brook Falls", 0, "", "Hague (Warren County)"], ["Mill Park Falls (Falls at Mill Park)", 0, "", "Lake Luzerne (Warren County)"],
      ["Monument Falls (Millbrook Falls)", 0, "", "Lake Placid (Essex County)"], ["Mossy Cascade Falls", 0, "", "Keene Valley (Essex County)"],
      ["Natural Stone Bridge and Caves \u2013 Noisey Cave Falls", 0, "", "Pottersville (Warren County)"], ["Natural Stone Bridge and Caves \u2013 Sawmill Falls", 0, "", "Pottersville (Warren County)"],
      ["Northwest Bay Brook Falls, Lower", 0, "", "North Bolton (Warren County)"], ["Northwest Bay Brook Falls, Upper", 0, "", "North Bolton (Warren County)"],
      ["Ok Slip Falls", 0, "", "Indian Lake (Hamilton County)"], ["Opalescent Falls", 0, "", "Newcomb (Essex County)"],
      ["Oregon Trail Falls", 0, "", "Thurman (Warren County)"], ["Potholers Falls (Bray House Falls)", 0, "", "Stratford (Hamilton County)"],
      ["Racquette Falls", 0, "", "Harrietstown (Franklin County)"], ["Rainbow Falls (Large Marge)", 0, "", "Degrasse (St. Lawrence County)"],
      ["Rice's Falls", 0, "", "Elizabethtown (Essex County)"], ["Rockwell Falls", 0, "", "Luzerne (Warren County)"],
      ["Rocky Falls", 0, "", "North Elba (Essex County)"], ["Shanty Brook Falls", 0, "", "Adirondack Park"],
      ["Shelving Rock Falls", 0, "", "Fort Ann (Washington County)"], ["Shingle Mill Falls", 0, "", "Paul Smiths (Franklin County)"],
      ["Sinclair Falls", 0, "", "Degrasse (St. Lawrence County)"], ["Split Rock Falls", 0, "", "New Russia (Essex County)"],
      ["Stag Brook Falls #01", 0, "", "Wilmington (Essex County)"], ["Stag Brook #11 Block Cascade", 0, "", "Wilmington (Essex County)"],
      ["Tenant Creek Falls (Hope Falls)", 0, "", "Wilcox Lake Wild Forest (Hamilton County)"], ["Twin Falls", 0, "", "St. Huberts (Essex County)"],
      ["Twin Falls, Grasse River", 0, "", "Clare (St. Lawrence County)"], ["Wadhams Falls", 0, "", "Wadhams (Essex County)"],
      ["Wanika Falls", 0, "", "Lake Placid (Essex County)"], ["West Stony Creek Falls", 0, "", "Benson (Hamilton County)"],
      ["Whisky Brook Falls", 0, "", "Lake Pleasant (Hamilton County)"], ["Whiteface Brook Falls", 0, "", "Lake Placid (Essex County)"],
      ["Wilmington Notch Falls", 0, "", "Wilmington (Essex County)"]]},

  // ---- Long trails ----
  { id: "npt", name: "Northville-Placid Trail", set: "Long trails", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/northville-placid-trail/", srcName: "adirondack.net",
    rule: "All 10 sections, end to end or one at a time. About 136 miles.", peaks: [
      ["Section 1: Northville to Benson", 0, "", "12.3 mi"], ["Section 2: Benson to Whitehouse", 0, "", "21.5 to 21.8 mi"],
      ["Section 3: Whitehouse to Piseco", 0, "", "8.4 to 9.2 mi"], ["Section 4: Piseco to West Canada Lakes", 0, "", "15 to 17.6 mi"],
      ["Section 5: West Canada Lakes to Wakely Dam", 0, "", "16.2 to 16.7 mi"], ["Section 6: Wakely Dam to Lake Durant", 0, "", "12.2 to 12.3 mi"],
      ["Section 7: Lake Durant to Long Lake", 0, "", "13.9 to 14 mi"], ["Section 8: Long Lake to Shattuck Clearing", 0, "", "12.5 mi"],
      ["Section 9: Shattuck Clearing to Duck Hole", 0, "", "11.6 to 11.8 mi"], ["Section 10: Duck Hole to Lake Placid", 0, "", "13.7 mi"]] },
  { id: "trans-adk", name: "Trans Adirondack Route (Blue Line to Blue Line)", set: "Long trails", count: "all",
    src: "https://thetrek.co/trans-adirondack-route-240-mile-walk-new-yorks-wild-side/", srcName: "The Trek",
    rule: "Erik Schlimmer's route across the Park, from its northern Blue Line to its southern one, in 7 sections (owner's list, Dec 12 2026).", peaks: [
      ["1. Far North", 0, "", "About 43 mi"], ["2. Northern Mountains", 0, "", "About 28 mi"], ["3. High Peaks", 0, "", "About 31 mi"],
      ["4. Cold River Country", 0, "", "About 40 mi"], ["5. Lake Country", 0, "", "About 24 mi"], ["6. Big Wilderness", 0, "", "About 31 mi"],
      ["7. Foothills", 0, "", "About 42 mi"]] },
  // NCT Hike 100 (owner, Dec 12 2026: "just add NCT 100 without stops"): one tick. Rule from a web search, not the trail's own site.
  { id: "nct-100", name: "North Country Trail Hike 100", set: "Long trails", count: "all",
    src: "https://northcountrytrail.org/", srcName: "northcountrytrail.org",
    rule: "100 miles on the North Country Trail on foot in one calendar year. A new patch each year.", peaks: [
      ["Hiked 100 miles this year", 0]] },
  { id: "cranberry-50", name: "Cranberry Lake 50", set: "Long trails", count: "all",
    src: "https://www.adirondack.net/hiking/challenges/cranberry-lake-50/", srcName: "adirondack.net",
    rule: "The 50-mile loop around Cranberry Lake, in as many trips as you like.", peaks: [
      ["Burntbridge Pond Trail", 0], ["Dog Pond Loop Trail", 0], ["Otter Brook Trail", 0], ["South Bay Trail", 0],
      ["Six Mile Creek Trail", 0], ["Olmstead Pond Trail", 0], ["Cowhorn Junction Trail", 0], ["High Falls Loop Trail", 0],
      ["Wanakena Trail", 0], ["Peavine Swamp Trail", 0]] },
  // North East Ultra 8 (official site, read Dec 12 2026 via the owner's laptop): the same 8 hikes in three versions,
  // each with a Green patch (all 8) and a Gold patch (all 8 again in winter, Dec 21 to Mar 21). Owner chose one
  // checklist per version, winter ones too (Dec 12 2026); `own` keeps each list's ticks apart.
  neu8List("ne8", "North East 8", "All 8 at any pace, no time limit (Green patch)."),
  neu8List("ne8-winter", "North East 8, winter", "All 8 again between Dec 21 and Mar 21: with the North East 8, earns the Gold patch."),
  neu8List("neu8", "North East Ultra 8", "Each hike in under 24 hours (Green patch)."),
  neu8List("neu8-winter", "North East Ultra 8, winter", "Each in under 24 hours, between Dec 21 and Mar 21: with the summer round, earns the Gold patch."),
  neu8List("sky-runner", "NEU8 Sky Runner", "Each run under the cut-off time set on the site, with GPS proof (Green patch)."),
  neu8List("sky-runner-winter", "NEU8 Sky Runner, winter", "Each under its cut-off, between Dec 21 and Mar 21: with the summer round, earns the Gold patch.")
);

/** One North East Ultra 8 version: the official 8 hikes, hardest first (as the site lists them).
 * @param {string} id @param {string} name @param {string} rule @returns {BonusList} */
function neu8List(id, name, rule) {
  return { id: id, name: name, set: "North East Ultra 8", count: "all", own: true, rule: rule,
    src: "https://northeastultra8.com/the-hikes", srcName: "northeastultra8.com", peaks: [
      ["Mahoosuc Traverse", 0, "", "Maine and New Hampshire"], ["Cranberry 50", 0, "", "New York"],
      ["Pemi Loop", 0, "", "New Hampshire"], ["Taconic Crest Traverse", 0, "", "New York, Massachusetts, Vermont"],
      ["Saranac 6", 0, "", "New York"], ["Presidential Traverse", 0, "", "New Hampshire"],
      ["Great Range Traverse", 0, "", "New York"], ["Devils Path", 0, "", "New York"]] };
}

/** ADK Gateway 8 (Corinth area): 10 hikes, 4 bike rides, 4 paddles; the full and Lite versions share ticks.
 * Checked on adkgateway8.com Dec 16 2026: Lake Bonita Loop is a Lite-only hike; finishers of the full 8 get a patch,
 * Lite finishers a sticker.
 * @param {string} id @param {string} name @param {number} need @param {string} rule @returns {BonusList} */
function gateway(id, name, need, rule) {
  var lite = id === "adk-gateway-lite";
  return { id: id, name: name, set: "Town challenges", count: "some", need: need, rule: rule,
    src: "https://adkgateway8.com/hikes/", srcName: "adkgateway8.com", peaks: [
      ["Hadley Mountain", 2682.0], ["Lake Bonita to Lake Ann Loop", 0], ...(lite ? [/** @type {BonusPeak} */ (["Lake Bonita Loop", 0, "", "Lite only, 1.7 mi"])] : []), ["Spruce Mountain", 2010.3], ["Potash Mountain Trail", 0],
      ["Redmond's Overlook Trail", 0], ["Baker Trail to Old Moreau Overlook Trail", 0], ["Bear Slides (Buttermilk Falls)", 0],
      ["Stonewall Trail", 0], ["Dean Farm Heritage Trails", 0], ["Western Ridge Trail", 0],
      ["Corinth Beach and back", 0, "", "Bike ride, 19.9 mi"], ["In and around Northumberland", 0, "", "Bike ride, 19.1 mi"],
      ["Lake Luzerne to Bear Slides trailhead", 0, "", "Bike ride, 16.3 mi"], ["Stony Creek to Harrisburg Lake", 0, "", "Bike ride, 21.3 mi"],
      ["Hudson River", 0, "", "Paddle, 5.5 mi"], ["Harrisburg Lake", 0, "", "Paddle, 6.3 mi"],
      ["Stewarts Bridge Reservoir", 0, "", "Paddle, 9.6 mi"], ["Lens Lake", 0, "", "Paddle, 3.9 mi"]] };
}
