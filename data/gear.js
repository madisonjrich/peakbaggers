// GEAR: the starting packing list every planned trip shows on its Gear tab. Taken from the crew's own trip
// "welcome" docs (Dec 2026), shortened; no names, links or brands. must: true = a must-have in those docs.
// The crew can add more items to a single trip in the app (stored in the private sheet, PlanItems tab).
var GEAR = [
  ["Backpacking must-haves", [
    ["Backpack", true], ["Day pack for the peaks", true], ["Head lamp", true], ["2 water bottles, about 1 L each", true],
    ["Sleeping bag", true], ["Sleeping pad", true], ["Bowl or mug to eat out of", true], ["Spoon or spork", true],
    ["Big garbage bag to line your pack", true], ["Big garbage bag for your sleeping bag", true],
    ["Camp shoes (crocs or slides, not flip-flops)", true], ["Hat with a brim", true]]],
  ["Clothing", [
    ["Hiking socks, 2+ pairs", true], ["Dry clothes to sleep in", true], ["Warm layer (puffy or fleece)", true], ["Rain coat", true],
    ["Rain pants", false], ["Warm hat and gloves", false], ["Bandana", false], ["Gaiters", false], ["Swimsuit", false]]],
  ["Personal", [
    ["Toiletries", true], ["Towel", true], ["Medications", true], ["Glasses / contacts", true], ["Sunglasses", true],
    ["Hand sanitizer", true], ["Whistle", true], ["Toilet paper in a ziplock (not a whole roll)", true], ["Camp chair", false],
    ["Lip balm", false], ["Sunscreen", false], ["Bug spray", false], ["Bug head net", false], ["Pillow", false],
    ["Lighter", false], ["Ziplock bags", false], ["Pack rain cover", false], ["Knee or ankle braces", false], ["Tissues", false]]],
  ["Could bring", [
    ["Hiking poles", false], ["Sit pad", false], ["Pocket knife / multitool", false], ["Quick-dry towel", false], ["Dry bags", false],
    ["Paracord", false], ["Fire-making things", false], ["Umbrella", false], ["Cards", false], ["Goggles", false],
    ["Water shoes", false], ["Notebook and pen", false], ["Watch", false]]]
];
// Short reminders from the same docs, shown under the list.
var GEAR_TIPS = [
  "Everything smelly (food and toiletries) goes in the bear canisters at night, so only bring snacks you can eat.",
  "Keep your sleeping things dry: bag inside a garbage bag inside your pack.",
  "Wet wipes have to be packed out: no burying them or using the outhouse."
];
