// What happens at the point that the mouse or the keyboard looks at: it says which place lies there, and a press opens the nearest
// camera, or flies closer when no camera is near.
import { findNearestOfAll } from "../cameras/cameras.js";
import { DEGREES, EARTH_KM } from "../globe/sphere.js";
import { getFullPicture, getSmallPicture } from "../data/camera-pictures.js";
import { isFilm } from "../films/films.js";
import { describeWay } from "../places/places.js";
import { hideLabel, showLabel } from "./place-label.js";
import { showGlobeWords, showNote } from "./words.js";

// The point is on a dot when it is so near on the screen.
const DOT_PIXELS = 14;
// A press opens a camera only when one is so near. Else the visitor would land somewhere far from the place.
const NEAR_KM = 100;
// The picture of a dot is loaded when the mouse rests on it, so it is there at the click.
const REST_MS = 120;
const CLOSER = 2.4;
const FLIGHT_MS = 900;
// Closer to the edge of the Earth the plus lies so flat that nobody sees it, so there the mouse is an arrow already. 1 is the middle.
const FLATTEST = 0.12;

// getLists: gives { cameras, places } as far as they have come, else null. more: a list of { cameras, dots }, of
// the plain live videos and the road cameras.
export function createPointing(globe, { getLists, plus, mark, openCamera, isCalm }) {
  let restTimer;
  let restsOn = null;

  // The nearest camera that has a dot now: { camera, km, isUnderPlus }.
  function findDot(place) {
    const { cameras, dots, more } = getLists();
    const { camera, km } = findNearestOfAll([{ cameras, dots }, ...more], place);
    const pixels = km / (globe.getDegreesPerPixel() * DEGREES * EARTH_KM);
    return { camera, km, isUnderPlus: pixels < DOT_PIXELS };
  }

  // The dots near the mouse grow a little.
  function growNear(place) {
    const { dots, more } = getLists();
    dots?.growNear(place);
    more.forEach((one) => one.dots.growNear(place));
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

  // The plus is the mouse on the Earth, and beside it the arrow comes back. Always one of the two.
  function showPlus(place, isMouse = true) {
    plus.putOn(place);
    globe.canvas.classList.toggle("is-on-earth", isMouse && place !== null);
  }

  // The place on the Earth under a point, or null beside it.
  function pick(x, y) {
    const place = globe.pick(x, y);
    return place !== null && globe.getSteepness(place) > FLATTEST ? place : null;
  }

  function leave() {
    showPlus(null);
    growNear(null);
    loadWhenResting(null);
    hideLabel();
  }

  // The globe turns under a mouse that rests: the plus stays with the mouse, and no names rush by.
  function follow(x, y) {
    leave();
    if (document.body.classList.contains("is-resting")) {
      return;
    }
    showPlus(pick(x, y));
  }

  function point(x, y) {
    const place = pick(x, y);
    if (place === null) {
      leave();
      return;
    }
    showPlus(place);
    const { cameras, places } = getLists();
    growNear(place);
    const dot = cameras === null ? null : findDot(place);
    const camera = dot?.isUnderPlus ? dot.camera : null;
    loadWhenResting(camera);
    if (camera !== null) {
      showLabel(camera, camera.name, { x, y }, globe.size.seat.roomWidth);
    } else if (places !== null) {
      const nearest = places.findNearest(place);
      const text = describeWay(nearest.place, nearest.km);
      showLabel(nearest.place, text, { x, y }, globe.size.seat.roomWidth);
    }
  }

  // The mouse rests somewhere else, and keeps its arrow.
  function pointWithKey(x, y) {
    point(x, y);
    showPlus(pick(x, y), false);
  }

  function press(x, y) {
    mark.putOn(null);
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
    showNote(`There is no ${isFilm(camera) ? "live video" : "open camera"} ${near} yet.`);
  }

  // True while the mouse rests on a dot.
  const isOnDot = () => restsOn !== null;

  return { isOnDot, point, follow, pointWithKey, leave, press };
}
