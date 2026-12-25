// All cameras that the globe knows, and the questions about them: which one has this address, which one is near, which is next.
//
// A camera is plain data, the same for every source:
//   id: its address in the app. name: the town or the place. spot: where it stands there, as one line of text.
//   before: the word before its name, "at" or "on". Without it: "in".
//   latitude, longitude, zone: where it is, and its time zone.
//   smallPicture, fullPicture: the web addresses of the latest picture. smallPicture is null when there is none.
//   isImageOnly: true when the source lets a page show its pictures, but not read them or their time.
//   source: { name, link, license, licenseLink }, for the credit line.
//   crop: most cameras have none. { top, right, bottom, left }, each one optional, in percent of the picture: this edge lies outside
//     of the screen. Only for a loud bar or badge, and at most 10, so little of the picture is lost.
//   focus: where the best part of the picture is, from 0 (left) to 1 (right), for a phone held upright.
//   isGood, isGoodAtNight: random and the tour go there, and also in the dark.
import { findNearest, toPoints } from "../globe/sphere.js";
import { getSunHeight } from "../globe/sun.js";

// With the sun this far under the horizon, a camera still sees something without lamps.
const DUSK_DEGREES = -6;
const MOST_OF_A_SOURCE = 3;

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
  let last = null;

  const isWorthALook = (camera, date) =>
    camera.isGoodAtNight || getSunHeight(date, camera) > DUSK_DEGREES;

  // A new row of good cameras in a mixed order, with only a few of each source, so no country fills the tour.
  function mixRow() {
    const counts = new Map();
    return shuffle(good).filter(({ source }) => {
      const count = (counts.get(source) ?? 0) + 1;
      counts.set(source, count);
      return count <= MOST_OF_A_SOURCE;
    });
  }

  // The next one of the good cameras, if possible not of the same source as the last one. In the dark: only the ones with light.
  function getNextGood(date) {
    let open = row.filter((camera) => isWorthALook(camera, date));
    if (open.length === 0) {
      row = mixRow();
      open = row.filter((camera) => isWorthALook(camera, date));
    }
    last = open.find(({ source }) => source !== last?.source) ?? open[0];
    row.splice(row.indexOf(last), 1);
    return last;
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
  const [{ CAMERAS_OF_THE_WORLD }, { CAMERAS_OF_FINLAND }] = await Promise.all([
    import("./world.js"),
    import("./finland/finland.js"),
  ]);
  return createCameras([...CAMERAS_OF_THE_WORLD, ...CAMERAS_OF_FINLAND]);
}
