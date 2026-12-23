// The steppe, as around Konya, Astana or Ulaanbaatar: a huge sky over an endless plain, with an old stone fountain, one
// lone tree, a line of poles beside a dirt road, and a railway. It is green for a short time in spring, then gold, and
// white in winter. Places are in units, see engine/grid.js.

export const steppe = {
  id: "steppe",
  name: "A steppe",
  isWhole: true,
  hasBare: true,
  puppets: ["people", "sheep", "kangal", "horse"],
  // Green, gold and snow follow the warmth and the rain of each month (see getSteppeYear in season-stage.js).
  isSteppe: true,
  // A narrow screen shows the part around this column: the lone tree, the road and the poles.
  focus: 330,
  horizon: 257,
  // A big city lies on the plain before the far mountain.
  city: { left: 5, foot: 259, width: 175, away: 34, haze: 0.4 },
  air: [0.6, 0.62, 0.7, 22],
  fogReach: 0.2,
  skyFog: 0.92,
  mist: 0.5,
  lamps: [],
  cloudShade: 1,
  loadLife: () => import("./life.js"),
};
