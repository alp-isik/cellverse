// All cameras that the globe knows, and the questions about them: which one has this address, which one is near, which is next (round.js).
//
// A camera is plain data, the same for every source:
//   id: its address in the app. name: the town or the place. spot: where it stands there, as one line of text.
//   before: the word before its name, "at" or "on". Without it: "in".
//   latitude, longitude, zone: where it is, and its time zone.
//   smallPicture, fullPicture: the web addresses of the latest picture. smallPicture is null when there is none.
//   isImageOnly: true when the source lets a page show its pictures, but not read them or their time.
//   isNamedInPage: true when each picture has a new address. Then fullPicture is the page that names the newest one first.
//   nameInPage: for a page with the pictures of many cameras, the words after the picture of this one.
//   downSign: { page, words }, for a source that shows a notice in place of the picture of a camera that is down. The page tells about
//     this camera, and has these words while it is down.
//   isBlackWhenDown: true when the source sends a black picture for a camera that is down.
//   isWhiteWhenDown: true when the source sends a white card with a few words for a camera that is down.
//   cardWidth: the width of the notice that the source sends for a camera that is down, when no real picture is so narrow.
//   timeHeader: the header of the answer with the time of the picture, when it is not "last-modified".
//   source: { name, link, license, licenseLink }, for the credit line.
//   crop: most cameras have none. { top, right, bottom, left }, each one optional, in percent of the picture: this edge lies outside
//     of the screen. Only for a loud bar or badge, and at most 10, so little of the picture is lost. The buoys (roads/) show one view
//     of the six in their picture.
//   focus: where the best part of the picture is, from 0 (left) to 1 (right), for a phone held upright. Without it: the middle.
//   isWhole: true when the source or its license asks for the whole picture. Then it never fills the window or a small tile by losing
//     an edge. Nothing more: what else a source asks for has a field of its own, as the next two.
//   page: the web page of this camera, when the source asks that a click on the picture opens it. The credit goes there too.
//   everyMinutes: { day, night }, how often the source takes a new picture, when its terms count that. It is not asked more often.
//   video: the address of an open stream (HLS) of this camera, that a page on another domain may load. It plays in place of the full
//     picture, and the picture shows where it does not play. No crop lies on it.
//   isGood, isGoodAtNight: a view worth a minute, and also in the dark. Random and the tour go there (round.js).
import { findNearest, toPoints } from "../globe/sphere.js";
import { createRound } from "./round.js";

// A list of points that grows. Its room doubles, so more of them cost no copy of the ones before.
function createPoints(first) {
  let room = first;
  let points = first;
  return {
    get: () => points,
    add(more) {
      const start = points.length;
      if (start + more.length > room.length) {
        room = new Float32Array(2 * (start + more.length));
        room.set(points);
      }
      room.set(more, start);
      points = room.subarray(0, start + more.length);
    },
  };
}

// mayShow(camera): random and the tour pass by a camera that may not show yet.
export function createCameras(first, mayShow = () => true) {
  const all = [...first];
  const points = createPoints(toPoints(all));
  const good = all.filter(({ isGood }) => isGood);
  const goodPoints = createPoints(toPoints(good));
  const byAddress = new Map(all.map((camera) => [camera.id, camera]));

  const round = createRound(all, mayShow);

  return {
    all,
    get points() {
      return points.get();
    },
    ...round,
    // More cameras come after the ones that are here. next: from createCameras().
    add(next) {
      const nextGood = next.all.filter(({ isGood }) => isGood);
      all.push(...next.all);
      points.add(next.points);
      good.push(...nextGood);
      goodPoints.add(toPoints(nextGood));
      next.all.forEach((camera) => byAddress.set(camera.id, camera));
      round.addToRound(next.all);
    },
    findByAddress: (id) => byAddress.get(id) ?? null,
    // isAsked: gets the number of a camera in the list, and says if it counts.
    findNearest(place, isAsked) {
      const { index, km } = findNearest(points.get(), place, isAsked);
      return { camera: all[index], km };
    },
    // The camera to show for a town: a good one when one is so near, else the nearest one, or null.
    findInTown(place, mostKm) {
      const best = findNearest(goodPoints.get(), place);
      const nearest = findNearest(points.get(), place);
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
