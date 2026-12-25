// All cameras that the globe knows, and the questions about them: which one has this address, which one is near, which is next.
//
// A camera is plain data, the same for every source:
//   id: its address in the app. name: the town or the place. spot: where it stands there, as one line of text.
//   before: the word before its name, "at" or "on". Without it: "in".
//   latitude, longitude, zone: where it is, and its time zone.
//   smallPicture, fullPicture: the web addresses of the latest picture. smallPicture is null when there is none.
//   isImageOnly: true when the source lets a page show its pictures, but not read them or their time.
//   isNamedInPage: true when each picture has a new address. Then fullPicture is the page that names the newest one first.
//   source: { name, link, license, licenseLink }, for the credit line.
//   crop: most cameras have none. { top, right, bottom, left }, each one optional, in percent of the picture: this edge lies outside
//     of the screen. Only for a loud bar or badge, and at most 10, so little of the picture is lost.
//   isNeverCropped: true when the license asks for the whole picture. Then a small tile shows all of it too.
//   focus: where the best part of the picture is, from 0 (left) to 1 (right), for a phone held upright.
//   isWhole: true when the source asks that its picture always shows whole. Then it never fills the window by losing an edge.
//   page: the web page of this camera, when the source asks that a click on the picture opens it. The credit goes there too.
//   everyMinutes: { day, night }, how often the source takes a new picture, when its terms count that. It is not asked more often.
//   isGood, isGoodAtNight: random and the tour go there, and also in the dark.
import { findNearest, toPoints } from "../globe/sphere.js";
import { getSunHeight } from "../globe/sky/sun.js";

// With the sun this far under the horizon, a camera still sees something without lamps.
const DUSK_DEGREES = -6;
const MOST_OF_A_SOURCE = 3;
const MIX_TRIES = 100;

function shuffle(list) {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
}

// mayShow(camera): random and the tour pass by a camera that may not show yet.
export function createCameras(all, mayShow = () => true) {
  const points = toPoints(all);
  const good = all.filter(({ isGood }) => isGood);
  const goodPoints = toPoints(good);
  const byAddress = new Map(all.map((camera) => [camera.id, camera]));
  let row = [];
  let last = null;

  const isWorthALook = (camera, date) =>
    mayShow(camera) && (camera.isGoodAtNight || getSunHeight(date, camera) > DUSK_DEGREES);

  // A few of each source, so no country fills the tour.
  function takeAFew(list) {
    const counts = new Map();
    return list.filter(({ source }) => {
      const count = (counts.get(source) ?? 0) + 1;
      counts.set(source, count);
      return count <= MOST_OF_A_SOURCE;
    });
  }

  const hasNeighbors = (list) => list.some(({ source }, i) => source === list[i + 1]?.source);

  // A new row of the good cameras that see something now, in a mixed order without two of the same source side by side.
  function mixRow(date) {
    const open = good.filter((camera) => isWorthALook(camera, date));
    // Mixed again after the choice, or a source with many cameras would fill the start of the row.
    const mix = () => shuffle(takeAFew(shuffle(open)));
    let mixed = mix();
    // With only one or two sources there may be no such order.
    for (let i = 0; i < MIX_TRIES && hasNeighbors([last ?? {}, ...mixed]); i++) {
      mixed = mix();
    }
    return mixed;
  }

  // The next one of the good cameras. In the dark: only the ones with light.
  function getNextGood(date) {
    row = row.filter((camera) => isWorthALook(camera, date));
    if (row.length === 0) {
      row = mixRow(date);
    }
    last = row.shift();
    return last;
  }

  // A camera that was chosen some time ago can be on the screen by now, or in the dark.
  const isStillNext = (camera, here, date) => camera !== here && isWorthALook(camera, date);

  return {
    all,
    points,
    getNextGood,
    isStillNext,
    findByAddress: (id) => byAddress.get(id) ?? null,
    // isAsked: gets the number of a camera in the list, and says if it counts.
    findNearest(place, isAsked) {
      const { index, km } = findNearest(points, place, isAsked);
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
  const [
    { CAMERAS_OF_THE_WORLD },
    { CAMERAS_OF_AMERICA },
    { CAMERAS_OF_FINLAND },
    { CAMERAS_OF_JAPAN },
  ] = await Promise.all([
    import("./world.js"),
    import("./america/america.js"),
    import("./finland/finland.js"),
    import("./japan/japan.js"),
  ]);
  return createCameras([
    ...CAMERAS_OF_THE_WORLD,
    ...CAMERAS_OF_AMERICA,
    ...CAMERAS_OF_FINLAND,
    ...CAMERAS_OF_JAPAN,
  ]);
}
