// Where the parts of the world stand, for the files that need it: the seasons in order, the joins
// between them, and the cape pier where the boat docks. It needs only the screen size and the shore
// trees, so it loads early, and the files that use it do not need each other while they load.

import { WIDTH } from "./drawing/canvas.js";
import { SHORE_OVERHANG } from "./plants/far-forest.js";

// The seasons in the order they stand in the world, from left to right. After spring comes summer again.
export const SEASON_ORDER = ["summer", "autumn", "winter", "spring"];

// The scenes of the world for the shown place, left to right, by their name in SCENES (see scene-table.js).
// Mostly one scene per season, in the order of SEASON_ORDER. A place with no snowy winter has no winter
// in its world (see climate.js). A place with summer all year gets more than one summer scene, like the
// beach and the bay. The camera sets it in each frame.
let sceneRing = SEASON_ORDER;

export function getSceneRing() {
  return sceneRing;
}

export function setSceneRing(ring) {
  sceneRing = ring;
}

// How wide a join is, in grid steps: half a screen.
export const JOIN_WIDTH = 160;

// From one season to the next in the world, in grid steps: a season and the join after it.
export const WORLD_SPACING = WIDTH + JOIN_WIDTH;

// How far the land of the other season reaches into a join with summer, in grid steps from that
// season's edge. Summer's left edge is open sea, so there the land ends halfway, in a cape.
export const LAND_REACH_TO_OPEN_SEA = 80;

// A small wooden pier at the tip of the cape in the join between spring and summer. It goes out from
// the end of the far shore into the sea, on posts. The sailboat docks at its end (see sailboat.js).
// In join x. The far shore's rows end SHORE_OVERHANG past the coast.
export const CAPE_PIER = { fromX: LAND_REACH_TO_OPEN_SEA + SHORE_OVERHANG - 1, length: 12 };
