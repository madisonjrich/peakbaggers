// STEWART'S FLAVOR PHOTOS: links to the picture of each flavor on Stewart's own website (owner's choice, Dec 8 2026:
// linked, not copied into this public repo; shown zoomed in behind each flavor's button on Scoops).
// Source: https://www.stewartsshops.com/ice-cream/flavors/ (checked 8 Dec 2026). Retired flavors: see the end of the list.
// If Stewart's moves its pictures these links break and the buttons fall back to plain ones. The owner keeps a
// backup copy outside the repo (project files: scoops-photos/).
/** @type {Record<string, string>} */
var FLAVOR_PHOTOS = {
 "f-adirondack-bear-paw": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/10/Adirondack-Bear-Paw-merged-RGB-300x232-1.png?strip=all",
 "f-apple-crisp": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2025/07/300x233-Apple-Crisp-ScoopPNG.png?strip=all",
 "f-bark-in-the-dark": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2019/11/sm-Bark-In-The-Dark-300x233.jpg?strip=all",
 "f-black-raspberry": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Black-Raspberry.jpg?strip=all",
 "f-black-sweet-cherry": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Black-Sweet-Cherry.jpg?strip=all",
 "f-blueberry-pie-in-the-sky": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Blueberry-Pie-in-the-Sky.jpg?strip=all",
 "f-brew-ha-ha": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Brew-Ha-Ha.jpg?strip=all",
 "f-brownie-cookie-sundae": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Brownie-Cookie-Sundae.jpg?strip=all",
 "f-brownie-points": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2023/03/Brownie-Points-300-x-233.png?strip=all",
 "f-butter-pecan": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Butter-Pecan.jpg?strip=all",
 "f-campfire-smores": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2019/03/Campfire-Smoreo-Small.png?strip=all",
 "f-caramel-cone-crunch": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Caramel-Cone-Crunch.jpg?strip=all",
 "f-chocolate": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Chocolate-.jpg?strip=all",
 "f-chocolate-caramel-tornado": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2022/04/Chocolate-Caramel-Tornado-Web-300x232-1.png?strip=all",
 "f-chocolate-chip": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Chocolate-Chip.jpg?strip=all",
 "f-chocolate-chip-no-sugar-added": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Chocolate-Chip-300x233-1.jpg?strip=all",
 "f-chocolate-chip-cookie-dough": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Chocolate-Chip-Cookie-Dough.jpg?strip=all",
 "f-chocolate-peanut-butter-cup": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Chocolate-Peanut-Butter-Cup.jpg?strip=all",
 "f-chocolate-peanut-butter-cup-non-dairy": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2019/07/sm-Chocolate-Peanut-Butter-Cup-Non-Dairy-300x233.jpg?strip=all",
 "f-chocolate-swirl": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Chocolate-Swirl.jpg?strip=all",
 "f-colombian-coffee": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Colombian-Coffee.jpg?strip=all",
 "f-cookieccino": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2019/02/CookieccinoScoopSmall.png?strip=all",
 "f-cookies-n-cream": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Cookies-N-Cream.jpg?strip=all",
 "f-cotton-candy": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Cotton-Candy.jpg?strip=all",
 "f-cream-n-coffee-fudge": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Cream-N-Coffee-Fudge-300x233.png?strip=all",
 "f-crumbs-along-the-mohawk": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Crumbs-Along-the-Mohawk.jpg?strip=all",
 "f-death-by-chocolate": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Death-by-Chocolate.jpg?strip=all",
 "f-eggnog": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/11/Eggnog-Ice-Cream-sm-11-15-2018.png?strip=all",
 "f-espresso-therapy": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Espresso-Therapy.jpg?strip=all",
 "f-fireworks": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Fireworks.jpg?strip=all",
 "f-french-vanilla": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-French-Vanilla.jpg?strip=all",
 "f-happy-camper": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2019/02/HappyCamperScoopSmall.png?strip=all",
 "f-heavenly-medley": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Heavenly-Hash.jpg?strip=all",
 "f-mango-dragon-fruit-sherbet": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2019/04/Mango-Dragon-Sherbet-Small.png?strip=all",
 "f-maple-walnut": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Maple-Walnut.jpg?strip=all",
 "f-milk-chocolate-gelato": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Milk-Chocolate-Gelato.jpg?strip=all",
 "f-mint-chip": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Mint-Chip.jpg?strip=all",
 "f-mint-cookie-crumble": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Mint-Cookie-Crumble.jpg?strip=all",
 "f-mint-cookie-crumble-non-dairy": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2020/02/Mint-Cookie-Crumble-Non-Dairy_300x232.png?strip=all",
 "f-mousse-trail": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Mousse-Trail.jpg?strip=all",
 "f-orange-sherbet": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Orange-Sherbet.jpg?strip=all",
 "f-peanut-butter-pandemonium": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Peanut-Butter-Pandemonium.jpg?strip=all",
 "f-peppermint-stick": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/11/Peppermint-Stick-Small-Scoop-Web-Sized.png?strip=all",
 "f-philly-vanilla": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Philly-Vanilla.jpg?strip=all",
 "f-pistachio-gelato": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Pistachio-Gelato.jpg?strip=all",
 "f-rainbow-sherbet": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Rainbow-Sherbet.jpg?strip=all",
 "f-raspberry-cheesecake": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2021/03/Raspberry-Cheesecake-Web-700x542-1.png?strip=all",
 "f-raspberry-fudge-torte-frozen-yogurt": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Raspberry-Fudge-Torte-Frozen-Yogurt.jpg?strip=all",
 "f-salty-caramel-gelato": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Salty-Caramel-Gelato.jpg?strip=all",
 "f-spumoni": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2025/10/300x233-Spumoni-Scoop.png?strip=all",
 "f-strawberry": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Strawberry.jpg?strip=all",
 "f-strawberry-shortcake": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2025/03/300x233-Strawberry-Shortcake-Scoop.png?strip=all",
 "f-sugar-cookie": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2025/10/Sugar-Cookie-300x233-1.png?strip=all",
 "f-toasted-coconut": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2020/12/sm-Toasted-Coconut-300x233-1.jpg?strip=all",
 "f-vanilla": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Vanilla.jpg?strip=all",
 "f-vanilla-chocolate": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Vanilla-Chocolate.jpg?strip=all",
 "f-vanilla-chocolate-strawberry": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Vanilla-Chocolate-Strawberry.jpg?strip=all",
 "f-vanilla-light": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Vanilla-Light.jpg?strip=all",
 // Retired flavors (not on the flavor page any more): Stewart's own picture from its media library where one
 // exists, otherwise the closest current flavor as a stand-in (owner asked for a best guess, Dec 9 2026).
 "f-after-dinner-mint": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Mint-Chip.jpg?strip=all", // stand-in: Mint Chip
 "f-birthday-cake": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2025/10/Sugar-Cookie-300x233-1.png?strip=all", // stand-in: Sugar Cookie (sprinkles)
 "f-boston-cream-dream": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2025/04/300-x-233-Boston-Cream-Dream-Scoop.png?strip=all", // Stewart's own scoop picture
 "f-cherry-loves-chocolate": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2024/01/Cherry-Loves-Chocolate.jpg?strip=all", // Stewart's own promo picture
 "f-cherry-vanilla": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/box-cherry-vanilla-1.jpg?strip=all", // Stewart's half-gallon box
 "f-kaydeross-kreme-light": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2021/09/Kaydeross-Kreme-Light_-CAFELENASaratogaSprings.webp?strip=all", // Stewart's box (left half of a promo)
 "f-philly-espresso": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Espresso-Therapy.jpg?strip=all", // stand-in: Espresso Therapy
 "f-phillys-apple-pie": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2021/08/Apple-Pie-Ice-Cream.jpg?strip=all", // Stewart's own apple pie scoop
 "f-pumpkin-pie": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2024/10/HPP-Specials-Img-Pumpkin-Pie.jpg?strip=all", // Stewart's own promo picture
 "f-sugar-shack-swirl": "https://e2rvpv7nqoq.exactdn.com/wp-content/uploads/2018/08/sm-Maple-Walnut.jpg?strip=all" // stand-in: Maple Walnut (Stewart's only picture is a pint label)
};
// Where to centre the picture, for pictures whose ice cream isn't in the middle (CSS background-position), and how far
// to zoom in (width of the picture vs its frame) so the scoop fills the frame like the others (owner, Dec 10 2026:
// "same size and framing as Heavenly Medley"). Worked out by Claude from each picture; others use 50% 35%, no zoom.
/** @type {Record<string, string>} */
var FLAVOR_PHOTO_POS = {
 "f-kaydeross-kreme-light": "0% 45%",
 "f-phillys-apple-pie": "48% 77%",
 "f-cherry-loves-chocolate": "63% 50%",
 "f-pumpkin-pie": "45% 22%"
};
/** @type {Record<string, string>} */
var FLAVOR_PHOTO_ZOOM = {
 "f-kaydeross-kreme-light": "333%",
 "f-phillys-apple-pie": "155%",
 "f-cherry-loves-chocolate": "222%",
 "f-pumpkin-pie": "244%"
};

// The average colour of each picture (worked out by Claude from Stewart's pictures, Dec 9 2026). A button shows this
// colour until its picture arrives, so the list never flashes black while the pictures load.
/** @type {Record<string, string>} */
var FLAVOR_COLORS = {
 "f-adirondack-bear-paw": "#c1b294",
 "f-after-dinner-mint": "#a5ba8e",
 "f-apple-crisp": "#e0ccb7",
 "f-bark-in-the-dark": "#5b4332",
 "f-birthday-cake": "#e6d1b0",
 "f-black-raspberry": "#a59097",
 "f-black-sweet-cherry": "#ba9495",
 "f-blueberry-pie-in-the-sky": "#cabeb9",
 "f-boston-cream-dream": "#c8b791",
 "f-brew-ha-ha": "#9b8762",
 "f-brownie-cookie-sundae": "#968877",
 "f-brownie-points": "#78533b",
 "f-butter-pecan": "#dbcc93",
 "f-campfire-smores": "#bfa781",
 "f-caramel-cone-crunch": "#ab9b86",
 "f-cherry-loves-chocolate": "#d98686",
 "f-cherry-vanilla": "#d3a08c",
 "f-chocolate": "#8d6749",
 "f-chocolate-caramel-tornado": "#704f40",
 "f-chocolate-chip": "#cdc9b0",
 "f-chocolate-chip-cookie-dough": "#d3ab7b",
 "f-chocolate-chip-no-sugar-added": "#ddcdae",
 "f-chocolate-peanut-butter-cup": "#866551",
 "f-chocolate-peanut-butter-cup-non-dairy": "#74482d",
 "f-chocolate-swirl": "#a29682",
 "f-colombian-coffee": "#b69463",
 "f-cookieccino": "#c5ae95",
 "f-cookies-n-cream": "#b9b0a7",
 "f-cotton-candy": "#e8beb2",
 "f-cream-n-coffee-fudge": "#a57651",
 "f-crumbs-along-the-mohawk": "#b7986d",
 "f-death-by-chocolate": "#895640",
 "f-eggnog": "#d8c68b",
 "f-espresso-therapy": "#9f9570",
 "f-fireworks": "#eed3ac",
 "f-french-vanilla": "#edd598",
 "f-happy-camper": "#b6a27b",
 "f-heavenly-medley": "#816557",
 "f-kaydeross-kreme-light": "#86615d",
 "f-mango-dragon-fruit-sherbet": "#eba277",
 "f-maple-walnut": "#b09075",
 "f-milk-chocolate-gelato": "#886e60",
 "f-mint-chip": "#a5ba8e",
 "f-mint-cookie-crumble": "#869477",
 "f-mint-cookie-crumble-non-dairy": "#859b72",
 "f-mousse-trail": "#8b6652",
 "f-orange-sherbet": "#eba056",
 "f-peanut-butter-pandemonium": "#a3845e",
 "f-peppermint-stick": "#e9d7b6",
 "f-philly-espresso": "#9f9570",
 "f-philly-vanilla": "#e5d7bd",
 "f-phillys-apple-pie": "#9b905c",
 "f-pistachio-gelato": "#bcd3a8",
 "f-pumpkin-pie": "#c2988d",
 "f-rainbow-sherbet": "#e3b476",
 "f-raspberry-cheesecake": "#ceb09d",
 "f-raspberry-fudge-torte-frozen-yogurt": "#e3c3a8",
 "f-salty-caramel-gelato": "#bdae93",
 "f-spumoni": "#c39781",
 "f-strawberry": "#c6a09b",
 "f-strawberry-shortcake": "#e6cdac",
 "f-sugar-cookie": "#e6d1b0",
 "f-sugar-shack-swirl": "#b09075",
 "f-toasted-coconut": "#ddccac",
 "f-vanilla": "#ebdaba",
 "f-vanilla-chocolate": "#c3a48c",
 "f-vanilla-chocolate-strawberry": "#cda99e",
 "f-vanilla-light": "#ebdbbb"
};
