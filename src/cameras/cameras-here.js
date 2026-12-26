// The cameras that stand on the same spot share one dot. Which ones they are is worked out from the places of the cameras that are here
// now, of all lists that show, only for the one dot or the one camera that somebody looks at.
//
// From the nearest height two dots so close would touch, so only the more important one ever shows (dot-gaps.js). A camera without a dot
// of its own belongs to the nearest one that has one.
import { EARTH_KM, toSpherePoint } from "../globe/sphere.js";

export const SPOT_KM = 0.55;
// On a ball of size 1.
const SPOT = SPOT_KM / EARTH_KM;
// A camera can give way to one that gives way too, so its dot may stand a bit farther away.
const REACH = 3 * SPOT;

// All cameras of the lists closer than this to a point: { camera, point, hasDot }.
function listAround(lists, [x, y, z], reach) {
  return lists.flatMap(({ cameras: { all, points }, dots }) => {
    const around = [];
    for (let i = 0; i < all.length; i++) {
      const point = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
      const away = (point[0] - x) ** 2 + (point[1] - y) ** 2 + (point[2] - z) ** 2;
      if (away < reach ** 2) {
        around.push({ camera: all[i], point, hasDot: dots.getGap(i) >= SPOT });
      }
    }
    return around;
  });
}

const getWay = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Of the ones with a dot, the nearest one. Of two just as near, always the same one.
function findDot(withDot, point) {
  let nearest = null;
  let least = REACH;
  for (const one of withDot) {
    const way = getWay(one.point, point);
    if (way < least) {
      least = way;
      nearest = one.camera.id;
    }
  }
  return nearest;
}

// The cameras that share a dot with this one, and itself, always in the same order. lists: { cameras, dots } of each list that shows.
export function findCamerasHere(lists, camera) {
  const point = toSpherePoint(camera.latitude, camera.longitude);
  const around = listAround(lists, point, 3 * REACH);
  const withDot = around.filter(({ hasDot }) => hasDot);
  // Of two dots just as near, its own point in the list finds the same one again.
  const listed = around.find((one) => one.camera.id === camera.id);
  const dot = findDot(withDot, listed?.point ?? point);
  const here = around.filter((one) => findDot(withDot, one.point) === dot);
  return dot !== null && listed ? here.map((one) => one.camera) : [camera];
}

// The one after this camera, and after the last one the first one again.
export function getNextHere(here, camera) {
  const index = here.findIndex(({ id }) => id === camera.id);
  return here[(index + 1) % here.length];
}
