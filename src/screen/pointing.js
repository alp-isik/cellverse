// What happens under the plus: it says which place lies there, and a press opens the nearest camera, or flies closer when no
// camera is near.
import { DEGREES } from "../globe/sphere.js";
import { getFullPicture, getSmallPicture } from "../data/camera-pictures.js";
import { describeWay } from "../places/places.js";
import { hideLabel, showLabel } from "./place-label.js";
import { showGlobeWords, showNote } from "./words.js";

const EARTH_KM = 6371;
// The plus is on a dot when it is so near on the screen.
const DOT_PIXELS = 14;
// A press opens a camera only when one is so near. Else the visitor would land somewhere far from the place.
const NEAR_KM = 100;
// The picture of the dot under the plus is loaded when the plus rests on it, so it is there at the click.
const REST_MS = 120;
const CLOSER = 2.4;
const FLIGHT_MS = 900;

// getLists: gives { cameras, places } as far as they have come, else null.
export function createPointing(globe, { getLists, plus, openCamera, isCalm }) {
  let restTimer;
  let restsOn = null;

  // The nearest camera that has a dot now: { camera, km, isUnderPlus }.
  function findDot(place) {
    const { cameras, dots } = getLists();
    const { camera, km } = cameras.findNearest(place, dots?.isShown);
    const pixels = km / (globe.getDegreesPerPixel() * DEGREES * EARTH_KM);
    return { camera, km, isUnderPlus: pixels < DOT_PIXELS };
  }

  function loadWhenResting(camera) {
    if (camera === restsOn) {
      return;
    }
    clearTimeout(restTimer);
    restsOn = camera;
    if (camera !== null) {
      restTimer = setTimeout(() => {
        getSmallPicture(camera).catch(() => {});
        getFullPicture(camera).catch(() => {});
      }, REST_MS);
    }
  }

  function leave() {
    plus.putOn(null);
    getLists().dots?.growNear(null);
    loadWhenResting(null);
    hideLabel();
  }

  function point(x, y) {
    const place = globe.pick(x, y);
    if (place === null) {
      leave();
      return;
    }
    const { cameras, places, dots } = getLists();
    plus.putOn(place);
    dots?.growNear(place);
    const dot = cameras === null ? null : findDot(place);
    const camera = dot?.isUnderPlus ? dot.camera : null;
    loadWhenResting(camera);
    if (camera !== null) {
      showLabel(camera, camera.name, { x, y }, globe.size.width);
    } else if (places !== null) {
      const nearest = places.findNearest(place);
      const text = describeWay(nearest.place, nearest.km);
      showLabel(nearest.place, text, { x, y }, globe.size.width);
    }
  }

  function press(x, y) {
    const place = globe.pick(x, y);
    const { cameras, places } = getLists();
    if (place === null || cameras === null) {
      return;
    }
    const { camera, km, isUnderPlus } = findDot(place);
    if (isUnderPlus || km < NEAR_KM) {
      leave();
      openCamera(camera);
      return;
    }
    point(x, y);
    hideLabel();
    const distance = Math.min(globe.view.distance, CLOSER);
    globe.flyTo({ ...place, distance }, isCalm() ? 0 : FLIGHT_MS);
    const near = places === null ? "here" : `near ${places.findNearest(place).place.name}`;
    showGlobeWords();
    showNote(`There is no open camera ${near} yet.`);
  }

  return { point, leave, press };
}
