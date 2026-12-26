// The places of the whole world, the most important first (see tools/build-places.js). The big ones load at the start. The small
// ones, 61,000 more, load when someone comes close or searches. What only the search needs loads with the first search.
import { findNearest, joinPoints, toPoints } from "../globe/sphere.js";

// Within so many km a place gets its own name, and further away "Near" it.
const IN_KM = 25;
const NEAR_KM = 250;

// One file as a list of { name, country, latitude, longitude, zone, thousands, isCapital }. country: its two letters.
// thousands: how many thousand people live there.
export function readPlaces(columns) {
  const capitals = new Set(columns.capitals);
  return columns.names.map((name, index) => {
    const [zone, country] = columns.regions[columns.regionNumbers[index]];
    return {
      name,
      country,
      latitude: columns.latitudes[index],
      longitude: columns.longitudes[index],
      zone,
      thousands: columns.thousands[index],
      isCapital: capitals.has(index),
    };
  });
}

// Gives the places what the search needs: secondNames, such as "Cologne" for Köln, and the state of a place that has the name of
// another one in its country. all: the big places, and the small ones behind them when they are here.
function addToPlaces(all, { named, secondNames, states, alike, stateNumbers }) {
  named.forEach((index, at) => {
    if (index < all.length) {
      all[index].secondNames = secondNames[at];
    }
  });
  alike.forEach((index, at) => {
    if (index < all.length) {
      all[index].state = states[stateNumbers[at]];
    }
  });
}

// loadSmall: gives the list of the small places. loadMoreNames: gives the columns of more-names.json.
export function createPlaces(big, loadSmall, loadMoreNames) {
  let loading = null;
  let moreNames = null;
  const places = {
    all: big,
    points: toPoints(big),
    findNearest(at) {
      const { index, km } = findNearest(places.points, at);
      return { place: places.all[index], km };
    },
    // Adds the small places behind the big ones, one time, however often it is asked. Gives true when they are here.
    addSmall() {
      loading ??= loadSmall().then(
        (small) => {
          places.all = [...places.all, ...small];
          places.points = joinPoints(places.points, toPoints(small));
          if (moreNames !== null) {
            addToPlaces(places.all, moreNames);
          }
          return true;
        },
        () => {
          loading = null;
          return false;
        },
      );
      return loading;
    },
    // Gives true when the second names and the states are here, also for the small places that come later.
    async addMoreNames() {
      try {
        moreNames ??= await loadMoreNames();
      } catch {
        return false;
      }
      addToPlaces(places.all, moreNames);
      return true;
    },
  };
  return places;
}

// "80 km", and further away "1,900 km".
export function formatKm(km) {
  if (km < 10) {
    return `${Math.round(km)} km`;
  }
  const step = km < 100 ? 10 : 100;
  return `${(Math.round(km / step) * step).toLocaleString("en")} km`;
}

// "The Eibsee" where the name stands on its own: a title, a row, a link. In a sentence it is "the Eibsee".
export const nameAlone = ({ name }) => name.replace(/^the /, "The ");

// "Oslo", "Near Oslo" or "1,900 km from Honolulu".
export function describeWay({ name }, km) {
  if (km <= IN_KM) {
    return name;
  }
  if (km <= NEAR_KM) {
    return `Near ${name}`;
  }
  return `${formatKm(km)} from ${name}`;
}

export async function loadPlaces() {
  const { default: big } = await import("./big-places.json");
  const loadSmall = async () => {
    const { default: small } = await import("./small-places.json");
    return readPlaces(small);
  };
  const loadMoreNames = async () => {
    const { default: columns } = await import("./more-names.json");
    return columns;
  };
  return createPlaces(readPlaces(big), loadSmall, loadMoreNames);
}
