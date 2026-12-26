// The round of random and the tour: which camera comes next. Two stops where something happens, then a view.
import { getSunHeight } from "../globe/sky/sun.js";
import { getHappening } from "./happenings.js";

// With the sun this far under the horizon, a camera still sees something without lamps.
const DUSK_DEGREES = -6;
const MOST_OF_A_SOURCE = 3;
// Each third stop is a view.
const STOPS = 3;

const getKind = ({ id }) => getHappening(id);
const getSource = ({ source }) => source.name;
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

// First a group, then one of it, so a group with many cameras does not come more often.
function pickGroup(list, getGroup) {
  const group = pickOne([...new Set(list.map(getGroup))]);
  return list.filter((camera) => getGroup(camera) === group);
}

// mayShow(camera): passed by is a camera that may not show yet.
export function createRound(all, mayShow) {
  const isPlace = (camera) => camera.isGood || getKind(camera) !== null;
  let places = all.filter(isPlace);
  // The ones of this round.
  let given = new Set();
  let stop = 0;
  // The one that was given last, and the one before it.
  let last = null;
  let before = null;

  const isWorthALook = (camera, date) =>
    mayShow(camera) && (camera.isGoodAtNight || getSunHeight(date, camera) > DUSK_DEGREES);

  // The ones that see something now and had no turn, a few of each source, so no country fills the round.
  function listOpen(date) {
    const counts = new Map();
    for (const camera of given) {
      counts.set(getSource(camera), (counts.get(getSource(camera)) ?? 0) + 1);
    }
    return places.filter(
      (camera) =>
        !given.has(camera) &&
        (counts.get(getSource(camera)) ?? 0) < MOST_OF_A_SOURCE &&
        isWorthALook(camera, date),
    );
  }

  // Never the same source or the same thing twice, one after the other.
  function isOther(camera) {
    if (before === null) {
      return true;
    }
    const kind = getKind(camera);
    return getSource(camera) !== getSource(before) && (kind === null || kind !== getKind(before));
  }

  function choose(date) {
    let open = listOpen(date);
    if (!open.some(isOther)) {
      given = new Set();
      open = listOpen(date);
    }
    // With only one source there is no other.
    const others = open.some(isOther) ? open.filter(isOther) : open;
    const isView = stop % STOPS === STOPS - 1;
    const wanted = others.filter((camera) => (getKind(camera) === null) === isView);
    const list = wanted.length > 0 ? wanted : others;
    return pickOne(pickGroup(pickGroup(list, getKind), getSource));
  }

  function getNextGood(date) {
    before = last;
    last = choose(date) ?? null;
    if (last !== null) {
      given.add(last);
      stop += 1;
    }
    return last;
  }

  return {
    getNextGood,
    // When the last one shows nothing: another one in its place. The source of the one before it, still on the screen, does not come again.
    getAnotherGood(date) {
      last = before;
      stop -= 1;
      return getNextGood(date);
    },
    // A camera that was chosen some time ago can be on the screen by now, or in the dark.
    isStillNext: (camera, here, date) => camera !== here && isWorthALook(camera, date),
    // More cameras are here. Only the ones where something happens come in.
    addToRound(cameras) {
      places = [...places, ...cameras.filter(isPlace)];
    },
  };
}
