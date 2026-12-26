// What happens at the point that the mouse, a finger or the keyboard looks at. The one camera that a press would open there is chosen: its
// dot stands out, with its name next to it. Where no camera is near, it says which place lies there, and a press flies closer.
import { findNearestOfAll } from "../cameras/cameras.js";
import { findCamerasHere } from "../cameras/cameras-here.js";
import { DEGREES, EARTH_KM, toSpherePoint } from "../globe/sphere.js";
import { getFullPicture, getSmallPicture } from "../data/camera-pictures.js";
import { isFilm } from "../films/films.js";
import { describeWay } from "../places/places.js";
import { hideLabel, showDotLabel, showLabel } from "./place-label.js";
import { showGlobeWords, showNote } from "./words.js";

// The point is on a dot when it is so near on the screen. A finger is thick.
const DOT_PIXELS = 14;
const FINGER_PIXELS = 24;
// A press opens a camera only when one is so near. Else the visitor would land somewhere far from the place.
const NEAR_KM = 100;
// After a press the hand is never quite still.
const STILL_PIXELS = 6;
// The label of a dot keeps so far away from the mouse, or from the finger that hides what lies under it.
const MOUSE_ROOM = 16;
const FINGER_ROOM = 44;
// The picture of a dot is loaded when the mouse rests on it, so it is there at the click.
const REST_MS = 120;
const CLOSER = 2.4;
const FLIGHT_MS = 900;
// Closer to the edge of the Earth the plus lies so flat that nobody sees it, so there the mouse is an arrow already. 1 is the middle.
const FLATTEST = 0.12;

const words = document.getElementById("words");
const lines = [...words.querySelectorAll("h1, p")];

// The words let a drag through to the globe. A press on them is a miss of a link, and never for what lies under them. On a small
// window their box is as wide as the window, so the longest line counts.
function isOnWords(x, y) {
  const { left, top, bottom } = words.getBoundingClientRect();
  if (x < left || y < top || y > bottom) {
    return false;
  }
  return lines.some((line) => x <= line.getBoundingClientRect().right);
}

// getLists: gives { cameras, dots, places, more } as far as they have come, else null. more: a list of { cameras, dots }, of
// the plain live videos and the road cameras.
export function createPointing(globe, { getLists, plus, mark, openCamera, isCalm }) {
  let restTimer;
  let restsOn = null;
  // The camera on its way to the window. Its dot stands out until its picture covers the globe.
  let held = null;
  // Where the press on it was.
  let pressedAt = null;
  // The dots that know which one stands out.
  let told = [];
  // The camera of the label, with all that share its dot. Worked out only when another dot stands out, or other lists show.
  let shared = { camera: null, here: [] };

  const getDotLists = () => {
    const { cameras, dots, more } = getLists();
    return cameras === null ? [] : [{ cameras, dots }, ...more];
  };

  // The camera that a press opens at this place, or null: the nearest one that has a dot, when it is near enough. reach: in pixels.
  function findTarget(place, reach) {
    const lists = getDotLists();
    if (lists.length === 0) {
      return null;
    }
    const { camera, km } = findNearestOfAll(lists, place);
    const pixels = km / (globe.getDegreesPerPixel() * DEGREES * EARTH_KM);
    return pixels < reach || km < NEAR_KM ? camera : null;
  }

  function getCamerasHere(camera) {
    if (shared.camera !== camera) {
      shared = { camera, here: findCamerasHere(getDotLists(), camera) };
    }
    return shared.here;
  }

  // Only one dot stands out, of all lists.
  function choose(camera) {
    const lists = getDotLists();
    // By its address: a list that came again holds the same camera as another object.
    const places = lists.map(({ cameras }) =>
      camera === null ? -1 : cameras.all.findIndex(({ id }) => id === camera.id),
    );
    const hasDot = places.some((index) => index !== -1);
    const point = hasDot ? toSpherePoint(camera.latitude, camera.longitude) : null;
    const next = lists.map(({ dots }) => dots);
    told.filter((dots) => !next.includes(dots)).forEach((dots) => dots.choose(-1, null));
    lists.forEach(({ dots }, i) => dots.choose(places[i], point));
    told = next;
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

  // The place on the Earth under a point, or null beside it and on the words.
  function pick(x, y) {
    if (isOnWords(x, y)) {
      return null;
    }
    const place = globe.pick(x, y);
    return place !== null && globe.getSteepness(place) > FLATTEST ? place : null;
  }

  function leave() {
    showPlus(null);
    globe.canvas.classList.remove("is-on-dot");
    choose(held);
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

  function lookAt(x, y, { isFinger = false, isMouse = false }) {
    const place = pick(x, y);
    if (place === null) {
      leave();
      return;
    }
    const camera = findTarget(place, isFinger ? FINGER_PIXELS : DOT_PIXELS);
    choose(camera ?? held);
    loadWhenResting(camera);
    globe.canvas.classList.toggle("is-on-dot", isMouse && camera !== null);
    showPlus(camera === null || !(isMouse || isFinger) ? place : null, isMouse);
    const { places } = getLists();
    if (camera !== null) {
      const hand = { x, y, reach: isFinger ? FINGER_ROOM : MOUSE_ROOM };
      showDotLabel(getCamerasHere(camera), camera, globe.getPoint(camera), hand, globe.size);
    } else if (places !== null) {
      const nearest = places.findNearest(place);
      const text = describeWay(nearest.place, nearest.km);
      showLabel(nearest.place, text, { x, y }, globe.size.seat.roomWidth);
    }
  }

  function point(x, y) {
    if (pressedAt !== null && Math.hypot(x - pressedAt.x, y - pressedAt.y) < STILL_PIXELS) {
      return;
    }
    pressedAt = null;
    lookAt(x, y, { isMouse: true });
  }

  // The mouse rests somewhere else, and keeps its arrow. The plus stays in the middle.
  const pointWithKey = (x, y) => lookAt(x, y, {});

  // A finger lies on the globe, and did not move yet.
  const touch = (x, y) => lookAt(x, y, { isFinger: true });

  // This camera is on its way to the window.
  function hold(camera) {
    held = camera;
    leave();
  }

  function letGo() {
    held = null;
    pressedAt = null;
    leave();
  }

  function press(x, y, isFinger = false) {
    if (isOnWords(x, y)) {
      return;
    }
    mark.putOn(null);
    const place = globe.pick(x, y);
    const { cameras, places } = getLists();
    if (place === null || cameras === null) {
      return;
    }
    const camera = findTarget(place, isFinger ? FINGER_PIXELS : DOT_PIXELS);
    if (camera !== null) {
      pressedAt = { x, y };
      hold(camera);
      openCamera(camera);
      return;
    }
    leave();
    showPlus(pick(x, y));
    const distance = Math.min(globe.view.distance, CLOSER);
    globe.flyTo({ ...place, distance }, isCalm() ? 0 : FLIGHT_MS);
    const near = places === null ? "here" : `near ${places.findNearest(place).place.name}`;
    showGlobeWords();
    const hasOnlyFilms = getDotLists().every((list) => list.cameras.all.every(isFilm));
    showNote(`There is no ${hasOnlyFilms ? "live video" : "open camera"} ${near} yet.`);
  }

  // True while the mouse rests on a dot.
  const isOnDot = () => restsOn !== null;

  // The kind changed, or more dots came.
  function listsHaveChanged() {
    shared = { camera: null, here: [] };
    choose(restsOn ?? held);
  }

  return {
    isOnWords,
    isOnDot,
    point,
    follow,
    pointWithKey,
    touch,
    leave,
    press,
    hold,
    letGo,
    listsHaveChanged,
  };
}
