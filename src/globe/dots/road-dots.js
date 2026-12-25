// The dots of the road cameras of all countries. To find the room of 1,500 dots takes too long for one frame on a weak laptop, so each
// country has dots of its own, and they come one after the other. Those of a country give way to all that came before.
import { takeBreath } from "../../take-breath.js";
import { joinPoints } from "../sphere.js";

// countries: { all, points } of each country, from createCameras(). inFront: the points of the other cameras.
// addDots(cameras, inFront): gives the dots of one country, as createCameraDots() does.
export async function createRoadDots(countries, inFront, addDots) {
  const parts = [];
  // The number of the first camera of a country in the list of all of them.
  let start = 0;
  let before = inFront;
  for (const cameras of countries) {
    await takeBreath();
    parts.push({ start, dots: addDots(cameras, before) });
    start += cameras.all.length;
    before = joinPoints(before, cameras.points);
  }
  const forEach = (what) => parts.forEach(({ dots }) => what(dots));
  return {
    showSaved: (isSaved) => forEach((dots) => dots.showSaved(isSaved)),
    setVisible: (isVisible) => forEach((dots) => dots.setVisible(isVisible)),
    setNear: (isNear) => forEach((dots) => dots.setNear(isNear)),
    isShown(index) {
      const part = parts.findLast((one) => one.start <= index);
      return part.dots.isShown(index - part.start);
    },
  };
}
