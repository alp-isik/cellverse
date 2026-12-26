// A walk from camera to camera. Each step goes to the nearest camera that the walk has not seen yet, counted from the camera where it
// STARTED: so it fills the town first and slowly goes wider, and two cameras never send the visitor back and forth.
//
// The trail holds the cameras as they came. A list that comes later changes only what lies after its end.
import { findNearest } from "../globe/sphere.js";

// getLists: gives { cameras } of each list that shows. mayShow(camera): false for one that the walk passes by.
export function createWalk(getLists, mayShow) {
  let trail = [];
  let index = 0;
  let seen = new Set();
  // The place in the trail of a step that was asked for, and its camera, until that camera shows.
  let asked = null;

  function findNew() {
    let best = null;
    let least = Infinity;
    for (const { cameras } of getLists()) {
      const { all, points } = cameras;
      const isAsked = (i) => !seen.has(all[i].id) && mayShow(all[i]);
      const { index: found, km } = findNearest(points, trail[0], isAsked);
      if (km < least && found < all.length && isAsked(found)) {
        best = all[found];
        least = km;
      }
    }
    return best;
  }

  return {
    // The camera after the one on the screen, or null when all are seen.
    findNext: () => (trail.length === 0 ? null : (trail[index + 1] ?? findNew())),
    // The camera before it, or null at the start.
    getBefore: () => trail[index - 1] ?? null,
    hasSteps: () => trail.length > 1,
    ask(camera, step) {
      asked = { camera, index: index + step };
    },
    // Hears each camera that shows, or null for the globe. One that nobody asked the walk for starts a new walk.
    // Gives "step", "new", or "same" when nothing changed.
    arrive(camera) {
      const step = asked;
      asked = null;
      if (camera !== null && step?.camera.id === camera.id) {
        index = step.index;
        trail[index] = camera;
        seen.add(camera.id);
        return "step";
      }
      if (camera !== null && trail[index]?.id === camera.id) {
        return "same";
      }
      trail = camera === null ? [] : [camera];
      index = 0;
      seen = new Set(trail.map(({ id }) => id));
      return "new";
    },
  };
}
