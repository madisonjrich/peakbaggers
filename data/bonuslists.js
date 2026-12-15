// @ts-check
// BONUS LISTS: peak lists beyond the 46, for the checklists on a hiker's Peaks page (owner, Dec 11 2026).
// Public reference data only (no personal data). Copied from Peakbagger.com list pages printed by the owner on
// Dec 11 2026 (https://www.peakbagger.com/list.aspx?lid=<lid>): each peak's name and elevation in feet, in the
// list's own order (Peakbagger's rank). Peakbagger names and elevations, not the challenges' own sites.
// A peak's key (BonusLists.key) is its name + rounded elevation, so the same peak on several lists is ticked once.
// Extra third value: "alt" = an alternate peak (29er lists), "C" = a Catskill tower (Fire Tower Challenge),
// or the county (NY County High Points).
// Rules (count): "all" = every peak; "29er" = 29 peaks, alternates may stand in for main peaks (29er rules as
// described on peakery.com and adirondack.net; the Junior list is assumed to work the same way, unchecked);
// "tower" = 18 of the 27 Adirondack towers + all 5 Catskill towers (adk.org/fire-tower-challenge, read Dec 11 2026).
// Lists skipped on purpose: Adirondack 46ers (the app's own 46) and the Former Lake George 12ster (Peakbagger keeps it
// for history only; its Erebus and Thomas summits "should not be visited").
/** @type {BonusList[]} */
var BONUS_LISTS = [
  { id: "saranac-6", name: "Saranac Lake 6", lid: 5123, count: "all", peaks: [
    ["McKenzie Mountain", 3861.1], ["Ampersand Mountain", 3352.2], ["Scarface Mountain", 3072.3], ["Haystack Mountain", 2880.2],
    ["Saint Regis Mountain", 2880.1], ["Baker Mountain", 2459.0]] },
  { id: "tupper-triad", name: "Tupper Lake Triad", lid: 5124, count: "all", peaks: [
    ["Arab Mountain", 2550.1], ["Coney Mountain", 2301.5], ["Goodman Mountain", 2189.9]] },
  { id: "placid-9", name: "Lake Placid 9er", lid: 5127, count: "all", peaks: [
    ["Hurricane Mountain", 3696.9], ["Pitchoff Mountain", 3505.3], ["Catamount Mountain", 3169.8], ["Mount Van Hoevenberg", 2937.0],
    ["Mount Jo", 2876.9], ["Big Crow Mountain", 2829.6], ["Bear Den Mountain", 2694.0], ["Baxter Mountain", 2443.9],
    ["Cobble Hill", 2340.8]] },
  { id: "lg-12ster", name: "Lake George 12ster", lid: 51251, count: "all", peaks: [
    ["Black Mountain", 2659.0], ["Buck Mountain", 2333.8], ["Fivemile Mountain", 2254.5], ["Erebus Mountain - Northwest Slope", 2252.0],
    ["Huckleberry Mountain", 2242.4], ["Sleeping Beauty Lookout", 2242.0], ["Brown Mountain", 1987.2], ["Cat Mountain", 1955.0],
    ["Thomas Mountain - Cabin Site", 1904.0], ["Fifth Peak", 1813.9], ["French Point Mountain", 1756.0], ["First Peak", 1593.2]] },
  { id: "adk-blue", name: "Adirondack Blue Challenge", lid: 51282, count: "all", peaks: [
    ["Lyon Mountain", 3832.7], ["Hurricane Mountain", 3696.9], ["Jay Mountains", 3612.8], ["Ampersand Mountain", 3352.2],
    ["Loon Lake Mountain", 3337.1], ["Catamount Mountain", 3169.8], ["Saint Regis Mountain", 2880.1], ["Azure Mountain", 2516.1],
    ["Silver Lake Mountain", 2380.2], ["Poke-O-Moonshine Mountain", 2178.6]] },
  { id: "adk-9", name: "ADK-9 Challenge", lid: 5129, count: "all", peaks: [
    ["Jay Mountains", 3612.8], ["Mount Van Hoevenberg", 2937.0], ["Castle Rock", 2475.1], ["Moxham Mountain", 2460.7],
    ["Baxter Mountain", 2443.9], ["Silver Lake Mountain", 2380.2], ["Buck Mountain", 2333.8], ["Floodwood Mountain", 2317.4],
    ["Bartonville Mountain", 1397.9]] },
  { id: "adk-29er", name: "Adirondack 29er", lid: 5128, count: "29er", peaks: [
    ["Wright Peak", 4581.6], ["Snowy Mountain", 3900.0], ["Lyon Mountain", 3832.7], ["Wakely Mountain", 3765.0],
    ["Blue Mountain", 3762.4], ["Hurricane Mountain", 3696.9], ["Jay Mountains", 3612.8], ["Noonmark Mountain", 3557.9],
    ["Mount Adams", 3536.0], ["Pitchoff Mountain", 3505.3], ["Vanderwhacker Mountain", 3388.7], ["Ampersand Mountain", 3352.2],
    ["Loon Lake Mountain", 3337.1, "alt"], ["Crane Mountain", 3249.2], ["Hopkins Mountain", 3182.7, "alt"], ["Catamount Mountain", 3169.8],
    ["Round Mountain", 3116.7, "alt"], ["Bald Peak", 3063.3], ["First Brother", 2986.0], ["Peaked Mountain", 2923.5],
    ["Blueberry Mountain", 2920.0, "alt"], ["Saint Regis Mountain", 2880.1, "alt"], ["Rooster Comb", 2786.0, "alt"], ["Owls Head Mountain", 2781.0],
    ["Nubble", 2779.7], ["Indian Head", 2716.5], ["Chimney Mountain", 2708.2, "alt"], ["Goodnow Mountain", 2701.6, "alt"],
    ["Hadley Mountain", 2682.0], ["Black Mountain", 2659.0], ["Pharaoh Mountain", 2558.0], ["Owls Head Lookout", 2545.9, "alt"],
    ["Moxham Mountain", 2460.7], ["Flume Knob", 2434.0, "alt"], ["Snow Mountain", 2382.4, "alt"], ["Buck Mountain", 2333.8],
    ["Treadway Mountain", 2262.6], ["Fivemile Mountain", 2254.5], ["Poke-O-Moonshine Mountain", 2178.6], ["Cat Mountain", 1955.0]] },
  // Alternates checked on adk29er.com Dec 15 2026: the official list has "Cathedral Rocks" (1,736 ft, its own figure)
  // where Peakbagger had "Bear Run"; the official list wins.
  { id: "adk-29er-junior", name: "Adirondack 29er Junior", lid: 51281, count: "29er", peaks: [
    ["Balanced Boulders", 2986.0], ["Mount Van Hoevenberg", 2937.0, "alt"], ["Mount Jo", 2876.9], ["Big Crow Mountain", 2829.6],
    ["Sawyer Mountain", 2618.6], ["Arab Mountain", 2550.1], ["Azure Mountain", 2516.1], ["Castle Rock", 2475.1],
    ["Baker Mountain", 2459.0], ["Black Bear Mountain", 2449.8], ["Baxter Mountain", 2443.9], ["Panther Mountain - Echo Cliff", 2421.0],
    ["Silver Lake Mountain", 2380.2], ["Bald Mountain", 2351.7], ["Sleeping Beauty High Point", 2341.6], ["Cobble Hill", 2340.8],
    ["Good Luck Mountain", 2337.7], ["Coney Mountain", 2301.5], ["Stillwater Mountain", 2259.6], ["Panther Mountain", 2236.7],
    ["Rocky Mountain", 2221.6], ["Goodman Mountain", 2189.9], ["Bear Mountain", 2187.7, "alt"],
    ["Owls Head", 2169.6], ["Kane Mountain", 2167.3], ["Watch Hill", 2161.5], ["Blueberry Cobbles", 2075.7, "alt"],
    ["Thomas Mountain", 2016.3], ["Belfry Mountain", 1866.5, "alt"], ["Cathedral Rocks", 1736.0, "alt"], ["Cathedral Rock", 1727.4, "alt"], ["Severance Hill", 1647.6],
    ["Kipp Mountain", 1617.2, "alt"], ["Hackensack Mountain", 1361.3, "alt"], ["The Pinnacle", 1338.4, "alt"], ["Stewart Mountain", 1237.9, "alt"],
    ["Spring Overlook", 1158.0], ["Shelving Rock Mountain", 1134.9], ["Coot Hill", 1097.8, "alt"], ["Pilot Knob Ridge", 1000.0]] },
  { id: "fire-towers", name: "Fire Tower Challenge", lid: 5122, count: "tower", peaks: [
    ["Hunter Mountain", 4033.8, "C"], ["Snowy Mountain", 3900.0], ["Lyon Mountain", 3832.7], ["Wakely Mountain", 3765.0],
    ["Blue Mountain", 3762.4], ["Balsam Lake Mountain", 3729.9, "C"], ["Hurricane Mountain", 3696.9], ["Pillsbury Mountain", 3606.5],
    ["Gore Mountain", 3589.7], ["Mount Adams", 3536.0], ["Vanderwhacker Mountain", 3388.7], ["Loon Lake Mountain", 3337.1],
    ["Overlook Mountain", 3141.4, "C"], ["Red Hill", 2979.6, "C"], ["Saint Regis Mountain", 2880.1], ["Owls Head Mountain", 2781.0],
    ["Tremper Mountain", 2730.4, "C"], ["Goodnow Mountain", 2701.6], ["Hadley Mountain", 2682.0], ["Black Mountain", 2659.0],
    ["Arab Mountain", 2550.1], ["Azure Mountain", 2516.1], ["Buck Mountain", 2424.3], ["Woodhull Mountain", 2353.4],
    ["Bald Mountain", 2351.7], ["Stillwater Mountain", 2259.6], ["Poke-O-Moonshine Mountain", 2178.6], ["Kane Mountain", 2167.3],
    ["Spruce Mountain", 2010.3], ["Swede Mountain", 1914.4], ["Belfry Mountain", 1866.5], ["Cathedral Rock", 1727.4]] },
  { id: "adk-100", name: "Adirondack Hundred Highest", lid: 5121, count: "all", peaks: [
    ["Mount Marcy", 5343.6], ["Algonquin Peak", 5114.5], ["Mount Haystack", 4948.4], ["Mount Skylight", 4926.3],
    ["Whiteface Mountain", 4862.0], ["Dix Mountain", 4858.1], ["Basin Mountain", 4856.8], ["Iroquois Peak", 4849.9],
    ["Gray Peak", 4834.3], ["Gothics", 4742.0], ["Mount Colden", 4720.1], ["Nippletop", 4632.6],
    ["Giant Mountain", 4628.6], ["Mount Redfield", 4613.4], ["Santanoni Peak", 4606.4], ["Wright Peak", 4581.6],
    ["Saddleback Mountain", 4539.5], ["Armstrong Mountain", 4453.0], ["Panther Peak", 4445.6], ["Table Top Mountain", 4424.0],
    ["Hough Peak", 4417.3], ["Rocky Peak Ridge", 4406.4], ["Macomb Mountain", 4406.0], ["Mount Marshall", 4401.8],
    ["Seward Mountain", 4361.6], ["Allen Mountain", 4349.6], ["Big Slide Mountain", 4252.1], ["Esther Mountain", 4245.6],
    ["Upper Wolfjaw Mountain", 4223.6], ["Lower Wolfjaw Mountain", 4192.7], ["Street Mountain", 4173.3], ["Phelps Mountain", 4162.7],
    ["Sawteeth", 4145.8], ["Donaldson Mountain", 4132.0], ["Seymour Mountain", 4123.3], ["Cascade Mountain", 4099.0],
    ["South Dix", 4093.8], ["Porter Mountain", 4084.9], ["Mount Colvin", 4072.4], ["Mount Emmons", 4066.9],
    ["Dial Mountain", 4017.4], ["Grace Mountain", 4014.2], ["MacNaughton Mountain", 4006.8], ["Blake Peak", 4001.0],
    ["Green Mountain", 3981.6], ["Cliff Mountain", 3951.7], ["Lost Pond Peak", 3924.0], ["Moose Mountain", 3903.5],
    ["North River Mountains Peak", 3902.6], ["Snowy Mountain", 3900.0], ["Kilburn Mountain", 3891.3], ["Nye Mountain", 3890.9],
    ["Sawtooth Mountains", 3887.4], ["Panther Mountain", 3867.6], ["Blue Ridge", 3863.2], ["McKenzie Mountain", 3861.1],
    ["Sentinel Mountain", 3859.0], ["Sawtooth Mountains - Northwest Peak", 3844.1], ["Lyon Mountain", 3832.7], ["T.R. Mountain", 3831.4],
    ["Avalanche Mountain", 3815.5], ["Averill Peak", 3811.5], ["Couchsachraga Peak", 3805.1], ["Buell Mountain", 3789.9],
    ["Boreas Mountain", 3777.6], ["Wakely Mountain", 3765.0], ["Blue Mountain", 3762.4], ["Henderson Mountain", 3756.3],
    ["Wallface Mountain", 3737.4], ["Lewey Mountain", 3736.6], ["Sawtooth Mountains - Southeast Peak", 3715.2], ["Hoffman Mountain", 3708.9],
    ["Hurricane Mountain", 3696.9], ["Cheney Cobble", 3689.3], ["Little Moose Mountain", 3630.5], ["Calamity Mountain", 3623.0],
    ["Saddleback Mountain", 3621.4], ["Stewart Mountain", 3618.4], ["Sunrise Mountain", 3616.0], ["Jay Mountains", 3612.8],
    ["Pillsbury Mountain", 3606.5], ["Dun Brook Mountain", 3600.3], ["Slide Mountain", 3593.9], ["Gore Mountain", 3589.7],
    ["Noonmark Mountain", 3557.9], ["Fishing Brook Mountain", 3538.5], ["Mount Adams", 3536.0], ["Little Santanoni Mountain", 3508.5],
    ["Pitchoff Mountain", 3505.3], ["Blue Ridge - East Peak", 3496.7], ["Fishing Brook Range - South Peak", 3494.0], ["Sawtooth #5", 3475.3],
    ["Puffer Mountain", 3471.0], ["Blue Ridge Mountain", 3470.3], ["Wolf Pond Mountain", 3455.4], ["Morgan Mountain", 3452.1],
    ["Sawtooth #4", 3449.7], ["Cellar Mountain", 3442.2], ["Blue Ridge - West Peak", 3438.9], ["Brown Pond Mountain", 3429.6]] },
  { id: "adk-4000-objective", name: "Adirondack 4000-footers (objective)", lid: 21421, count: "all",
    // Why it differs from the 46 (owner asked, Dec 12 2026). tests/bonus-test.js checks the names against the lists.
    rule: "Not the same as the 46. The 46 is the Marshall brothers' list from the 1920s, kept as it was. This list " +
      "counts every summit at 4,000 ft or more that rises far enough above the dip to its higher neighbour. " +
      "Of the 46 it leaves out Iroquois, Gray, Armstrong, Donaldson, South Dix, Emmons and Dial (over 4,000 ft, but too " +
      "close to a higher peak) and Cliff, Nye and Couchsachraga (under 4,000 ft). It adds Table Top Middle Peak, Pough, " +
      "Yard and MacNaughton.", peaks: [
    ["Mount Marcy", 5343.6], ["Algonquin Peak", 5114.5], ["Mount Haystack", 4948.4], ["Mount Skylight", 4926.3],
    ["Whiteface Mountain", 4862.0], ["Dix Mountain", 4858.1], ["Basin Mountain", 4856.8], ["Gothics", 4742.0],
    ["Mount Colden", 4720.1], ["Nippletop", 4632.6], ["Giant Mountain", 4628.6], ["Mount Redfield", 4613.4],
    ["Santanoni Peak", 4606.4], ["Wright Peak", 4581.6], ["Saddleback Mountain", 4539.5], ["Panther Peak", 4445.6],
    ["Table Top Mountain", 4424.0], ["Hough Peak", 4417.3], ["Rocky Peak Ridge", 4406.4], ["Macomb Mountain", 4406.0],
    ["Mount Marshall", 4401.8], ["Seward Mountain", 4361.6], ["Allen Mountain", 4349.6], ["Table Top Mountain - Middle Peak", 4315.6],
    ["Big Slide Mountain", 4252.1], ["Esther Mountain", 4245.6], ["Upper Wolfjaw Mountain", 4223.6], ["Lower Wolfjaw Mountain", 4192.7],
    ["Street Mountain", 4173.3], ["Phelps Mountain", 4162.7], ["Sawteeth", 4145.8], ["Seymour Mountain", 4123.3],
    ["Pough Peak", 4100.8], ["Cascade Mountain", 4099.0], ["Porter Mountain", 4084.9], ["Mount Colvin", 4072.4],
    ["Yard Mountain", 4027.9], ["Grace Mountain", 4014.2], ["MacNaughton Mountain", 4006.8], ["Blake Peak", 4001.0]] },
  { id: "adk-3700", name: "Adirondack 3700-foot peaks", lid: 21420, count: "all", peaks: [
    ["Mount Marcy", 5343.6], ["Algonquin Peak", 5114.5], ["Mount Haystack", 4948.4], ["Mount Skylight", 4926.3],
    ["Whiteface Mountain", 4862.0], ["Dix Mountain", 4858.1], ["Basin Mountain", 4856.8], ["Gothics", 4742.0],
    ["Mount Colden", 4720.1], ["Nippletop", 4632.6], ["Giant Mountain", 4628.6], ["Mount Redfield", 4613.4],
    ["Santanoni Peak", 4606.4], ["Wright Peak", 4581.6], ["Saddleback Mountain", 4539.5], ["Panther Peak", 4445.6],
    ["Table Top Mountain", 4424.0], ["Hough Peak", 4417.3], ["Rocky Peak Ridge", 4406.4], ["Macomb Mountain", 4406.0],
    ["Mount Marshall", 4401.8], ["Seward Mountain", 4361.6], ["Allen Mountain", 4349.6], ["Table Top Mountain - Middle Peak", 4315.6],
    ["Big Slide Mountain", 4252.1], ["Esther Mountain", 4245.6], ["Upper Wolfjaw Mountain", 4223.6], ["Lower Wolfjaw Mountain", 4192.7],
    ["Street Mountain", 4173.3], ["Phelps Mountain", 4162.7], ["Sawteeth", 4145.8], ["Seymour Mountain", 4123.3],
    ["Pough Peak", 4100.8], ["Cascade Mountain", 4099.0], ["Porter Mountain", 4084.9], ["Mount Colvin", 4072.4],
    ["Yard Mountain", 4027.9], ["Grace Mountain", 4014.2], ["MacNaughton Mountain", 4006.8], ["Blake Peak", 4001.0],
    ["Green Mountain", 3981.6], ["McDonnel Mountain", 3955.8], ["Cliff Mountain", 3951.7], ["Lost Pond Peak", 3924.0],
    ["Moose Mountain", 3903.5], ["North River Mountains Peak", 3902.6], ["Snowy Mountain", 3900.0], ["Kilburn Mountain", 3891.3],
    ["Sawtooth Mountains", 3887.4], ["Rist Mountain", 3878.8], ["Panther Mountain", 3867.6], ["Howard Mountain", 3863.3],
    ["Blue Ridge", 3863.2], ["McKenzie Mountain", 3861.1], ["Sentinel Mountain", 3859.0], ["Sawtooth Mountains - Northwest Peak", 3844.1],
    ["Lyon Mountain", 3832.7], ["T.R. Mountain", 3831.4], ["Avalanche Mountain", 3815.5], ["Averill Peak", 3811.5],
    ["Couchsachraga Peak", 3805.1], ["Buell Mountain", 3789.9], ["Boreas Mountain", 3777.6], ["Sawtooth Mountains - West Peak", 3777.1],
    ["Wakely Mountain", 3765.0], ["Blue Mountain", 3762.4], ["Donaldson Mountain - West Peak", 3759.4], ["Henderson Mountain", 3756.3],
    ["Wallface Mountain", 3737.4], ["Lewey Mountain", 3736.6], ["Sawtooth Mountains - Southeast Peak", 3715.2], ["Panther Mountain - South Peak", 3714.9],
    ["Hoffman Mountain", 3708.9]] },
  { id: "ny-1000-prom", name: "New York 1000 ft prominence", lid: 415351, count: "all", peaks: [
    ["Mount Marcy", 5343.6], ["Slide Mountain", 4184.3], ["Whiteface Mountain", 4862.0], ["Giant Mountain", 4628.6],
    ["Dix Mountain", 4858.1], ["Santanoni Peak", 4606.4], ["Black Mountain", 2659.0], ["Snowy Mountain", 3900.0],
    ["Lyon Mountain", 3832.7], ["Hunter Mountain", 4033.8], ["Algonquin Peak", 5114.5], ["Black Dome", 3994.1],
    ["Seward Mountain", 4361.6], ["Hurricane Mountain", 3696.9], ["Hoffman Mountain", 3708.9], ["Blue Mountain", 3762.4],
    ["Gore Mountain", 3589.7], ["Mount Pisgah", 3347.7], ["Sams Point Summit", 2291.6], ["Plateau Mountain", 3835.8],
    ["Crane Mountain", 3249.2], ["Kaaterskill High Peak", 3653.4], ["Kilburn Mountain", 3891.3], ["Puffer Mountain", 3471.0],
    ["Bearpen Mountain", 3587.6], ["Vanderwhacker Mountain", 3388.7], ["Debar Mountain", 3303.7], ["Kempshall Mountain", 3369.7],
    ["Wakely Mountain", 3765.0], ["Ticetonyk Mountain", 2501.7], ["Vanderburg Mountain", 1934.2], ["Pharaoh Mountain", 2558.0],
    ["Loon Lake Mountain", 3337.1], ["Hail Mountain", 2680.3], ["Berlin Mountain", 2800.0], ["Hamilton Mountain", 3252.2],
    ["Catamount Mountain", 3169.8], ["Dun Brook Mountain", 3600.3], ["Sawtooth Mountains", 3887.4], ["Huntersfield Mountain", 3423.4],
    ["Black Spruce Mountain", 2353.3], ["North River Mountains Peak", 3902.6], ["Old Rang Mountain", 2286.2], ["Mount Morris", 3154.8],
    ["Mount Tobias", 2525.7], ["High Point", 3085.7], ["Nippletop", 4632.6], ["Dug Mountain", 3249.6],
    ["Moose Mountain", 3903.5], ["Ampersand Mountain", 3352.2], ["Three Ponds Mountain", 3012.4], ["Owl Pate", 2451.1],
    ["Street Mountain", 4173.3], ["Saddleback Mountain", 3621.4], ["Sacandaga Lake Peak", 2059.4], ["Blue Hills High Point", 2929.8],
    ["Saint Regis Mountain", 2880.1], ["Niagara Mountain", 3018.4], ["Raven Hill", 1973.8], ["Big Range", 3397.9],
    ["South Beacon Mountain", 1607.0], ["West Kill Mountain", 3899.4], ["Little Moose Mountain", 3630.5], ["Ragged Lake Mountain", 2743.8],
    ["Cascade Mountain", 4099.0], ["Doubletop Mountain", 3875.6], ["Washburn Ridge", 3067.9], ["Duncan Mountain", 2722.2],
    ["Panther Mountain", 3867.6], ["North Dome", 3606.1], ["Fivemile Mountain", 2254.5], ["Sugarloaf Mountain", 3784.3],
    ["Baldface Mountain", 2874.0], ["Schunnemunk Mountain", 1680.6], ["Tenant Mountain", 2769.3], ["Kate Mountain", 2844.9],
    ["Bullhead Mountain", 3418.5], ["Pitchoff Mountain", 3505.3], ["Tower Mountain", 2940.9], ["Rock Pond Mountain", 2925.6],
    ["Boreas Mountain", 3777.6], ["Cave Mountain", 3071.7], ["Moose Mountain", 2997.4], ["West Mountain", 2913.7],
    ["Connecticut Hill", 2100.9], ["Frost Hill", 2279.9], ["Scarface Mountain", 3072.3], ["Mount Matumbla", 2692.0],
    ["Green Hill", 2221.9], ["Hamlin Mountain", 2126.3], ["Blue Ridge - East Peak", 3496.7], ["Morgan Mountain", 3452.1],
    ["Smith Mountain", 2677.1], ["Green Mountain", 2811.5], ["Darling Mountain", 1851.6], ["Buck Mountain", 2913.9],
    ["Catamount Mountain", 2312.6], ["Big Slide Mountain", 4252.1], ["Blue Ridge", 3863.2], ["Kunjamuk Mountain", 2958.6],
    ["Larry Ryan Mountain", 2167.4], ["Pillsbury Mountain", 3606.5], ["Buck Mountain", 2333.8], ["Macomber Mountain", 3009.9],
    ["Mount Adams", 3536.0], ["Stiles Hill", 2241.9], ["Eleventh Mountain", 3277.6], ["Humphrey Mountain", 2997.2],
    ["Goodnow Mountain", 2701.6], ["Seymour Mountain", 4123.3], ["Tabor Benchmark", 2245.9], ["Mount Tom", 2728.9],
    ["Park Mountain", 2004.4], ["Mount Blue", 2928.4], ["Franklin Benchmark", 2190.1], ["Putnam Mountain", 1872.6],
    ["Beaver Mountain", 2916.5], ["Buck Mountain", 2704.1], ["Sable Mountains", 2941.5]] },
  { id: "ny-county-hp", name: "New York County High Points", lid: 13319, count: "all", peaks: [
    ["Mount Marcy", 5343.6, "Essex"], ["Seward Mountain", 4361.6, "Franklin"], ["Slide Mountain", 4184.3, "Ulster"], ["Hunter Mountain", 4033.8, "Greene"],
    ["Snowy Mountain", 3900.0, "Hamilton"], ["Lyon Mountain", 3832.7, "Clinton"], ["Gore Mountain", 3589.7, "Warren"], ["Bearpen Mountain - Northwest Peak", 3523.1, "Delaware"],
    ["Huntersfield Mountain", 3423.4, "Schoharie"], ["Beech Mountain", 3118.6, "Sullivan"], ["Pigeon Mountain", 2805.0, "Fulton"], ["Berlin Mountain", 2800.0, "Rensselaer"],
    ["Tenant Mountain", 2769.3, "Saratoga"], ["Herkimer County High Point", 2701.7, "Herkimer"], ["Mount Matumbla", 2692.0, "Saint Lawrence"], ["Black Mountain", 2659.0, "Washington"],
    ["Alma Hill", 2551.2, "Allegany"], ["Clare Benchmark", 2429.5, "Cattaraugus"], ["Otsego County High Point", 2420.0, "Otsego"], ["Flynn Road Hill", 2410.3, "Steuben"],
    ["Brace Mountain", 2318.2, "Dutchess"], ["Frost Hill", 2279.9, "Ontario"], ["Tabor Benchmark", 2245.9, "Livingston"], ["Gurnsey Benchmark", 2180.0, "Chautauqua"],
    ["Pond Hill", 2169.5, "Albany"], ["Yates County High Point", 2141.8, "Yates"], ["Morrow Mountain", 2140.6, "Madison"], ["Virgil Mountain", 2131.8, "Cortland"],
    ["Wyoming County High Point", 2116.0, "Wyoming"], ["Gomer Hill", 2115.1, "Lewis"], ["Alander Mountain - Southwest Ridge", 2110.0, "Columbia"], ["Connecticut Hill", 2100.9, "Tompkins"],
    ["Sugar Hill", 2093.4, "Schuyler"], ["Slawson Benchmark", 2089.9, "Broome"], ["Chenango County High Point", 2039.9, "Chenango"], ["Morgan Hill", 2030.8, "Onondaga"],
    ["Tioga County High Point", 1995.9, "Tioga"], ["Sardinia Benchmark", 1943.5, "Erie"], ["Tassel Hill", 1938.8, "Oneida"], ["North Martin Hill", 1915.9, "Chemung"],
    ["Cayuga County High Point", 1870.7, "Cayuga"], ["Jefferson County High Point", 1740.0, "Jefferson"], ["Oswego County High Point", 1730.0, "Oswego"], ["Schunnemunk Mountain", 1680.6, "Orange"],
    ["Hector Backbone - North Slope", 1640.0, "Seneca"], ["Willse Hill - Northeast Area", 1600.0, "Montgomery"], ["Scofield Ridge", 1541.7, "Putnam"], ["Genesee County High Point", 1470.0, "Genesee"],
    ["Schenectady County High Point", 1457.6, "Schenectady"], ["Jackie Jones Mountain", 1277.4, "Rockland"], ["Hopper Hills - Middle Summit", 1040.0, "Monroe"], ["Bailey Benchmark", 980.0, "Westchester"],
    ["Pine Hill", 747.3, "Orleans"], ["East Johnson Hill", 701.5, "Wayne"], ["Bunker Hill", 675.0, "Niagara"], ["Todt Hill", 412.2, "Richmond"],
    ["Jaynes Hill", 399.6, "Suffolk"], ["Harbor Hill", 372.1, "Nassau"], ["Bronx High Point", 285.6, "Bronx"], ["Manhattan High Point", 266.4, "New York"],
    ["North Shore Towers Country Club", 260.0, "Queens"], ["Battle Hill", 218.1, "Kings"]] }
];
