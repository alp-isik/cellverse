// What a pixel of a whole painting is. The mask of a view (see tools/painted/) holds these numbers.

export const MATERIAL = {
  sky: 0,
  water: 1,
  rock: 2,
  // Grass and moss: straw in autumn, and snow lies on it first.
  grass: 3,
  // Leaves that turn yellow and fall. Under them lies the bare painting.
  leaf: 4,
  // Needles stay green.
  needle: 5,
  // Walls, roofs, planks, ropes: what people made.
  built: 6,
  // Flowers that are gone in autumn.
  flower: 7,
  // Glass with a lamp behind it.
  window: 8,
  sand: 9,
  wetSand: 10,
  // Water that runs down between stones.
  stream: 11,
  // Trodden stone and planks: snow stays there last.
  path: 12,
  bark: 13,
  // Flat stones that get wet, and mirror what stands on them.
  cobbles: 14,
  // Leaves with nothing but the sky behind them: when they fall, the sky shows between the twigs.
  crown: 15,
  // Bare twigs that reach farther than the leaves: the sky shows there until the leaves fall.
  twig: 16,
  // Leaves of a near tree with far land behind them. The mask holds how far that land is: it shows when they fall. Until then they are
  // as far away as the view says (leavesAway).
  nearLeaf: 17,
  // The same, with a window behind it: its light shows at night when the leaves are gone.
  litLeaf: 18,
};

// How a sprite is drawn.
export const MODE = {
  plain: 0,
  // The dark shape on the ground.
  shadow: 1,
  // Upside down in wet sand or water.
  mirror: 2,
  cloud: 3,
  // One color, with no picture: ropes, a kite string, far birds.
  line: 4,
  // A light that adds itself: a lantern, a firefly.
  glow: 5,
  // Water that runs inside its shape: a wave.
  flow: 6,
  // A tree that stands still at its foot, and moves in the wind at its top.
  sway: 7,
  // Its feet are in tall grass or in shallow water.
  wade: 8,
  // A cloud that churns: smoke, dust, spray, breath in the cold.
  smoke: 9,
  // Its dark glass shines when the lamps are on: a bus, a river boat.
  lit: 10,
};

// This much more for a sprite from the sheet of the puppets (see puppets/sheet.js).
export const PUPPET = 32;
