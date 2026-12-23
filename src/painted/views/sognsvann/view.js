// Sognsvann, a forest lake at the edge of Oslo, from its south beach: the islet with its pines and birches, the wooded hills of
// Nordmarka, and an old pine at our side. No lamp and no house stands here. Places are in units, see engine/grid.js.

export const sognsvann = {
  id: "sognsvann",
  name: "Sognsvann",
  isWhole: true,
  hasBare: true,
  hasLooseTwigs: true,
  // A narrow screen shows the part around this column: the islet and the open lake.
  focus: 190,
  shallow: [0.12, 0.27, 0.33],
  sand: [0.74, 0.6, 0.44],
  horizon: 192.5,
  // The far shore: what stands behind it turns over at its foot.
  mirrorRow: 195.4,
  // We look to the north, 2 degrees, and see 72 degrees of it. The sun is behind us, and only at midnight in June near the hills.
  compass: { middle: 2, wide: 72 },
  air: [0.6, 0.5, 0.42, 16],
  fogReach: 0.09,
  // How far away the birches on the islet are while they have leaves (see nearLeaf in kinds.js).
  leavesAway: 8,
  skyFog: 0.92,
  mist: 0.9,
  hasMistBanks: true,
  autumnRed: 0.12,
  cloudShade: 0.7,
  isFreshWater: true,
  lamps: [],
  loadLife: () => import("./life.js"),
};
