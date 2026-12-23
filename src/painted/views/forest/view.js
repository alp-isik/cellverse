// Deep in an old forest: a hanging bridge between two giant trees, over a gorge with a stream. There is no sky and no
// horizon. Places are in units, see engine/grid.js.

export const forest = {
  id: "forest",
  name: "A forest stream",
  isWhole: true,
  hasBare: true,
  walkers: ["people"],
  // A narrow screen shows the part around this column: the bridge, with the owl or the stream.
  focus: 330,
  // The floor of the gorge runs up to this row.
  horizon: 262,
  air: [0.4, 0.6, 0.7, 60],
  // How fast fog hides what is farther away.
  fogReach: 0.2,
  mist: 0.7,
  lamps: [
    { x: 162, y: 168, radius: 66, power: 0.9 },
    { x: 541.5, y: 168, radius: 66, power: 0.9 },
  ],
  // How dark the shadows of clouds are.
  cloudShade: 0,
  loadLife: () => import("./life.js"),
};
