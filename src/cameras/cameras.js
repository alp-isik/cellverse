// All cameras that the globe knows, and the questions about them: which one has this address, which one is near, which is next.
//
// A camera is plain data, the same for every source:
//   id: its address in the app. name: the town or the place. spot: where it stands there, as one line of text.
//   before: the word before its name, "at" or "on". Without it: "in".
//   latitude, longitude, zone: where it is, and its time zone.
//   smallPicture, fullPicture: the web addresses of the latest picture. smallPicture is null when there is none.
//   isImageOnly: true when the source lets a page show its pictures, but not read them or their time.
//   isNamedInPage: true when each picture has a new address. Then fullPicture is the page that names the newest one first.
//   downSign: { page, words }, for a source that shows a notice in place of the picture of a camera that is down. The page tells about
//     this camera, and has these words while it is down.
//   isBlackWhenDown: true when the source sends a black picture for a camera that is down.
//   isWhiteWhenDown: true when the source sends a white card with a few words for a camera that is down.
//   cardWidth: the width of the notice that the source sends for a camera that is down, when no real picture is so narrow.
//   timeHeader: the header of the answer with the time of the picture, when it is not "last-modified".
//   source: { name, link, license, licenseLink }, for the credit line.
//   crop: most cameras have none. { top, right, bottom, left }, each one optional, in percent of the picture: this edge lies outside
//     of the screen. Only for a loud bar or badge, and at most 10, so little of the picture is lost.
//   focus: where the best part of the picture is, from 0 (left) to 1 (right), for a phone held upright. Without it: the middle.
//   isWhole: true when the source or its license asks for the whole picture. Then it never fills the window or a small tile by losing
//     an edge. Nothing more: what else a source asks for has a field of its own, as the next two.
//   page: the web page of this camera, when the source asks that a click on the picture opens it. The credit goes there too.
//   everyMinutes: { day, night }, how often the source takes a new picture, when its terms count that. It is not asked more often.
//   video: the address of an open stream (HLS) of this camera, that a page on another domain may load. It plays in place of the full
//     picture, and the picture shows where it does not play. No crop lies on it.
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
  // The one that was given last, and the one before it.
  let last = null;
  let before = null;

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

  // The next one of the good cameras, from another source than the last. In the dark: only the ones with light.
  function getNextGood(date) {
    before = last;
    const isOther = ({ source }) => source !== before?.source;
    row = row.filter((camera) => isWorthALook(camera, date));
    if (!row.some(isOther)) {
      const mixed = mixRow(date);
      row = row.length === 0 || mixed.some(isOther) ? mixed : row;
    }
    // With only one source there is no other: then the first one.
    [last] = row.splice(Math.max(0, row.findIndex(isOther)), 1);
    return last;
  }

  // When the last one shows nothing: another one in its place. The source of the one before it, still on the screen, does not come again.
  function getAnotherGood(date) {
    last = before;
    return getNextGood(date);
  }

  // A camera that was chosen some time ago can be on the screen by now, or in the dark.
  const isStillNext = (camera, here, date) => camera !== here && isWorthALook(camera, date);

  return {
    all,
    points,
    getNextGood,
    getAnotherGood,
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

// The nearest camera of some lists: { camera, km }. lists: { cameras, dots } of each. With dots only the ones that have a dot now count.
// Without a list it gives undefined.
export function findNearestOfAll(lists, place) {
  const nearest = lists.map(({ cameras, dots }) => cameras.findNearest(place, dots?.isShown));
  return nearest.toSorted((a, b) => a.km - b.km)[0];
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
