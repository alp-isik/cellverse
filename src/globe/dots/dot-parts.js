// The dots of a long list, in parts. To find the room of thousands of dots takes too long for one frame on a weak laptop, so they come a
// few hundred at a time, each part with dots of its own. They give way to all that came before.
import { createCrowd } from "./dot-gaps.js";

// To find the room of so many dots is short enough for one frame, also on a weak laptop.
export const DOTS_AT_ONCE = 300;

// The parts of a list, in its order.
export function cutParts(all) {
  const count = Math.ceil(all.length / DOTS_AT_ONCE);
  return Array.from({ length: count }, (_, part) =>
    all.slice(part * DOTS_AT_ONCE, (part + 1) * DOTS_AT_ONCE),
  );
}

// The same list in an order with some of all of it in each part, so the first ones do not fill one corner of the map.
export function mixParts(all) {
  const count = Math.ceil(all.length / DOTS_AT_ONCE);
  return Array.from({ length: count }, (_, part) =>
    all.filter((_, i) => i % count === part),
  ).flat();
}

// Tells each part which dot stands out, and only its own part draws it. parts: a list of { start, cameras, dots }. The rest: as in
// choose() of createCameraDots().
export function chooseInParts(parts, index, point) {
  parts.forEach(({ start, cameras, dots }) => {
    const isHere = index >= start && index < start + cameras.all.length;
    dots.choose(isHere ? index - start : -1, point);
  });
}

// The dots of the part that holds this camera: { dots, index }, with its number in that part.
export function findPart(parts, index) {
  const { start, dots } = parts.findLast((part) => part.start <= index);
  return { dots, index: index - start };
}

// inFront: the points of the dots that all of these give way to.
// addDots(cameras, inFront): gives the dots of one part, as createCameraDots() does. There inFront is what now() of a crowd gave.
export function createDotParts(inFront, addDots) {
  const parts = [];
  // The number of the first camera of the next part in the list of all of them.
  let start = 0;
  const crowd = createCrowd(inFront);
  const forEach = (what) => parts.forEach(({ dots }) => what(dots));
  return {
    // cameras: { all, points } of a part, from createCameras().
    add(cameras) {
      parts.push({ start, cameras, dots: addDots(cameras, crowd.now()) });
      start += cameras.all.length;
      crowd.add(cameras.points);
    },
    showSaved: (isSaved, savedPoints) => forEach((dots) => dots.showSaved(isSaved, savedPoints)),
    setVisible: (isVisible) => forEach((dots) => dots.setVisible(isVisible)),
    choose: (index, point) => chooseInParts(parts, index, point),
    isShown(index) {
      const part = findPart(parts, index);
      return part.dots.isShown(part.index);
    },
    getGap(index) {
      const part = findPart(parts, index);
      return part.dots.getGap(part.index);
    },
  };
}
