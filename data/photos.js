// Peak photos (img/peaks/<id>.jpg) from Wikimedia Commons / Wikipedia. Only public-domain or Creative Commons
// (CC BY / CC BY-SA) photos, each credited on its peak card as the license requires. Resized to 900 px wide.
// Picked by hand: each was checked to be a photo OF that peak. Peaks missing here show their outline instead.
/** @type {Record<string, { what: string, by: string, license: string, page: string }>} */
var PHOTOS = {
 "marcy": {
  "what": "Marcy from Skylight",
  "by": "Rocfan275",
  "license": "CC BY-SA 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:Mount_Marcy_viewed_from_Mount_Skylight_in_summer.png"
 },
 "algonquin": {
  "what": "Algonquin from Adirondak Loj",
  "by": "Sirmont",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:AlgonquinAdkLoj.jpg"
 },
 "haystack": {
  "what": "Haystack from Little Haystack",
  "by": "Daniel Tripp",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Adirondacks_Mount_Haystack_from_Little_Haystack.JPG"
 },
 "skylight": {
  "what": "Skylight",
  "by": "Mld74 at English Wikipedia",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Mount_Skylight.jpg"
 },
 "whiteface": {
  "what": "Whiteface from Lake Placid Airport",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Whiteface_Mountain_from_Lake_Placid_Airport.JPG"
 },
 "iroquois": {
  "what": "Iroquois from Algonquin",
  "by": "Aepstein607 at English Wikipedia",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Iroquois_Peak_from_Algonquin_Peak.jpg"
 },
 "basin": {
  "what": "Basin",
  "by": "Aepstein607 at English Wikipedia",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Basin_Mountain_(NY).jpg"
 },
 "gothics": {
  "what": "Gothics from Big Slide",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Gothics_from_Big_Slide.jpg"
 },
 "colden": {
  "what": "Colden",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Mount_Colden,_Marcy_Group,_Adk_High_Peaks.JPG"
 },
 "giant": {
  "what": "Giant",
  "by": "Newark777 at en.wikipedia",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Giant_Mountain_(NY).jpg"
 },
 "nippletop": {
  "what": "Nippletop from Belfry Mountain",
  "by": "420Traveler",
  "license": "CC BY-SA 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:Nippletop_from_Belfry_Mountain_May_2021.JPG"
 },
 "santanoni": {
  "what": "Santanoni from its ridge",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Santanoni_Peak_seen_from_ridge.jpg"
 },
 "wright": {
  "what": "Wright from Mount Jo",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Wright_Peak_from_Mount_Jo.jpg"
 },
 "saddleback": {
  "what": "Saddleback",
  "by": "PhacopsRana",
  "license": "CC BY 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Saddleback_Mountain.JPG"
 },
 "panther": {
  "what": "Panther from Bradley Pond lean-to",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Panther_Peak_seen_from_Bradley_Pond_leanto.jpg"
 },
 "rocky-peak": {
  "what": "Rocky Peak Ridge",
  "by": "Theedster123",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Rocky_Ridge_Peak.JPG"
 },
 "macomb": {
  "what": "Macomb",
  "by": "Dclemens1971",
  "license": "CC BY 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:Macomb-Mountain-NY.jpeg"
 },
 "armstrong": {
  "what": "Armstrong from Noonmark",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Armstrong_from_Noonmark.jpg"
 },
 "hough": {
  "what": "Hough and Macomb from the ridge to Dix",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Hough_Peak_and_Macomb_Mt_from_ridge_to_Dix.jpg"
 },
 "esther": {
  "what": "Whiteface (left) and Esther",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Whiteface_Mountain_-_Esther_Mountain.jpg"
 },
 "upper-wolfjaw": {
  "what": "Upper Wolfjaw",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Upper_Wolfjaw_Mountain.jpg"
 },
 "lower-wolfjaw": {
  "what": "Lower Wolfjaw from Noonmark",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Lower_Wolfjaw_from_Noonmark.jpg"
 },
 "seymour": {
  "what": "Seymour from Donaldson",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Seymour_Mt_seen_from_Mt_Donaldson_NY.jpg"
 },
 "carson": {
  "what": "South Dix (Carson Peak)",
  "by": "Dclemens1971",
  "license": "CC BY 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:South_Dix_(Carson_Peak).jpeg"
 },
 "porter": {
  "what": "Porter from Rooster Comb",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Porter_Mtn_from_Rooster_Comb.jpg"
 },
 "colvin": {
  "what": "Colvin from Lower Ausable Lake",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Lower_Ausable_Lake_view_of_Mt_Colvin.jpg"
 },
 "dial": {
  "what": "Dial from Noonmark",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Dial_Mtn_from_Noonmark.jpg"
 },
 "nye": {
  "what": "Nye",
  "by": "Dclemens1971",
  "license": "CC BY 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:Nye_Mountain.jpg"
 },
 "couchsachraga": {
  "what": "Couchsachraga",
  "by": "Dclemens1971",
  "license": "CC BY 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:Couchsachraga_Peak_01.jpg"
 },
 "seward": {
  "what": "Seward from Seymour",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Seward_Mt_seen_from_Seymour_Mt_NY.jpg"
 },
 "big-slide": {
  "what": "Big Slide from the Brothers trail",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Big_Slide_Mt_from_The_Brothers_Trail.jpg"
 },
 "street": {
  "what": "Street from Wright",
  "by": "Dclemens1971",
  "license": "CC BY 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:Street_Mountain.jpg"
 },
 "cascade": {
  "what": "Cascade from Route 73",
  "by": "Yinan Chen",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Gfp-new-york-adirondack-mountains-cascade-mountain-from-highway-73.jpg"
 },
 "dix": {
  "what": "Dix",
  "by": "",
  "license": "Public domain",
  "page": "https://en.wikipedia.org/wiki/File:Dix_Mountain_(NY).jpg"
 },
 "gray": {
  "what": "Gray from Marcy",
  "by": "Aepstein607 at English Wikipedia",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Gray_Peak_from_Mount_Marcy.jpg"
 },
 "allen": {
  "what": "Allen summit ridge",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Mt_Allen_summit_ridge_NY.JPG"
 },
 "emmons": {
  "what": "Emmons and Donaldson from Seward",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Mt_Emmons_and_Mt_Donaldson_NY.jpg"
 },
 "donaldson": {
  "what": "Emmons and Donaldson from Seward",
  "by": "petersent",
  "license": "Public domain",
  "page": "https://commons.wikimedia.org/wiki/File:Mt_Emmons_and_Mt_Donaldson_NY.jpg"
 },
 "sawteeth": {
  "what": "Sawteeth, Pyramid and Gothics from Hurricane",
  "by": "Mwanner",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Ausable_Valley_-_Sawteeth_-_Pyramid_-_Gothics.jpg"
 },
 "blake": {
  "what": "Nippletop and Blake (front), Dix Range behind, from Haystack",
  "by": "Dclemens1971",
  "license": "CC BY 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:Colvin_Range_and_Dix_Range.jpg"
 },
 "tabletop": {
  "what": "Tabletop",
  "by": "Dclemens1971",
  "license": "CC BY 4.0",
  "page": "https://commons.wikimedia.org/wiki/File:Table_Top_Mountain_NY.jpg"
 },
 "grace": {
  "what": "East Dix (Grace), Hough and Dix from Bald Peak",
  "by": "John Sweeney",
  "license": "CC BY-SA 3.0",
  "page": "https://commons.wikimedia.org/wiki/File:East_Dix,_Hough_and_Dix_from_Bald_Peak_2010.JPG"
 }
};
