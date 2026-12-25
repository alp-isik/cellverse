// The dots of the road cameras of all countries. To find the room of thousands of dots takes too long for one frame on a weak laptop, so
// they come in portions, each with dots of its own. They give way to all that came before.
import { joinPoints } from "../sphere.js";

// inFront: the points of the other cameras.
// addDots(cameras, inFront): gives the dots of one portion, as createCameraDots() does.
export function createRoadDots(inFront, addDots) {
  const parts = [];
  // The number of the first camera of the next portion in the list of all of them.
  let start = 0;
  let before = inFront;
  const forEach = (what) => parts.forEach(({ dots }) => what(dots));
  return {
    // cameras: { all, points } of a portion, from createCameras().
    add(cameras) {
      parts.push({ start, dots: addDots(cameras, before) });
      start += cameras.all.length;
      before = joinPoints(before, cameras.points);
    },
    showSaved: (isSaved) => forEach((dots) => dots.showSaved(isSaved)),
    setVisible: (isVisible) => forEach((dots) => dots.setVisible(isVisible)),
    growNear: (place) => forEach((dots) => dots.growNear(place)),
    isShown(index) {
      const part = parts.findLast((one) => one.start <= index);
      return part.dots.isShown(index - part.start);
    },
  };
}
