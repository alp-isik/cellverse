// The dots of a long list, in parts. To find the room of thousands of dots takes too long for one frame on a weak laptop, so they come a
// few hundred at a time, each part with dots of its own. They give way to all that came before.
import { joinPoints } from "../sphere.js";

// Tells each part which dot stands out, and only its own part draws it. parts: a list of { start, cameras, dots }. The rest: as in
// choose() of createCameraDots().
export function chooseInParts(parts, index, point) {
  parts.forEach(({ start, cameras, dots }) => {
    const isHere = index >= start && index < start + cameras.all.length;
    dots.choose(isHere ? index - start : -1, point);
  });
}

// inFront: the points of the dots that all of these give way to.
// addDots(cameras, inFront): gives the dots of one part, as createCameraDots() does.
export function createDotParts(inFront, addDots) {
  const parts = [];
  // The number of the first camera of the next part in the list of all of them.
  let start = 0;
  let before = inFront;
  const forEach = (what) => parts.forEach(({ dots }) => what(dots));
  return {
    // cameras: { all, points } of a part, from createCameras().
    add(cameras) {
      parts.push({ start, cameras, dots: addDots(cameras, before) });
      start += cameras.all.length;
      before = joinPoints(before, cameras.points);
    },
    showSaved: (isSaved, savedPoints) => forEach((dots) => dots.showSaved(isSaved, savedPoints)),
    setVisible: (isVisible) => forEach((dots) => dots.setVisible(isVisible)),
    choose: (index, point) => chooseInParts(parts, index, point),
    isShown(index) {
      const part = parts.findLast((one) => one.start <= index);
      return part.dots.isShown(index - part.start);
    },
  };
}
