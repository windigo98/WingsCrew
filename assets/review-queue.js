// Hot or Not review queue for /crew-lab/hot-or-not-review/.
// Everything here is waiting on a yes before it goes out.
//
// How to add a set
// Shirts: append an object in assets/tshirt-designs.js. Put the image in
//         crew-lab/tshirts/. The id is the vote key already saved on this phone.
// Books:  append a set in assets/coloring-sets.js. Put images in
//         crew-lab/coloring-review/sets/<id>/.
// Other:  append a set to WINGS_REVIEW_OTHER below.
//
// Other set fields
// id         Stable key. Votes for this set are saved under this id.
// title      Name in the set picker.
// version    Optional. Image URLs get ?v= this number. Bump it when a file
//            is replaced but the name stays. An item version wins.
// imageBase  Optional folder relative to /crew-lab/hot-or-not-review/.
// items      Cards, in order.
//
// Item fields: id, title, image, alternate, extras ({ image, label }),
// badge ("NEW"), version, description, flag. Image is a local .webp file name.
// extras are extra choices beside the pick and the other version.
//
// Do not put image files in this script.
// Votes already on a phone stay in localStorage:
//   shirts  wingscrew-tshirt-review
//   books   wingscrew-coloring-review
//   other   wingscrew-hot-or-not-review
//
// In the store
// IN_STORE is the only list to edit when another batch goes live.
// A number hides every card for that design (shirt, hoodie, sticker, mug, tote).
// Published designs from the WingsCrew Clothing store list dated Nov 5, 2026.
// 93 is Unc Status: Unlocked. It was dropped, not published. It stays in this
// list so it does not sit in the decision queue.
(function () {
  var IN_STORE = [
    // Published Nov 5, 2026
    "01",
    "02",
    "03",
    "06",
    "07",
    "11",
    "12",
    "16",
    "22",
    "23",
    "24",
    "28",
    "30",
    "31",
    "32",
    "36",
    "37",
    "41",
    "44",
    "45",
    "46",
    "48",
    "50",
    "52",
    "56",
    "57",
    "59",
    "60",
    "61",
    "62",
    "63",
    "68",
    "69",
    "70",
    "72",
    "75",
    "77",
    "78",
    "79",
    "80",
    "82",
    "83",
    "86",
    "88",
    "89",
    "98",
    "99",
    "100",
    "102",
    "103",
    "104",
    "106",
    "113",
    "114",
    "115",
    "122",
    "123",
    "125",
    "129",
    "130",
    "132",
    "138",
    "148",
    "149",
    "154",
    "157",
    "159",
    "160",
    "164",
    "173",
    "174",
    "179",
    "180",
    "187",
    "189",
    "190",
    "191",
    "192",
    "193",
    "194",
    "195",
    "196",
    "197",
    "199",
    "200",
    "201",
    "202",
    "203",
    "204",
    // Dropped. Not in the store.
    "93",
  ];
  // WingsCrew Color Adventures redraw review (PR #8 in WingsCrew-Color-Adventures).
  // 48 pictures in 7 older packs, each shown as OLD next to NEW in one image
  // (NN-name.webp), plus "New only" (NN-name-new.webp) and "Old only"
  // (NN-name-old.webp). Images live in sets/color-adventures-redo/.
  // Item ids are cba-NN-name, NN = 01 to 48. Do not reuse them.
  var CBA_REDO = [
    // [file name without .webp, pack, picture, tier]
      ["01-sunny-dragon", "Starter", "Sunny Dragon", "Little Kids"],
      ["02-fantasy-castle", "Starter", "Fantasy Castle", "Little Kids"],
      ["03-meadow-fox", "Starter", "Meadow Fox", "Big Kids"],
      ["04-forest-walk", "Starter", "Forest Walk", "Big Kids"],
      ["05-ocean-fish", "Starter", "Ocean Fish", "Big Kids"],
      ["06-garden-mandala", "Starter", "Garden Mandala", "Adults"],
      ["07-friendly-whale", "Ocean Wonders", "Friendly Whale", "Little Kids"],
      ["08-starfish-pool", "Ocean Wonders", "Starfish Pool", "Little Kids"],
      ["09-coral-palace", "Ocean Wonders", "Coral Palace", "Big Kids"],
      ["10-dolphin-leap", "Ocean Wonders", "Dolphin Leap", "Big Kids"],
      ["11-seahorse-garden", "Ocean Wonders", "Seahorse Garden", "Big Kids"],
      ["12-reef-glow", "Ocean Wonders", "Reef Glow", "Adults"],
      ["13-pearl-window", "Ocean Wonders", "Pearl Window", "Adults"],
      ["14-steam-friend", "All Aboard", "Steam Friend", "Little Kids"],
      ["15-bridge-crossing", "All Aboard", "Bridge Crossing", "Little Kids"],
      ["16-colorful-cars", "All Aboard", "Colorful Cars", "Little Kids"],
      ["17-station-stop", "All Aboard", "Station Stop", "Little Kids"],
      ["18-tunnel-hello", "All Aboard", "Tunnel Hello", "Little Kids"],
      ["19-moon-caboose", "All Aboard", "Moon Caboose", "Little Kids"],
      ["20-baby-phoenix", "Fantastical Creatures", "Baby Phoenix", "Little Kids"],
      ["21-unicorn-meadow", "Fantastical Creatures", "Unicorn Meadow", "Little Kids"],
      ["22-sea-serpent", "Fantastical Creatures", "Sea Serpent", "Big Kids"],
      ["23-griffin-perch", "Fantastical Creatures", "Griffin Perch", "Big Kids"],
      ["24-night-owl", "Fantastical Creatures", "Night Owl", "Big Kids"],
      ["25-phoenix-rise", "Fantastical Creatures", "Phoenix Rise", "Adults"],
      ["26-dragon-queen", "Fantastical Creatures", "Dragon Queen", "Adults"],
      ["27-celestial-wolf", "Fantastical Creatures", "Celestial Wolf", "Adults"],
      ["28-lotus-dawn", "Mandalas & Patterns", "Lotus Dawn", "Adults"],
      ["29-star-gate", "Mandalas & Patterns", "Star Gate", "Adults"],
      ["30-sunburst-gold", "Mandalas & Patterns", "Sunburst", "Adults"],
      ["31-indigo-kaleido", "Mandalas & Patterns", "Indigo Kaleido", "Adults"],
      ["32-rose-window", "Mandalas & Patterns", "Rose Window", "Adults"],
      ["33-ocean-spiral", "Mandalas & Patterns", "Ocean Spiral", "Adults"],
      ["34-ember-geometry", "Mandalas & Patterns", "Ember Geometry", "Adults"],
      ["35-moon-petal", "Mandalas & Patterns", "Moon Petal", "Big Kids"],
      ["36-moon-hare", "Lantern Gallery", "Moon Hare", "Adults"],
      ["37-clock-garden", "Lantern Gallery", "Clock Garden", "Adults"],
      ["38-peacock-gate", "Lantern Gallery", "Peacock Gate", "Adults"],
      ["39-glass-butterfly", "Lantern Gallery", "Glass Butterfly", "Adults"],
      ["40-amber-compass", "Lantern Gallery", "Amber Compass", "Adults"],
      ["41-fern-rose", "Lantern Gallery", "Fern Rose", "Adults"],
      ["42-pumpkin-patch", "Halloween", "Pumpkin Patch", "Little Kids"],
      ["43-friendly-ghost", "Halloween", "Friendly Ghost", "Little Kids"],
      ["44-black-cat", "Halloween", "Black Cat", "Big Kids"],
      ["45-haunted-house", "Halloween", "Haunted House", "Big Kids"],
      ["46-moon-bats", "Halloween", "Moon Bats", "Big Kids"],
      ["47-skull-garden", "Halloween", "Skull Garden", "Adults"],
      ["48-skull-mandala", "Halloween", "Skull Mandala", "Adults"],
  ].map(function (row) {
    return {
      id: "cba-" + row[0],
      title: row[1] + ": " + row[2],
      description:
        "WingsCrew Color Adventures. " + row[1] + " pack, " + row[3] +
        ". Left is the old picture, right is the new redraw (Grok Imagine). Use the buttons to see each one by itself.",
      image: row[0] + ".webp",
      extras: [
        { image: row[0] + "-new.webp", label: "New only" },
        { image: row[0] + "-old.webp", label: "Old only" },
      ],
    };
  });

  window.WINGS_IN_STORE = IN_STORE;
  window.WINGS_REVIEW_OTHER = [
    {
      id: "color-adventures-redo",
      title: "WingsCrew Color Adventures redraw (old vs new)",
      version: 1,
      imageBase: "sets/color-adventures-redo/",
      items: CBA_REDO,
    },
    // {
    //   id: "example",
    //   title: "Example",
    //   version: 1,
    //   imageBase: "sets/example/",
    //   items: [{ id: "01", title: "Example 01", image: "01.webp", badge: "NEW" }],
    // },
  ];

  function clean(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  function fileName(value) {
    if (typeof value !== "string") return "";
    var base = value.trim().split("/").pop();
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.webp$/.test(base)) return "";
    return base;
  }

  function badgeText(value) {
    if (typeof value !== "string") return "";
    var text = clean(value);
    if (!text || text.length > 24) return "";
    if (!/^[A-Za-z0-9][A-Za-z0-9 .+-]*$/.test(text)) return "";
    return text;
  }

  function cacheVersion(value) {
    var n = Number(value);
    if (!isFinite(n) || n < 1 || n > 9999 || Math.floor(n) !== n) return "";
    return String(n);
  }

  function safeBase(value) {
    if (typeof value !== "string") return "";
    var base = value.trim();
    if (!base || base.indexOf("..") !== -1 || base.indexOf("\\") !== -1 || base.indexOf("//") !== -1) {
      return "";
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(base)) return "";
    if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(base)) return "";
    if (base.charAt(base.length - 1) !== "/") base += "/";
    return base;
  }

  function mapExtras(source, image, alternate) {
    if (!Array.isArray(source)) return [];
    var seen = {};
    var list = [];
    if (image) seen[image] = true;
    if (alternate) seen[alternate] = true;
    source.forEach(function (entry) {
      if (!entry || typeof entry !== "object") return;
      var file = fileName(entry.image);
      var label = badgeText(entry.label);
      if (!file || !label || seen[file]) return;
      seen[file] = true;
      list.push({ image: file, label: label });
    });
    return list;
  }

  function mapItem(entry, setVersion) {
    if (!entry || typeof entry.id !== "string" || typeof entry.title !== "string") return null;
    var id = entry.id.trim();
    var title = clean(entry.title);
    var image = fileName(entry.image);
    if (!id || !title || !image) return null;
    var alternate = fileName(entry.alternate);
    if (alternate === image) alternate = "";
    var item = {
      id: id,
      title: title,
      image: image,
      alternate: alternate,
      badge: badgeText(entry.badge),
      version: cacheVersion(entry.version) || setVersion || "",
      description: typeof entry.description === "string" ? clean(entry.description) : "",
      hasBack: entry.hasBack === true,
      flag: typeof entry.flag === "string" ? clean(entry.flag) : "",
    };
    var extras = mapExtras(entry.extras, image, alternate);
    if (extras.length) item.extras = extras;
    return item;
  }

  function mapList(source, setVersion) {
    if (!Array.isArray(source)) return [];
    var seen = {};
    var list = [];
    source.forEach(function (entry) {
      var item = mapItem(entry, setVersion);
      if (!item || seen[item.id]) return;
      seen[item.id] = true;
      list.push(item);
    });
    return list;
  }

  var inStoreNumbers = {};
  IN_STORE.forEach(function (value) {
    var n = parseInt(value, 10);
    if (isFinite(n)) inStoreNumbers[String(n)] = true;
  });

  function designNumber(id) {
    var match = String(id).match(/^(\d+)/);
    if (!match) return "";
    return String(parseInt(match[1], 10));
  }

  var queue = [];
  var shirtItems = mapList(window.WINGS_TSHIRTS, "");
  shirtItems.forEach(function (item) {
    var number = designNumber(item.id);
    item.inStore = inStoreNumbers[number] === true;
    item.notNeeded = number === "93";
  });
  if (shirtItems.length) {
    queue.push({
      id: "shirts",
      type: "shirts",
      title: "Shirts",
      imageBase: "../tshirts/",
      version: "",
      items: shirtItems,
    });
  }

  var bookSets = Array.isArray(window.WINGS_COLORING_SETS) ? window.WINGS_COLORING_SETS : [];
  bookSets.forEach(function (set) {
    if (!set || typeof set.id !== "string" || typeof set.title !== "string") return;
    var id = set.id.trim();
    var title = clean(set.title);
    if (!id || !title || !/^[a-z0-9-]+$/.test(id)) return;
    var version = cacheVersion(set.version);
    var items = mapList(set.pages, version);
    if (!items.length) return;
    queue.push({
      id: id,
      type: "books",
      title: title,
      imageBase: "../coloring-review/sets/" + id + "/",
      version: version,
      items: items,
    });
  });

  var otherSets = Array.isArray(window.WINGS_REVIEW_OTHER) ? window.WINGS_REVIEW_OTHER : [];
  otherSets.forEach(function (set) {
    if (!set || typeof set.id !== "string" || typeof set.title !== "string") return;
    var id = set.id.trim();
    var title = clean(set.title);
    if (!id || !title || !/^[a-z0-9-]+$/.test(id)) return;
    var version = cacheVersion(set.version);
    var items = mapList(set.items, version);
    if (!items.length) return;
    queue.push({
      id: id,
      type: "other",
      title: title,
      imageBase: safeBase(set.imageBase),
      version: version,
      items: items,
    });
  });

  window.WINGS_REVIEW_QUEUE = queue;
})();
