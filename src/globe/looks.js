// From where to look at each thing that the window "About" tells about.
import { getFirstView } from "./first-view.js";
import { getMoonPoint } from "./sky/moon.js";
import { getSkyView } from "./sky/sky-view.js";
import { getSunPoint } from "./sky/sun.js";
import { toHalfTurn } from "./sphere.js";

// Many cameras stand here: the Alps, the west of North America and Japan. One of them always has day.
const DOT_VIEWS = [
  { latitude: 46.5, longitude: 10.5 },
  { latitude: 42, longitude: -115 },
  { latitude: 36, longitude: 137 },
];
// So high over the ground, in parts of the height that shows the whole Earth: the dots stand apart, also in a small room.
const DOT_HEIGHT = 0.18;
// Over the warm seas the clouds stand out best.
const CLOUD_LATITUDE = 15;

function getDotView(date, globe) {
  const sun = getSunPoint(date);
  const getWay = ({ longitude }) => Math.abs(toHalfTurn(longitude - sun.longitude));
  const place = DOT_VIEWS.reduce((best, view) => (getWay(view) < getWay(best) ? view : best));
  return { ...place, distance: 1 + DOT_HEIGHT * (globe.getHomeDistance() - 1) };
}

const LOOKS = {
  dots: getDotView,
  day: (date) => getFirstView(date),
  clouds: (date) => ({ latitude: CLOUD_LATITUDE, longitude: getSunPoint(date).longitude }),
  lights: (date) => getFirstView(date, "?view=night"),
  sun: (date, globe) => getSkyView(getSunPoint(date), globe.size, globe.getHomeDistance()),
  moon: (date, globe) => getSkyView(getMoonPoint(date), globe.size, globe.getHomeDistance()),
};

// what: "dots", "day", "clouds", "lights", "sun" or "moon". Gives { latitude, longitude, distance }.
export function getLook(what, date, globe) {
  return { distance: globe.getHomeDistance(), ...LOOKS[what](date, globe) };
}
