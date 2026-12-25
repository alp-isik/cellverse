// All cameras that the globe knows, and the questions about them: which one has this address, which one is near, which is next.
//
// A camera is plain data, the same for every source:
//   id: its address in the app. name: the town or the place. spot: where it stands there, as one line of text.
//   latitude, longitude, zone: where it is, and its time zone.
//   smallPicture, fullPicture: the web addresses of the latest picture.
//   source: { name, link, license, licenseLink }, for the credit line.
//   crop: most cameras have none. { top, right, bottom, left }, each one optional, in percent of the picture: this edge lies outside
//     of the screen. Only for a loud bar or badge, and at most 10, so little of the picture is lost.
//   focus: where the best part of the picture is, from 0 (left) to 1 (right), for a phone held upright.
//   isGood, isGoodAtNight: random and the tour go there, and also in the dark.
import { findNearest, toPoints } from "../globe/sphere.js";
import { getSunHeight } from "../globe/sun.js";

// With the sun this far under the horizon, a camera still sees something without lamps.
const DUSK_DEGREES = -6;

function shuffle(list) {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
}

export function createCameras(all) {
  const points = toPoints(all);
  const good = all.filter(({ isGood }) => isGood);
  const goodPoints = toPoints(good);
  const byAddress = new Map(all.map((camera) => [camera.id, camera]));
  let row = [];

  const isWorthALook = (camera, date) =>
    camera.isGoodAtNight || getSunHeight(date, camera) > DUSK_DEGREES;

  // The next one of the good cameras, in a mixed order, each one once before one comes back. In the dark: only the ones with light.
  function getNextGood(date) {
    if (!row.some((camera) => isWorthALook(camera, date))) {
      row = shuffle(good);
    }
    const at = row.findIndex((camera) => isWorthALook(camera, date));
    return row.splice(at, 1)[0];
  }

  return {
    all,
    points,
    getNextGood,
    findByAddress: (id) => byAddress.get(id) ?? null,
    findNearest(place) {
      const { index, km } = findNearest(points, place);
      return { camera: all[index], km };
    },
    // The camera to show for a town: a good one when one is so near, else the nearest one, or null.
    findInTown(place, mostKm) {
      const best = findNearest(goodPoints, place);
      const nearest = findNearest(points, place);
      if (best.km < mostKm) {
        return good[best.index];
      }
      return nearest.km < mostKm ? all[nearest.index] : null;
    },
  };
}

export async function loadCameras() {
  const { CAMERAS_OF_FINLAND } = await import("./finland/finland.js");
  return createCameras(CAMERAS_OF_FINLAND);
}
