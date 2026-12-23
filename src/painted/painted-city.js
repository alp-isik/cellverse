// The painted skyline of a real city, far away in a painted view. Only a city with a strip of its own has one: every other
// place shows an empty horizon. A view says where a city stands in it (city in views/<view>/view.js).
//
// A strip is 2 pictures in skylines/: <id>.webp, the houses at noon with nothing behind them, and <id>-mask.webp, where red is a
// window and green is how far away a house is. Its lower edge is the ground. skylines.json lists them:
// { id, latitude, longitude }, and places when a strip needs another place than the one of a view, like
// { hills: { left: -70 } }.

import { keepTrying } from "../core/retry-wait.js";
import { fetchFile } from "./engine/art.js";
import { cities } from "./skylines/skylines.json";

const FILES = import.meta.glob("./skylines/*.webp", {
  query: "?url",
  import: "default",
  eager: true,
});
// A place this near to a city, in degrees, sees it.
const NEAR = 0.35;
// So many milliseconds a city needs to come in, pixel by pixel, when its strip is there.
const COMES = 1400;
// The horizon is empty until the files are here. After a failure they are asked again after so many seconds, then 2 times as long.
const FIRST_RETRY_SECONDS = 4;

// The strip that is loaded or on its way: { id, strip }.
let shown = { id: null, strip: null };

async function readPicture(name) {
  const answer = await fetchFile(FILES[`./skylines/${name}.webp`]);
  return createImageBitmap(await answer.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
}

// asked: the value of shown that this strip is for. It gives up when the visitor goes to another city.
async function load({ id, places = {} }, asked) {
  const read = () => Promise.all([readPicture(id), readPicture(`${id}-mask`)]);
  const isStillShown = () => shown === asked;
  const [picture, mask] = await keepTrying(read, {
    firstSeconds: FIRST_RETRY_SECONDS,
    canGoOn: isStillShown,
  });
  if (isStillShown()) {
    asked.strip = { id, picture, mask, places, start: performance.now() };
  }
}

// The city of the list that a place sees, or undefined.
export function findSkyline({ latitude, longitude }, list = cities) {
  const wide = Math.cos((latitude * Math.PI) / 180);
  const getAway = (city) =>
    Math.hypot(city.latitude - latitude, (city.longitude - longitude) * wide);
  const [nearest] = [...list].sort((a, b) => getAway(a) - getAway(b));
  return nearest !== undefined && getAway(nearest) < NEAR ? nearest : undefined;
}

// Gives { id, picture, mask, places, came (how much of it is there, from 0 to 1) } for the screen, or null: no strip for this place, or it is still on its way.
export function getPaintedCity(place) {
  const city = findSkyline(place);
  const id = city?.id ?? null;
  if (id !== shown.id) {
    shown = { id, strip: null };
    if (city !== undefined) {
      load(city, shown).catch(() => {});
    }
  }
  const { strip } = shown;
  return strip && { ...strip, came: Math.min(1, (performance.now() - strip.start) / COMES) };
}

// How many of the windows are lit at an hour of the day, from 0 to 1: most in the evening, few in the dead of the night.
export function getLitWindows(clock) {
  const hours = [
    [0, 0.34],
    [2, 0.14],
    [4.5, 0.1],
    [6.5, 0.36],
    [9, 0.2],
    [16, 0.3],
    [19, 0.72],
    [21.5, 0.78],
    [24, 0.34],
  ];
  const next = hours.findIndex(([hour]) => hour > clock);
  const [[from, few], [to, many]] = [hours[next - 1], hours[next]];
  return few + ((many - few) * (clock - from)) / (to - from);
}
