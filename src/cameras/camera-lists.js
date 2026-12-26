// The camera lists: which ones are here, how each one loads, and how its dots come onto the globe. A visitor sees the best cameras and
// videos first. The plain live videos, the road cameras and the webcams of Windy fill the globe around them.
import { createDotParts, cutParts, mixParts } from "../globe/dots/dot-parts.js";
import { DEGREES, EARTH_KM, joinPoints } from "../globe/sphere.js";
import { FILMS } from "../films/films.js";
import { loadMoreFilms, looksLikeMoreFilm } from "../films/more-films.js";
import { takeBreath, takeRest } from "../take-breath.js";
import { createWindyDots } from "../windy/windy-dots.js";
import { isWindyAddress } from "../windy/windy.js";
import { createCameras, findNearestOfAll, loadCameras } from "./cameras.js";
import counts from "./counts.json";
import { askForDown, countWithoutDown } from "./down.js";
import { ROAD_COUNTRY_NAMES, findRoadCountry, loadRoads } from "./roads/roads.js";

// What fills the globe around the best ones of each kind, the best first. filmsAlone: the same videos as films, for who sees only
// videos, where they give way to no camera.
const MORE_OF_KIND = {
  all: ["films", "roads", "windy"],
  pictures: ["roads", "windy"],
  films: ["filmsAlone"],
};

// windy: from createWindy(), or null when this app has no way to ask them.
// createDots(cameras, look, inFront): gives their dots. look: "best", "film" or "road". inFront: the points that they give way to.
// mayPlay(camera): false for one that random and the tour pass by.
// onDots(): other dots show now. onList(name): the list "films" or one of the "roads" is here in full.
export function createCameraLists({ windy, createDots, mayPlay, onDots, onList }) {
  // Each list here is { cameras, dots }, or null until it comes.
  const kinds = { all: null, pictures: null, films: null };
  const more = { films: null, filmsAlone: null, roads: null, windy: null };
  // The best ones of the kind that shows, and in more the lists around them.
  const shown = { kind: "all", cameras: null, dots: null, more: [] };

  // Asked before all else, so the first dots do not wait for it.
  const getDown = askForDown();
  // The addresses that do not work today. Each list leaves them out as it comes in, so nothing else has to know of them.
  let down = new Set();
  const isUp = ({ id }) => !down.has(id);
  // How many work today, of all lists, also of those that come later.
  let countsToday = counts;

  // ---------- What shows ----------

  const getMore = (kind) =>
    MORE_OF_KIND[kind].map((name) => more[name]).filter((one) => one !== null);

  function showKind(kind) {
    for (const [name, { dots }] of Object.entries(kinds)) {
      dots.setVisible(name === kind);
    }
    Object.assign(shown, { kind, ...kinds[kind] });
    showMore();
  }

  function showMore() {
    shown.more = getMore(shown.kind);
    for (const one of Object.values(more)) {
      one?.dots.setVisible(shown.more.includes(one));
    }
    hearDots();
  }

  // By place: how far its nearest camera is, in degrees. Also of one without a dot: then the dot of another one is as near.
  const cameraWays = new Map();

  function hearDots() {
    cameraWays.clear();
    onDots();
  }

  function getCameraWay(place) {
    if (shown.cameras === null) {
      return Infinity;
    }
    if (!cameraWays.has(place)) {
      const seen = [shown, ...shown.more].filter((one) => one !== more.windy || one.hasDots());
      const all = seen.map(({ cameras }) => ({ cameras }));
      cameraWays.set(place, findNearestOfAll(all, place).km / EARTH_KM / DEGREES);
    }
    return cameraWays.get(place);
  }

  // ---------- The best ones ----------

  async function start() {
    const [loaded, downToday] = await Promise.all([loadCameras(), getDown()]);
    down = downToday;
    countsToday = countWithoutDown(counts, down, loaded.all);
    const pictures = createCameras(loaded.all.filter(isUp));
    const films = FILMS.filter(isUp);
    const addBest = (cameras) => ({ cameras, dots: createDots(cameras, "best") });
    kinds.all = addBest(createCameras([...films, ...pictures.all], mayPlay));
    kinds.pictures = addBest(pictures);
    kinds.films = addBest(createCameras(films));
  }

  // ---------- The plain live videos and the road cameras ----------

  // name: of a list in more. look and inFront: as in createDots(). They come in a few frames, never all in one.
  async function addToMore(name, all, look, inFront) {
    const addPart = (cameras, before) => createDots(cameras, look, before);
    for (const part of cutParts(all)) {
      await takeBreath();
      const next = createCameras(part);
      more[name] ??= { cameras: createCameras([]), dots: createDotParts(inFront, addPart) };
      more[name].dots.add(next);
      more[name].cameras.add(next);
      showMore();
    }
  }

  let moreFilmsLoading = null;
  let areMoreFilmsHere = false;

  async function startMoreFilms() {
    const films = mixParts((await loadMoreFilms()).filter(isUp));
    await addToMore("films", films, "film", kinds.all.cameras.points);
    await addToMore("filmsAlone", films, "film", kinds.films.cameras.points);
    kinds.all.cameras.addToRound(films);
    kinds.films.cameras.addToRound(films);
    areMoreFilmsHere = true;
    more.windy?.giveWay();
    onList("films");
  }

  // Loads their list one time, however often it is asked. Gives true when it is here. The best ones come first.
  function askMoreFilms() {
    if (kinds.all === null) {
      return Promise.resolve(false);
    }
    moreFilmsLoading ??= startMoreFilms().then(
      () => true,
      (error) => {
        console.error(error);
        moreFilmsLoading = null;
        return false;
      },
    );
    return moreFilmsLoading;
  }

  // The countries whose road cameras are here.
  const roadCountriesHere = new Set();
  // By country: a promise that gives true when its list is here.
  const roadsLoading = new Map();
  let lastTurn = Promise.resolve();

  function getPointsBeforeRoads() {
    // Without the list of the cameras, the webcams of Windy still come.
    const points = kinds.all?.cameras.points ?? new Float32Array();
    return more.films === null ? points : joinPoints(points, more.films.cameras.points);
  }

  async function startRoads(country) {
    // The live videos keep their place before the roads.
    const [rows] = await Promise.all([loadRoads(country), askMoreFilms()]);
    // The dots of two countries never come in one frame.
    const added = lastTurn.then(() =>
      addToMore("roads", rows.filter(isUp), "road", getPointsBeforeRoads()),
    );
    // One that fails holds up no other country.
    lastTurn = added.catch(() => {});
    await added;
    roadCountriesHere.add(country);
    more.windy?.giveWay();
    onList("roads");
  }

  function askRoadsOf(country) {
    if (!roadsLoading.has(country)) {
      const loading = startRoads(country).then(
        () => true,
        (error) => {
          console.error(error);
          roadsLoading.delete(country);
          return false;
        },
      );
      roadsLoading.set(country, loading);
    }
    return roadsLoading.get(country);
  }

  // Loads the list of each country one time, however often it is asked. Gives true when all are here. The other cameras come first.
  async function askRoads(countries) {
    if (kinds.all === null) {
      return false;
    }
    const answers = await Promise.all(countries.map(askRoadsOf));
    return answers.every((isHere) => isHere);
  }

  // ---------- The webcams of Windy, for who comes close ----------

  // They give way to all of ours, so they come after our last list. One that comes later still, such as for who saves data, takes its
  // room from them.
  let areOurListsHere = false;

  function getPointsBeforeWindy() {
    const before = getPointsBeforeRoads();
    return more.roads === null ? before : joinPoints(before, more.roads.cameras.points);
  }

  // isOnGlobe(): false in a camera.
  function startWindy(globe, isOnGlobe) {
    more.windy = createWindyDots(globe, windy, {
      mayShow: () => areOurListsHere && shown.kind !== "films" && isOnGlobe(),
      getPointsBefore: getPointsBeforeWindy,
      addDots: (cameras, inFront) => createDots(cameras, "road", inFront),
      onChange: hearDots,
    });
    showMore();
  }

  // ---------- All of them ----------

  // One after the other, so the globe is full from the first look and no frame waits. Who saves data gets them only near.
  async function loadAll() {
    if (!navigator.connection?.saveData) {
      await takeRest();
      await askMoreFilms();
      for (const country of ROAD_COUNTRY_NAMES) {
        await takeRest();
        await askRoads([country]);
      }
    }
    areOurListsHere = true;
  }

  // The camera or the film with this address, or null. The lists come in any order, so each one may still be missing.
  const find = (id) =>
    kinds.all?.cameras.findByAddress(id) ??
    more.films?.cameras.findByAddress(id) ??
    more.roads?.cameras.findByAddress(id) ??
    windy?.find(id) ??
    null;

  // The address is one of a road camera, a plain live video or a webcam of Windy, and its list is not here.
  function isWaitingFor(id) {
    const country = findRoadCountry(id);
    if (country !== null) {
      return !roadCountriesHere.has(country);
    }
    if (windy !== null && isWindyAddress(id)) {
      return windy.find(id) === null;
    }
    return !areMoreFilmsHere && looksLikeMoreFilm(id) && find(id) === null;
  }

  // Gives true when Windy answered, also when it does not have this webcam any more.
  const askWindyOf = (id) =>
    windy.askWebcam(id).then(
      () => true,
      () => false,
    );

  // Loads the list that isWaitingFor() waits for. Gives true when it is here.
  function askListOf(id) {
    if (windy !== null && isWindyAddress(id)) {
      return askWindyOf(id);
    }
    const country = findRoadCountry(id);
    return country === null ? askMoreFilms() : askRoads([country]);
  }

  // The nearest one of ours, also when it has no dot from so far.
  function findNearest(place, kind) {
    const ours = [kinds[kind], ...getMore(kind)].filter(
      (one) => one !== null && one !== more.windy,
    );
    return findNearestOfAll(
      ours.map(({ cameras }) => ({ cameras })),
      place,
    );
  }

  // Those that the search finds by their name, or null. The roads are too many for its few lines: a town leads to them.
  function getNamed() {
    const films = shown.kind === "pictures" ? [] : (more.films?.cameras.all ?? []);
    return shown.cameras === null ? null : [...shown.cameras.all, ...films];
  }

  // As in createCameraDots(), for the dots of all lists.
  function showSaved(isSaved, points) {
    for (const one of [...Object.values(kinds), ...Object.values(more)]) {
      one?.dots.showSaved(isSaved, points);
    }
  }

  return {
    shown,
    showKind,
    showSaved,
    showsWindy: () => shown.more.includes(more.windy) && more.windy.hasDots(),
    // Loads the best ones. showKind() may come only after it.
    start,
    startWindy,
    loadAll,
    askMoreFilms,
    askRoads,
    isWaitingFor,
    askListOf,
    find,
    findNearest,
    getCameraWay,
    getNamed,
    getBest: (kind) => kinds[kind],
    getMore,
    getCounts: () => countsToday,
  };
}
