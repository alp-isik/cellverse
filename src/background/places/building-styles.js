// The building styles of the skyline, picked for each place with pickPlaceStyle (see place-style.js):
// the city's own style, else its country's, else its region's, else the general style.
// A style has:
//   name: a name for the cache, different for each style
//   spacing: each building has a place this many grid steps wide in the world
//   emptyShare: how many places have no building, so the far forest shows between them
//   inRows: true for houses side by side with no gap, like Bryggen in Bergen or a Paris street
//   kinds: the kinds of building (see building-pictures.js), each with a weight (how often it comes),
//     its own colors and its options
// The colors of a kind: walls and roofs are lists, and each building takes one of them. trim is for
// frames and ledges, glass for the windows, rail for balcony rails, shutter for shutters, and neons for
// the lit signs. A kind without them gets the colors in DEFAULT_COLORS (see skyline.js).

// Wooden houses in the colors of Norway: white, Falu red, yellow and ochre.
const NORWAY_WOODEN_HOUSES = {
  kind: "wooden-house",
  widths: [12, 16],
  floors: [2, 3],
  frontGableShare: 0.5,
  boards: true,
  walls: ["#efebe0", "#9a3226", "#ddb247", "#c88a3c", "#b9c4c4"],
  roofs: ["#3b3e44", "#7f3a2e", "#2c2d32"],
  trim: "#f6f3ea",
};

// Stone blocks of flats in soft colors, like the old streets of Oslo and Stockholm.
const NORDIC_STONE_BLOCKS = {
  kind: "stone-block",
  widths: [14, 18],
  floors: [4, 5],
  roof: "hip",
  chimneys: true,
  shops: true,
  walls: ["#e1c59a", "#d6b0a0", "#c7cfbd", "#e6d8bb", "#c9a77e"],
  roofs: ["#4a4f56", "#5f7a6e"],
  trim: "#f1ebdd",
};

const NORWAY = {
  name: "norway",
  spacing: 7,
  emptyShare: 0.12,
  kinds: [
    { ...NORWAY_WOODEN_HOUSES, weight: 4 },
    { ...NORDIC_STONE_BLOCKS, weight: 2 },
  ],
};

// Oslo: old stone blocks, a few slim new towers like the Barcode row, and wooden houses.
const OSLO = {
  name: "oslo",
  spacing: 7,
  emptyShare: 0.1,
  kinds: [
    { ...NORDIC_STONE_BLOCKS, weight: 4 },
    {
      kind: "glass-tower",
      weight: 1,
      widths: [8, 10],
      heights: [26, 34],
      walls: ["#2f3439", "#d9d8d0", "#6b737a"],
      glass: "#7d96ac",
      trim: "#e8e8e2",
    },
    { ...NORWAY_WOODEN_HOUSES, weight: 1 },
  ],
};

// Bergen: the colorful wooden rows of Bryggen on the water, the gables to the sea.
const BERGEN = {
  name: "bergen",
  spacing: 6,
  emptyShare: 0.06,
  inRows: true,
  kinds: [
    {
      kind: "wooden-house",
      weight: 1,
      widths: [12, 12],
      floors: [2, 3],
      frontGableShare: 1,
      boards: true,
      walls: ["#a5322a", "#d9a23f", "#efe8da", "#c4582c", "#e3c66c", "#7d2b23"],
      roofs: ["#38393e", "#5b3b31"],
      trim: "#f5f1e7",
    },
  ],
};

// Paris and France: cream stone with iron balconies, steep grey roofs and chimney pots, shops at the
// bottom, side by side along the streets.
const FRANCE = {
  name: "france",
  spacing: 8,
  emptyShare: 0.05,
  inRows: true,
  kinds: [
    {
      kind: "stone-block",
      weight: 1,
      widths: [16, 16],
      floors: [5, 6],
      roof: "mansard",
      balconies: true,
      shops: true,
      walls: ["#e6d8bc", "#dccdaf", "#eee2c9"],
      roofs: ["#6e7b89", "#5f6b78"],
      trim: "#f4eddc",
      rail: "#2b2b30",
    },
  ],
};

// Italy and the south of Europe: warm ochre and terracotta walls, green shutters, red tile roofs.
const SOUTHERN_EUROPE = {
  name: "southern-europe",
  spacing: 7,
  emptyShare: 0.08,
  kinds: [
    {
      kind: "stone-block",
      weight: 1,
      widths: [14, 18],
      floors: [3, 5],
      roof: "hip",
      shutters: true,
      chimneys: true,
      walls: ["#d9a35a", "#c9773f", "#e3c08a", "#b85c38", "#e8d2a8"],
      roofs: ["#a9533a", "#b8623e"],
      trim: "#efe3c8",
      shutter: "#4d6b45",
    },
  ],
};

// Britain: brick and pale stone, grey slate roofs with chimneys, and a few glass towers.
const BRITAIN = {
  name: "britain",
  spacing: 7,
  emptyShare: 0.1,
  kinds: [
    {
      kind: "stone-block",
      weight: 4,
      widths: [14, 18],
      floors: [3, 5],
      roof: "hip",
      chimneys: true,
      shops: true,
      walls: ["#8e4a36", "#9c5a42", "#7a3e30", "#cbb99c"],
      roofs: ["#474b53"],
      trim: "#ece6da",
    },
    {
      kind: "glass-tower",
      weight: 1,
      widths: [10, 14],
      heights: [32, 44],
      walls: ["#46596a", "#5b6c7b"],
      glass: "#86a3bd",
      trim: "#d0dae2",
    },
  ],
};

// The west of Europe: stone and brick blocks with slate roofs, and a few new towers.
const WESTERN_EUROPE = {
  name: "western-europe",
  spacing: 7,
  emptyShare: 0.1,
  kinds: [
    {
      kind: "stone-block",
      weight: 4,
      widths: [14, 18],
      floors: [4, 5],
      roof: "hip",
      chimneys: true,
      shops: true,
      walls: ["#d9ccb2", "#a35d45", "#c9b796", "#e4dccb"],
      roofs: ["#4b4f57", "#8a4632"],
      trim: "#efe9dc",
    },
    {
      kind: "glass-tower",
      weight: 1,
      widths: [10, 14],
      heights: [30, 40],
      walls: ["#46596a"],
      glass: "#86a3bd",
      trim: "#d0dae2",
    },
  ],
};

// Turkey: blocks of flats in white and sand colors with stacks of balconies and red tile roofs.
// Mosques, churches and temples come only as a landmark (Alp, 2026-11-25), so a city is not full of
// them.
const TURKEY = {
  name: "turkey",
  spacing: 7,
  emptyShare: 0.06,
  kinds: [
    {
      kind: "apartment-block",
      weight: 6,
      widths: [12, 18],
      floors: [4, 7],
      roof: "mixed",
      hipRoofShare: 0.6,
      balconyShare: 0.6,
      shops: true,
      walls: ["#ece6da", "#e2d3b8", "#d9c3a5", "#efe0c8", "#c9b9a6", "#e8d0c0"],
      roofs: ["#b5533a", "#a6452f"],
      trim: "#f6f3ec",
    },
  ],
};

// The Middle East: flat roofs with water tanks and walls in sand colors.
const MIDDLE_EAST = {
  name: "middle-east",
  spacing: 7,
  emptyShare: 0.08,
  kinds: [
    {
      kind: "apartment-block",
      weight: 5,
      widths: [12, 18],
      floors: [3, 6],
      roof: "flat",
      balconyShare: 0.4,
      shops: true,
      walls: ["#e0cfa8", "#d6c094", "#eadcbc", "#cdb48a"],
      trim: "#f2e9d6",
    },
  ],
};

// Eastern Europe: long blocks of flats from panels, with balconies, and old stone blocks.
const EASTERN_EUROPE = {
  name: "eastern-europe",
  spacing: 8,
  emptyShare: 0.1,
  kinds: [
    {
      kind: "apartment-block",
      weight: 3,
      widths: [16, 22],
      floors: [6, 9],
      roof: "flat",
      balconyShare: 0.5,
      walls: ["#c9c6bd", "#b7bcc0", "#d8c9a8", "#c2cdb8"],
      trim: "#e6e4de",
    },
    {
      kind: "stone-block",
      weight: 2,
      widths: [14, 18],
      floors: [3, 5],
      roof: "hip",
      shops: true,
      walls: ["#e2cfa4", "#cfb7a0", "#d8d2c0"],
      roofs: ["#8a4632", "#4b4f57"],
      trim: "#efe9dc",
    },
  ],
};

// The United States: towers of glass and old stone towers, with low brick buildings between them.
const UNITED_STATES = {
  name: "united-states",
  spacing: 7,
  emptyShare: 0.06,
  kinds: [
    {
      kind: "glass-tower",
      weight: 3,
      widths: [10, 16],
      heights: [34, 50],
      walls: ["#3f5568", "#56687a", "#2f3b48"],
      glass: "#7f9cb8",
      trim: "#c8d4e0",
    },
    {
      kind: "stone-tower",
      weight: 2,
      widths: [12, 16],
      heights: [34, 50],
      walls: ["#c9b79a", "#b39a7a", "#8f735b"],
      glass: "#4f5d70",
      trim: "#e2d8c4",
    },
    {
      kind: "stone-block",
      weight: 1,
      widths: [12, 16],
      floors: [3, 5],
      roof: "flat",
      shops: true,
      walls: ["#9a5440", "#8a4a3a", "#b0846a"],
      trim: "#d8cdb8",
    },
  ],
};

// Japan: dense towers with lit signs, white blocks of flats with balconies, and low houses with dark
// tiled roofs.
const JAPAN = {
  name: "japan",
  spacing: 6,
  emptyShare: 0.04,
  kinds: [
    {
      kind: "glass-tower",
      weight: 2,
      widths: [10, 14],
      heights: [30, 44],
      neon: true,
      walls: ["#cfd2d4", "#b4b9bd", "#8e969c"],
      glass: "#566679",
      trim: "#eef0f0",
      neons: ["#ff4f7a", "#4fd8ff", "#ffcf4f"],
    },
    {
      kind: "apartment-block",
      weight: 2,
      widths: [12, 16],
      floors: [5, 8],
      roof: "flat",
      balconyShare: 0.9,
      walls: ["#e8e6e0", "#d8d4cb", "#c9c2b5"],
      trim: "#f4f3ef",
    },
    {
      kind: "japanese-house",
      weight: 3,
      widths: [10, 14],
      floors: [1, 2],
      walls: ["#ebe6da", "#8a6a4c", "#d8d2c4"],
      roofs: ["#3e4650", "#2f3540"],
      trim: "#f2eee4",
    },
  ],
};

// East Asia: dense towers with lit signs and tall blocks of flats.
const EAST_ASIA = {
  name: "east-asia",
  spacing: 6,
  emptyShare: 0.04,
  kinds: [JAPAN.kinds[0], { ...JAPAN.kinds[1], floors: [7, 10], weight: 3 }],
};

// The general style, for a place with no style of its own: stone blocks, blocks of flats, glass
// towers, and now and then a crane.
const GENERAL = {
  name: "general",
  spacing: 7,
  emptyShare: 0.1,
  kinds: [
    {
      kind: "stone-block",
      weight: 3,
      widths: [12, 16],
      floors: [3, 6],
      roof: "flat",
      shops: true,
      walls: ["#b9a88f", "#9a8a78", "#a7654c", "#c4b8a2"],
      trim: "#ddd6c8",
    },
    {
      kind: "apartment-block",
      weight: 2,
      widths: [14, 18],
      floors: [5, 8],
      roof: "flat",
      balconyShare: 0.4,
      walls: ["#cfc8bc", "#a9b0b4", "#d8cdb5"],
      trim: "#eeeae2",
    },
    {
      kind: "glass-tower",
      weight: 2,
      widths: [10, 14],
      heights: [30, 44],
      walls: ["#3f5468", "#56687a"],
      glass: "#7f9cb8",
      trim: "#c8d4e0",
    },
    { kind: "crane", weight: 0.3, walls: ["#e0b52e"] },
  ],
};

export const BUILDING_STYLES = {
  cities: {
    "NO/Oslo": OSLO,
    "NO/Bergen": BERGEN,
  },
  countries: {
    NO: NORWAY,
    FR: FRANCE,
    IT: SOUTHERN_EUROPE,
    GB: BRITAIN,
    TR: TURKEY,
    US: UNITED_STATES,
    JP: JAPAN,
  },
  regions: {
    nordic: NORWAY,
    "western-europe": WESTERN_EUROPE,
    "southern-europe": SOUTHERN_EUROPE,
    "eastern-europe": EASTERN_EUROPE,
    "middle-east": MIDDLE_EAST,
    "east-asia": EAST_ASIA,
    "north-america": UNITED_STATES,
  },
  general: GENERAL,
};
