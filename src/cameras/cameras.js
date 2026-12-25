// All cameras that the globe knows, and the questions about them: which one has this address, which one is near, which is next.
import { findNearest, toPoints } from "../globe/sphere.js";
import { getSunHeight } from "../globe/sun.js";
import { GOOD_CAMERAS } from "./good-cameras.js";

// With the sun this far under the horizon, a camera still sees something without lamps.
const DUSK_DEGREES = -6;
const MIDDLE = 0.5;

// The number of a view is the number of its station with 2 more digits.
const getStationNumber = (view) => view.slice(0, -2);

const GOOD_BY_STATION = new Map(GOOD_CAMERAS.map((good) => [getStationNumber(good.view), good]));

function toCamera(station) {
  const good = GOOD_BY_STATION.get(getStationNumber(station.view));
  return {
    zone: "Europe/Helsinki",
    ...station,
    focus: good?.focus ?? MIDDLE,
    view: good?.view ?? station.view,
    isGood: good !== undefined,
    isGoodAtNight: good?.isGoodAtNight ?? false,
  };
}

function shuffle(list) {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
}

export function createCameras(stations) {
  const all = stations.map(toCamera);
  const points = toPoints(all);
  const byAddress = new Map(all.map((camera) => [camera.id, camera]));
  let row = [];

  const isWorthALook = (camera, date) =>
    camera.isGoodAtNight || getSunHeight(date, camera) > DUSK_DEGREES;

  // The next one of the good cameras, in a mixed order, each one once before one comes back. In the dark: only the ones with light.
  function getNextGood(date) {
    if (!row.some((camera) => isWorthALook(camera, date))) {
      row = shuffle(all.filter(({ isGood }) => isGood));
    }
    const at = row.findIndex((camera) => isWorthALook(camera, date));
    return row.splice(at, 1)[0];
  }

  return {
    all,
    points,
    getNextGood,
    findByAddress: (id) => byAddress.get(id) ?? null,
    findNearest(place) {
      const { index, km } = findNearest(points, place);
      return { camera: all[index], km };
    },
  };
}

export async function loadCameras() {
  const { default: stations } = await import("./stations.json");
  return createCameras(stations);
}
