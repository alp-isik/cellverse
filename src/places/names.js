// The names of places on the globe, as text over it. In each frame they only move: nothing asks the page for a size.
import { Vector3 } from "three";
import { NEAREST } from "../globe/view.js";
import { GAP_PIXELS, chooseNames } from "./choose-names.js";

const FAR_NAMES = 10;
const NEAR_NAMES = 55;
// A phone has less room: one name for so many pixels of the window.
const PIXELS_PER_NAME = 32000;
// A name fades in on the way from the edge of the Earth (0) to its middle (1).
const FADE_START = 0.1;
const FADE_END = 0.4;
// No name is cut in half at the upper or the lower edge of the window.
const EDGE_PIXELS = 14;
// So many of the places in sight are asked, the most important first.
const ASKED_PER_NAME = 5;

// The white point of a name gives way to the dot of a camera that is so near.
const DOT_PIXELS = 7;

// getTaken: gives the boxes of the window where no name may lie. getCameraWay(place): how far the nearest camera is, in degrees.
export function createNames(layer, globe, places, getTaken, getCameraWay = () => Infinity) {
  const pen = document.createElement("canvas").getContext("2d");
  pen.font = getComputedStyle(layer).font;
  const widths = new Map();
  // The names on the page, and the elements that wait for a new one.
  const shown = new Map();
  const free = [];
  const spot = new Vector3();

  function getWidth(index) {
    if (!widths.has(index)) {
      widths.set(index, Math.ceil(pen.measureText(places.all[index].name).width));
    }
    return widths.get(index);
  }

  // The places on the side of the Earth that we see, with their point in the window and how much of them shows.
  function findSpots(most) {
    const eye = globe.camera.position;
    const { distance } = globe.view;
    const { width, height } = globe.size;
    const { all, points } = places;
    const edge = 1 / distance;
    const spots = [];
    for (let index = 0; index < all.length && spots.length < most; index++) {
      const at = index * 3;
      const facing =
        (points[at] * eye.x + points[at + 1] * eye.y + points[at + 2] * eye.z) / distance;
      const share = ((facing - edge) / (1 - edge) - FADE_START) / (FADE_END - FADE_START);
      if (share <= 0) {
        continue;
      }
      spot.set(points[at], points[at + 1], points[at + 2]).project(globe.camera);
      const x = ((spot.x + 1) / 2) * width;
      const y = ((1 - spot.y) / 2) * height;
      const nameWidth = getWidth(index);
      if (
        x > 0 &&
        x + GAP_PIXELS + nameWidth < width &&
        y > EDGE_PIXELS &&
        y < height - EDGE_PIXELS
      ) {
        spots.push({ index, x, y, width: nameWidth, share: Math.min(1, share) });
      }
    }
    return spots;
  }

  function addName(index) {
    const element = free.pop() ?? layer.appendChild(document.createElement("span"));
    element.textContent = places.all[index].name;
    shown.set(index, element);
    return element;
  }

  function takeAway(index) {
    const element = shown.get(index);
    element.style.opacity = 0;
    shown.delete(index);
    free.push(element);
  }

  globe.onFrame(() => {
    const { view, size } = globe;
    const nearness =
      1 - Math.min(1, (view.distance - NEAREST) / (globe.getHomeDistance() - NEAREST));
    const most = Math.min(
      Math.round(FAR_NAMES + (NEAR_NAMES - FAR_NAMES) * nearness),
      Math.round((size.width * size.height) / PIXELS_PER_NAME),
    );
    const chosen = chooseNames(findSpots(most * ASKED_PER_NAME), most, getTaken());
    const wanted = new Set(chosen.map(({ index }) => index));
    for (const index of [...shown.keys()]) {
      if (!wanted.has(index)) {
        takeAway(index);
      }
    }
    for (const { index, x, y, share } of chosen) {
      const element = shown.get(index) ?? addName(index);
      const { style } = element;
      const isAtDot = getCameraWay(places.all[index]) < DOT_PIXELS * globe.getDegreesPerPixel();
      element.classList.toggle("is-at-dot", isAtDot);
      style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      style.opacity = share.toFixed(2);
    }
  });
  layer.style.setProperty("--gap", `${GAP_PIXELS}px`);
  globe.requestDraw();
}
