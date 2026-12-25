// From where to look at each thing that the window "About" tells about.
import { getFirstView } from "./first-view.js";
import { getMoonPoint } from "./sky/moon.js";
import { getSkyView } from "./sky/sky-view.js";
import { getSunPoint } from "./sky/sun.js";
import { toHalfTurn } from "./sphere.js";

// Many cameras stand here: the Alps, the west of North America and Japan. One of them always has day.
const DOT_VIEWS = [
  { latitude: 46.5, longitude: 10.5, distance: 1.6 },
  { latitude: 42, longitude: -115, distance: 1.7 },
  { latitude: 36, longitude: 137, distance: 1.6 },
];
// Over the warm seas the clouds stand out best.
const CLOUD_LATITUDE = 15;

function getDotView(date) {
  const sun = getSunPoint(date);
  const getWay = ({ longitude }) => Math.abs(toHalfTurn(longitude - sun.longitude));
  return DOT_VIEWS.reduce((best, view) => (getWay(view) < getWay(best) ? view : best));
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
