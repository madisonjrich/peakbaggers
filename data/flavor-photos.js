// STEWART'S FLAVOR PHOTOS: links to the picture of each flavor on Stewart's own website (owner's choice, Dec 8 2026:
// linked, not copied into this public repo; shown zoomed in behind each flavor's button on Scoops).
// Source: https://www.stewartsshops.com/ice-cream/flavors/ (checked 8 Dec 2026). Retired flavors: see the end of the list.
// If Stewart's moves its pictures these links break and the buttons fall back to plain ones. The owner keeps a
// backup copy outside the repo (project files: scoops-photos/).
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
// Where to centre the zoomed picture, for pictures whose ice cream isn't in the middle (CSS background-position).
var FLAVOR_PHOTO_POS = {
 "f-kaydeross-kreme-light": "0% 48%",
 "f-phillys-apple-pie": "50% 78%",
 "f-cherry-loves-chocolate": "60% 55%",
 "f-pumpkin-pie": "50% 38%"
};
