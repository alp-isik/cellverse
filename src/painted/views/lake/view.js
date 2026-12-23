// The lake park: what stands where, and what it is. Places are in units (the picture is 640 x 360 units): x is the left
// edge, foot the row it stands on. The engine does the rest: light, seasons, wind, water, people and animals.

import { KIND, LIGHT } from "../../lake-engine/numbers.js";

const BENCH = { x: 306, foot: 326, width: 38 };
const LAMP = { x: 284, foot: 327 };
const JETTY = { x: 346, foot: 272 };

// Where the art of a quality ("fine" or "pixel") is. Vite gives each file its own name in the build.
function getArt(quality) {
  return {
    picture: new URL(`./${quality}/art.webp`, import.meta.url).href,
    list: new URL(`./${quality}/art.json`, import.meta.url).href,
  };
}

export const lake = {
  id: "lake",
  name: "A lake park",
  getArt,

  // The painted groups: how each stands in the light (look, see engine/colors.js), what the wind does with it, and its
  // autumn. Their layers follow from their order.
  groups: [
    { name: "mountains", look: "mountains", kind: KIND.mountain },
    { name: "shore", look: "shore", kind: KIND.far },
    {
      name: "shoreLeaves",
      palette: "shore",
      look: "shore",
      kind: KIND.far,
      isFarTree: true,
      autumn: { dark: [156, 88, 30], light: [250, 188, 70], share: 0.78 },
    },
    { name: "bank", look: "ground", kind: KIND.ground, leafKind: KIND.grass, isGround: true },
    { name: "reeds", look: "ground", kind: KIND.plant, isGround: true },
    {
      name: "birch",
      look: "near",
      kind: KIND.ground,
      leafKind: KIND.leaf,
      autumn: { dark: [150, 92, 22], light: [255, 208, 62] },
    },
    {
      name: "youngTree",
      look: "near",
      kind: KIND.ground,
      leafKind: KIND.leaf,
      autumn: { dark: [128, 40, 24], light: [246, 122, 44] },
    },
    { name: "spruce", look: "near", kind: KIND.ground, leafKind: KIND.leaf },
    { name: "jetty", look: "things", kind: KIND.front },
    { name: "front", look: "front", kind: KIND.plant },
    { name: "bareTrees", look: "near", kind: KIND.ground },
    { name: "frontDry", look: "front", kind: KIND.plant },
    { name: "things", look: "things", kind: KIND.front },
    { name: "animals", look: "people", kind: KIND.front },
  ],

  // The strips from edge to edge, by the row of their lower edge.
  mountains: { piece: "mountains", foot: 176 },
  shore: { piece: "shore", foot: 184, leaves: "shoreLeaves" },
  water: { piece: "water", top: 184, bottom: 286 },
  // The path lies on these rows of the ground: snow is trodden away there.
  // Its edge is where the water ends: what stands on the water is behind it, what stands on the ground is over it.
  ground: { piece: "bank", foot: 362, edge: 274, bareRows: [84, 102] },
  mistRows: [150, 185],
  // The horizon, for the size of the people and the shadows.
  horizon: 176,
  // The path of the sun and the moon in the app ends behind the forest. Here its end is lifted, so they set on the
  // tree tops.
  sunPath: { top: 80, bottom: 172, lift: 36 },
  // The buildings of a city stand behind the forest, on this row.
  city: { left: 50, foot: 140, width: 540, away: 1, haze: 0.4 },

  // What stands on the near shore. The ones past the edges (below 0, over 640) show only when the camera moves.
  things: [
    { piece: "reeds", x: 204, foot: 278, isLow: true },
    { piece: "cattails", x: 238, foot: 277, isLow: true },
    { piece: "youngTree", winter: "youngTreeBare", x: 474, foot: 312 },
    { piece: "spruce", x: -98, foot: 316 },
    { piece: "youngTree", winter: "youngTreeBare", x: 641, foot: 318 },
    { piece: "birch", winter: "birchBare", x: 6, foot: 322, hasPerches: true },
    { piece: "spruce", x: 530, foot: 323 },
    { piece: "bench", ...BENCH },
    { piece: "lamp", ...LAMP, light: LIGHT.lamp },
  ],
  frontPlants: [
    { piece: "plantsRight", winter: "plantsRightDry", x: -140, foot: 366 },
    { piece: "plantsLeft", winter: "plantsLeftDry", x: -18, foot: 364 },
    { piece: "plantsRight", winter: "plantsRightDry", x: 524, foot: 366 },
    { piece: "plantsLeft", winter: "plantsLeftDry", x: 642, foot: 364 },
  ],
  // The boat is painted on the same piece as the jetty. It rocks, so it becomes a thing of its own. All places here are in
  // units of the piece. outline: the edge of the boat. middle: the point it rocks around. move: how far it lies from its
  // painted place, so there is water between it and the bank. rope: from the post to the bow. painted: the box of the
  // painted rope, which goes.
  jetty: {
    piece: "jetty",
    ...JETTY,
    lantern: { x: 67, y: 11, width: 3, height: 3 },
  },
  boat: {
    outline: [
      [58.6, 41],
      [60.6, 37.4],
      [69.8, 32.4],
      [73, 30],
      [77.6, 27.6],
      [80, 20],
      [108, 20],
      [108, 60],
      [66, 60],
      [64, 53],
      [60.4, 46.2],
    ],
    middle: { x: 82, y: 45 },
    move: { x: 3, y: -8 },
    rope: { from: { x: 48.6, y: 45 }, to: { x: 62.4, y: 46.5 }, sag: 6 },
    painted: { x: 49.6, y: 46, width: 13, height: 9 },
  },

  // The lamps. halo: the light in the air, pool: the light on the ground, each { x, y, width, height } from its middle.
  lamps: [
    { halo: [292, 272, 26, 26], pool: [292, 332, 118, 46], power: [3.6, 5.4] },
    { halo: [414, 230, 34, 28], pool: [406, 252, 66, 26], power: [4, 3.4] },
    { halo: [391, 162, 26, 17], pool: [391, 166, 24, 10], power: [2.6, 0.6], isFar: true },
  ],
  // Glass that shines, in units of its piece.
  windows: [
    { x: 387, y: 51, width: 2, height: 2 },
    { x: 395, y: 51, width: 2, height: 2 },
  ],
  // Light of lamps on the water: from which row down, and how wide there and at the near shore.
  lampPaths: [
    { x: 391, top: 1, far: 3, near: 13, fill: 0.8, isFar: true },
    { x: 419, top: 50, far: 9, near: 26, fill: 0.9 },
  ],
  chimney: { x: 402, y: 146 },
  // Where leaves come down in autumn: under which part of a crown, and the first of their colors.
  crowns: [
    {
      left: 14,
      right: 154,
      top: 200,
      bottom: 270,
      ground: 322,
      count: 20,
      color: 0,
      colorCount: 2,
    },
    {
      left: 480,
      right: 530,
      top: 255,
      bottom: 280,
      ground: 312,
      count: 7,
      color: 2,
      colorCount: 1,
    },
  ],
  // The branch of the owl, the way of the squirrel and the seat of the frog.
  owl: { x: 588, y: 246, foot: 323 },
  squirrel: { from: 548, to: 96, foot: 318 },
  frog: { x: 224, foot: 279 },
  ducks: [
    { name: "drake", x: 296, foot: 247, reach: 44, seed: 11 },
    { name: "duck", x: 226, foot: 254, reach: 40, seed: 23 },
  ],

  // Where in the lake a fish can jump.
  fishWater: { left: 190, right: 470 },

  // The rows of the feet on the path. Who goes to the left walks a bit closer to us.
  path: { right: 339, left: 344 },
  // Where people stop, and their way there from the path.
  places: {
    bench: {
      way: [
        { x: BENCH.x + BENCH.width + 16, foot: 334 },
        { x: BENCH.x + BENCH.width + 5, foot: 324 },
        { x: BENCH.x + 19, foot: 323 },
      ],
      seats: [
        { x: BENCH.x + 27, foot: BENCH.foot - 1 },
        { x: BENCH.x + 11, foot: BENCH.foot - 1 },
      ],
    },
    shore: {
      way: [
        { x: 214, foot: 326 },
        { x: 196, foot: 292 },
      ],
      face: 1,
      spread: -13,
    },
    jetty: {
      way: [
        { x: 356, foot: 318 },
        { x: 352, foot: 277 },
        { x: 392, foot: 251 },
      ],
      face: -1,
      spread: -11,
    },
  },
};
