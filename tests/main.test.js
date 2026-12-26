// Where the address leads: the question before the first film with the button Back, and a searched place without the cameras. The parts
// that draw are left out.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import counts from "../src/cameras/counts.json";

const parts = vi.hoisted(() => ({ canLoadCameras: true }));
const nothing = () => {};

vi.mock("../src/globe/globe.js", () => ({
  createGlobe: () => ({
    flyTo: parts.flyTo,
    getHomeDistance: () => 4,
    onFrame: (frame) => (parts.frame = frame),
    requestDraw() {},
    pick: () => null,
    getDegreesPerPixel: () => 0.01,
    view: parts.view,
  }),
}));
vi.mock("../src/globe/earth/earth.js", () => ({
  createEarth: () => ({
    uniforms: { uSun: {} },
    setTime() {},
    showFirst: async () => {
      parts.hasFirstEarth = true;
    },
    showFine: async () => {},
    showClouds: async () => null,
  }),
}));
vi.mock("../src/cameras/camera-view.js", () => ({
  createCameraView: () => ({
    open(camera, how) {
      parts.shown = camera;
      parts.how = how;
      parts.opened += 1;
    },
    close: () => (parts.shown = null),
    getCamera: () => parts.shown,
    skip() {},
    leaveForGlobe() {
      parts.globePresses += 1;
      return false;
    },
    renew() {},
    isWaiting: () => false,
  }),
}));
vi.mock("../src/cameras/cameras.js", async (importOriginal) => {
  const { createCameras, findNearestOfAll } = await importOriginal();
  return {
    createCameras,
    findNearestOfAll,
    async loadCameras() {
      await parts.camerasWait;
      if (!parts.canLoadCameras) {
        throw new Error("no line");
      }
      return createCameras([CAMERA]);
    },
  };
});
vi.mock("../src/cameras/roads/roads.js", () => ({
  ROAD_COUNTRY_NAMES: ["norway", "iowa"],
  findRoadCountry: (id) => /^road-(norway|iowa)-/.exec(id)?.[1] ?? null,
  // As if Hawaii was in Iowa.
  listRoadCountries: ({ longitude }) => {
    if (longitude < -80) {
      return ["iowa"];
    }
    return longitude > 0 ? ["norway"] : [];
  },
  async loadRoads(country) {
    parts.roadLoads.push(country);
    await parts.roadsWait;
    if (!parts.canLoadRoads) {
      throw new Error("no line");
    }
    return country === "norway" ? [ROAD] : [ROAD_OF_IOWA, ROAD_AT_FILM];
  },
}));
vi.mock("../src/films/more-films.js", async (importOriginal) => ({
  ...(await importOriginal()),
  async loadMoreFilms() {
    parts.filmLoads += 1;
    if (!parts.canLoadFilms) {
      throw new Error("no line");
    }
    return [FILM_OF_TIMBUKTU, FILM_AT_TEIDE, FILM_OF_SHIBUYA];
  },
}));
vi.mock("../src/search/search-box.js", () => ({
  createSearch(options) {
    parts.goToPlace = options.goToPlace;
    return { listsHaveCome() {}, camerasHaveChanged() {} };
  },
}));
vi.mock("../src/screen/words.js", () => ({
  showGlobeWords() {},
  showNoCameras: () => (parts.saysNoCameras = true),
  showNoGlobe() {},
  showNote: (note) => (parts.note = note),
  showPlaceWords: (...words) => (parts.placeWords = words),
  updateWords() {},
}));
vi.mock("../src/globe/dots/camera-dots.js", () => ({
  DOT_LOOKS: {},
  createCameraDots(_, { all }) {
    if (all.some(({ id }) => id === parts.badDot)) {
      throw new Error("no room");
    }
    parts.withDot.push(...all.map(({ id }) => id));
    return {
      setVisible() {},
      showSaved() {},
      getGap: (index) => (all[index].id === FILM_AT_TEIDE.id ? 0 : 1),
    };
  },
}));
vi.mock("../src/globe/sky/space.js", () => ({ createSpace: () => ({ setTime() {} }) }));
vi.mock("../src/globe/plus.js", () => ({ createPlus: () => ({ putOn() {} }) }));
vi.mock("../src/globe/turn.js", () => ({
  createTurn(_, mayTurn) {
    parts.mayTurn = mayTurn;
    return { wait() {}, isTurning() {} };
  },
}));
vi.mock("../src/globe/hands.js", () => ({ addHands() {} }));
vi.mock("../src/places/names.js", () => ({ createNames: () => (parts.hasNames = true) }));
vi.mock("../src/windy/windy.js", async (importOriginal) => ({
  ...(await importOriginal()),
  // "" as in the app that is online: no webcams of Windy.
  get WINDY_SERVICE() {
    return parts.windyService;
  },
}));
vi.mock("../src/windy/windy-dots.js", () => ({
  createWindyDots(_, __, { getPointsBefore }) {
    parts.getPointsBeforeWindy = getPointsBefore;
    return {
      cameras: {
        all: [],
        points: new Float32Array(),
        findByAddress: () => null,
        findInTown: () => null,
      },
      hasDots: () => false,
      // What stands before the dots of Windy when they make room.
      giveWay: () => parts.windyGaveWayTo.push(getPointsBefore().length / 3),
      dots: { setVisible() {}, showSaved() {} },
    };
  },
}));
vi.mock("../src/places/places.js", async (importOriginal) => ({
  ...(await importOriginal()),
  loadPlaces: async () => ({ all: [], addSmall: async () => true }),
}));
vi.mock("../src/films/film-screen.js", () => ({
  createFilmScreen: (options) => (parts.film = options),
}));
vi.mock("../src/saved/star.js", () => ({ createStar: () => ({ show() {} }) }));
vi.mock("../src/saved/saved-panel.js", () => ({
  createSavedPanel({ savedList, play }) {
    parts.playSaved = play;
    parts.savedList = savedList;
    return { close() {}, listsHaveCome() {}, update() {} };
  },
}));
vi.mock("../src/screen/about/about.js", () => ({
  createAbout({ lookAt }) {
    parts.lookAt = lookAt;
    return {
      isOpen: () => parts.isAboutOpen,
      close: () => (parts.isAboutOpen = false),
      setCloudDay() {},
    };
  },
}));
vi.mock("../src/screen/credits.js", () => ({ startGlobeCredit: () => () => {} }));
vi.mock("../src/screen/place-label.js", () => ({ getLabelBox: () => null, updateLabel() {} }));
vi.mock("../src/screen/kind-switch.js", () => ({
  createKindSwitch(chooseKind) {
    parts.chooseKind = chooseKind;
    return {
      show: (kind) => (parts.kind = kind),
      showCounts: (counts) => parts.counts.push(counts),
    };
  },
}));
vi.mock("../src/screen/pointing.js", () => ({
  createPointing: () => ({
    leave() {},
    hold() {},
    letGo() {},
    listsHaveChanged() {},
    isOnDot: () => false,
    isOnWords: () => parts.isOnWords,
  }),
}));
vi.mock("../src/screen/quiet-screen.js", () => ({
  createQuietScreen({ isLoading }) {
    parts.isLoading = isLoading;
    return { wake() {} };
  },
}));
vi.mock("../src/screen/sun-line.js", () => ({ startSunLine() {} }));
vi.mock("../src/screen/fixed-boxes.js", () => ({ followFixedBoxes: () => () => [] }));
vi.mock("../src/screen/tour.js", () => ({
  createTour(_, goToNext) {
    parts.goToNext = goToNext;
    return {
      stop: () => (parts.isTourOn = false),
      isOn: () => parts.isTourOn,
      play(goTo) {
        parts.isTourOn = true;
        parts.goToNext = goTo;
        goTo();
      },
      skip: () => parts.goToNext(),
    };
  },
}));

const CAMERA = {
  id: "teide",
  name: "Teide",
  latitude: 28.3,
  longitude: -16.5,
  zone: "Atlantic/Canary",
  smallPicture: null,
  isGood: true,
  isGoodAtNight: true,
  source: {},
};
const ROAD = {
  ...CAMERA,
  isGood: false,
  isGoodAtNight: false,
  id: "road-norway-oslo",
  name: "Oslo",
  latitude: 59.9,
  longitude: 10.7,
};
const ROAD_OF_IOWA = {
  ...ROAD,
  id: "road-iowa-ames",
  name: "Ames",
  latitude: 42,
  longitude: -93.6,
};
const AMES = { name: "Ames", latitude: 42.03, longitude: -93.62, zone: "America/Chicago" };
const HILO = { name: "Hilo", latitude: 19.45, longitude: -155.2, zone: "Pacific/Honolulu" };
const ROAD_AT_FILM = { ...ROAD, ...HILO, id: "road-iowa-hilo" };
const OSLO = { name: "Oslo", latitude: 59.91, longitude: 10.75, zone: "Europe/Oslo" };
const TIMBUKTU = { name: "Timbuktu", latitude: 16.77, longitude: -3, zone: "Africa/Bamako" };
const FILM_OF_TIMBUKTU = { ...ROAD, ...TIMBUKTU, id: "live-TOWN__-abcd", youtube: "TOWN__-abcd" };
const FILM_AT_TEIDE = { ...CAMERA, isGood: false, id: "live-TEIDE_-abcd", youtube: "TEIDE_-abcd" };
// Its address is one of those where something happens (happenings.js).
const FILM_OF_SHIBUYA = {
  ...FILM_OF_TIMBUKTU,
  name: "Tokyo",
  latitude: 35.66,
  longitude: 139.7,
  id: "live-dfVK7ld38Ys",
  youtube: "dfVK7ld38Ys",
  isGoodAtNight: true,
};
const LISBON = { name: "Lisbon", latitude: 38.7, longitude: -9.1, zone: "Europe/Lisbon" };
const FILM = "#live-kilauea";

let page;
let steps;
let at;
let elements;

// The history of a browser, with "" for the globe.
function makeHistory() {
  steps = [""];
  at = 0;
  const tell = () => page.dispatchEvent(new Event("hashchange"));
  vi.stubGlobal("location", {
    pathname: "/",
    search: "",
    get hash() {
      return steps[at];
    },
    set hash(hash) {
      const next = hash === "" ? "" : `#${hash.replace("#", "")}`;
      if (next !== steps[at]) {
        steps = [...steps.slice(0, at + 1), next];
        at += 1;
        tell();
      }
    },
  });
  vi.stubGlobal("history", {
    replaceState: (_, __, address) => (steps[at] = address.replace(/^[^#]*/, "")),
    back() {
      at -= 1;
      tell();
    },
  });
}

function makeElement() {
  const element = Object.assign(new EventTarget(), {
    open: false,
    returnValue: "",
    classList: { add() {}, remove() {}, toggle() {}, contains: () => true },
    focus: vi.fn(),
    click: () => element.dispatchEvent(new Event("click")),
    attributes: {},
    setAttribute: (name, value) => (element.attributes[name] = value),
    querySelector: () => ({}),
    contains: (other) => other === element,
    showModal() {
      element.open = true;
    },
    close(value) {
      if (element.open) {
        element.open = false;
        element.returnValue = value ?? element.returnValue;
        // The browser tells it a moment later.
        setTimeout(() => element.dispatchEvent(new Event("close")));
      }
    },
  });
  return element;
}

const stubDown = (answer) =>
  vi.stubGlobal("fetch", async (address) => {
    expect(address).toBe("down.json");
    return (await answer).clone();
  });

const getQuestion = () => elements.get("youtube-question");
const waitABit = () => new Promise((resolve) => setTimeout(resolve, 80));
async function answer(value) {
  getQuestion().close(value);
  await waitABit();
}

beforeEach(async () => {
  vi.resetModules();
  Object.assign(parts, {
    counts: [],
    withDot: [],
    note: "",
    canLoadCameras: true,
    camerasWait: null,
    hasNames: false,
    windyService: "",
    canLoadRoads: true,
    canLoadFilms: true,
    filmLoads: 0,
    roadsWait: null,
    roadLoads: [],
    saysNoCameras: false,
    view: { distance: 4 },
    shown: null,
    opened: 0,
    placeWords: null,
    flyTo: vi.fn(),
    isAboutOpen: false,
    isOnWords: false,
    globePresses: 0,
    isTourOn: false,
    hasFirstEarth: false,
    badDot: null,
    getPointsBeforeWindy: null,
    windyGaveWayTo: [],
  });
  elements = new Map();
  page = new EventTarget();
  makeHistory();
  const get = (id) => elements.get(id) ?? elements.set(id, makeElement()).get(id);
  // The dev server knows no down.json, and sends the page in its place.
  stubDown(new Response("<!doctype html>"));
  vi.stubGlobal("document", {
    getElementById: get,
    querySelectorAll: () => [],
    documentElement: makeElement(),
    body: makeElement(),
    fonts: { ready: Promise.resolve() },
  });
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  // Who saves data gets a list only when it is needed.
  vi.stubGlobal("navigator", { connection: { saveData: true } });
  vi.stubGlobal("innerWidth", 1440);
  vi.stubGlobal("innerHeight", 900);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "" }));
  vi.stubGlobal("setInterval", nothing);
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  vi.spyOn(console, "error").mockImplementation(nothing);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("'Stay with pictures' leads back to the camera that was open, and Back asks no new question", async () => {
  await import("../src/main.js");
  location.hash = "teide";
  location.hash = FILM;
  expect(getQuestion().open).toBe(true);
  await answer("no");
  expect(location.hash).toBe("#teide");
  expect(parts.shown).toBe(CAMERA);
  expect(parts.opened).toBe(1);

  history.back();
  expect(parts.shown).toBe(CAMERA);
  expect(getQuestion().open).toBe(false);
});

test("'Stay with pictures' leads to the globe when no camera was open", async () => {
  await import("../src/main.js");
  location.hash = FILM;
  await answer("no");
  expect(location.hash).toBe("");
  expect(parts.shown).toBeNull();
});

test("'Stay with pictures' after a search leads to a camera with pictures in that place", async () => {
  await import("../src/main.js");
  parts.goToPlace({ place: HILO, spot: "Hawaii" });
  await waitABit();
  expect(location.hash).toBe(FILM);
  await answer("no");
  await waitABit();
  expect(location.hash).toBe("#road-iowa-hilo");
  expect(parts.shown.id).toBe("road-iowa-hilo");
});

test("'Stay with pictures' after a search shows the place when no camera with pictures is there", async () => {
  parts.canLoadRoads = false;
  await import("../src/main.js");
  parts.goToPlace({ place: HILO, spot: "Hawaii" });
  await waitABit();
  await answer("no");
  await waitABit();
  expect(location.hash).toBe("");
  expect(parts.placeWords[0]).toBe(HILO);
});

describe("after 'Stay with pictures'", () => {
  async function sayNo() {
    await import("../src/main.js");
    location.hash = FILM;
    await answer("no");
  }

  test("a search of a town opens a camera with a picture there, and asks nothing", async () => {
    await sayNo();
    parts.goToPlace({ place: HILO, spot: "Hawaii" });
    await waitABit();
    expect(getQuestion().open).toBe(false);
    expect(parts.shown.id).toBe("road-iowa-hilo");
  });

  test("a town with only a live video shows the way to the nearest camera with a picture", async () => {
    await sayNo();
    parts.goToPlace({ place: TIMBUKTU, spot: "Mali" });
    await waitABit();
    expect(getQuestion().open).toBe(false);
    expect(parts.shown).toBeNull();
    expect(parts.placeWords[0]).toBe(TIMBUKTU);
    expect(parts.placeWords[2].camera).toBe(CAMERA);
  });

  test("the search that led to the question offers a camera with a picture too", async () => {
    await import("../src/main.js");
    parts.goToPlace({ place: TIMBUKTU, spot: "Mali" });
    await waitABit();
    await answer("no");
    await waitABit();
    expect(parts.placeWords[2].camera).toBe(CAMERA);
  });

  test("who opens a live video by itself gets the question, and a yes ends the no", async () => {
    await sayNo();
    location.hash = FILM;
    expect(getQuestion().open).toBe(true);
    await answer("yes");
    expect(location.hash).toBe(FILM);
    parts.goToPlace({ place: TIMBUKTU, spot: "Mali" });
    await waitABit();
    expect(parts.shown.id).toBe(FILM_OF_TIMBUKTU.id);
  });

  test("the filter shows the live videos, and only one of them asks", async () => {
    await sayNo();
    await parts.chooseKind("films");
    expect(parts.kind).toBe("films");
    expect(getQuestion().open).toBe(false);
    location.hash = FILM;
    expect(getQuestion().open).toBe(true);
  });

  test("the button Back is no answer: the next search asks", async () => {
    await import("../src/main.js");
    location.hash = FILM;
    history.back();
    await waitABit();
    parts.goToPlace({ place: HILO, spot: "Hawaii" });
    await waitABit();
    expect(getQuestion().open).toBe(true);
  });
});

test("the tour goes on when the address comes back to the camera that shows", async () => {
  await import("../src/main.js");
  location.hash = "teide";
  parts.isTourOn = true;
  page.dispatchEvent(new Event("hashchange"));
  expect(parts.isTourOn).toBe(true);
  expect(parts.opened).toBe(1);
});

test("the button Back closes the question, and the camera stays at its address", async () => {
  await import("../src/main.js");
  location.hash = "teide";
  location.hash = FILM;
  history.back();
  await waitABit();
  expect(getQuestion().open).toBe(false);
  expect(location.hash).toBe("#teide");
  expect(parts.shown).toBe(CAMERA);
});

test("after a yes the film shows", async () => {
  await import("../src/main.js");
  location.hash = FILM;
  await answer("yes");
  expect(parts.shown.id).toBe("live-kilauea");
  expect(location.hash).toBe(FILM);
});

test("the question about live videos stays open while the tour plays: the tour stops for it", async () => {
  await import("../src/main.js");
  location.hash = "teide";
  parts.isTourOn = true;
  parts.chooseKind("films");
  expect(getQuestion().open).toBe(true);
  expect(parts.isTourOn).toBe(false);
  await answer("yes");
  expect(parts.kind).toBe("films");
});

test('"About" closes when a film comes on the screen, and the title gets the keyboard', async () => {
  await import("../src/main.js");
  parts.isAboutOpen = true;
  parts.film.onShow();
  expect(parts.isAboutOpen).toBe(false);
  expect(elements.get("title").focus).toHaveBeenCalled();
});

test('the Earth stays at the sun of "About" when a press closes the window, until someone presses the globe', async () => {
  await import("../src/main.js");
  document.body.classList.contains = () => false;
  const press = (target) => {
    const event = new Event("pointerdown");
    Object.defineProperty(event, "target", { value: target });
    page.dispatchEvent(event);
  };
  expect(parts.mayTurn()).toBe(true);
  parts.lookAt("day");
  press(document.getElementById("about"));
  expect(parts.mayTurn()).toBe(false);
  press(document.getElementById("globe"));
  expect(parts.mayTurn()).toBe(true);
});

test("the globe turns to a searched place, also without the list of the cameras", async () => {
  parts.canLoadCameras = false;
  await import("../src/main.js");
  parts.goToPlace({ place: LISBON, spot: "Portugal" });
  expect(parts.flyTo.mock.calls[0][0]).toMatchObject({ latitude: 38.7, longitude: -9.1 });
  expect(parts.placeWords).toEqual([LISBON, "Portugal", undefined]);
});

test("who saves data gets the list of the road cameras only from near", async () => {
  await import("../src/main.js");
  document.body.classList.contains = () => false;
  parts.frame();
  await waitABit();
  expect(parts.roadLoads).toEqual([]);
  // Near, but over the sea.
  Object.assign(parts.view, { latitude: 40, longitude: -30, distance: 1.2 });
  parts.frame();
  await waitABit();
  expect(parts.roadLoads).toEqual([]);
  Object.assign(parts.view, { latitude: 61, longitude: 9 });
  parts.frame();
  parts.frame();
  await waitABit();
  expect(parts.roadLoads).toEqual(["norway"]);
  Object.assign(parts.view, { latitude: 42, longitude: -93 });
  parts.frame();
  await waitABit();
  expect(parts.roadLoads).toEqual(["norway", "iowa"]);
});

test("a search loads the list of its own country, and the one that was there stays", async () => {
  await import("../src/main.js");
  parts.goToPlace({ place: AMES, spot: "United States" });
  await waitABit();
  expect(location.hash).toBe("#road-iowa-ames");
  expect(parts.roadLoads).toEqual(["iowa"]);
  parts.goToPlace({ place: OSLO, spot: "Norway" });
  await waitABit();
  expect(location.hash).toBe("#road-norway-oslo");
  history.back();
  await waitABit();
  expect(parts.shown.name).toBe("Ames");
  expect(parts.roadLoads).toEqual(["iowa", "norway"]);
});

test("a town with no other camera opens its road camera", async () => {
  await import("../src/main.js");
  parts.goToPlace({ place: OSLO, spot: "Norway" });
  await waitABit();
  expect(location.hash).toBe("#road-norway-oslo");
  expect(parts.shown.name).toBe("Oslo");
});

test("a town with a camera of its own opens that one, and asks for no roads", async () => {
  await import("../src/main.js");
  parts.goToPlace({ place: { ...CAMERA, latitude: 28.35 }, spot: "Spain" });
  await waitABit();
  expect(parts.shown).toBe(CAMERA);
  expect(parts.roadLoads).toEqual([]);
});

test("a searched town still shows when the road cameras do not come", async () => {
  parts.canLoadRoads = false;
  await import("../src/main.js");
  parts.goToPlace({ place: OSLO, spot: "Norway" });
  await waitABit();
  expect(parts.placeWords[0]).toBe(OSLO);
});

test("random and the tour never go to a road camera, also from one", async () => {
  await import("../src/main.js");
  for (const goOn of [
    () => elements.get("random").dispatchEvent(new Event("click")),
    () => parts.goToNext(),
  ]) {
    parts.goToPlace({ place: OSLO, spot: "Norway" });
    await waitABit();
    expect(parts.shown.id).toBe("road-norway-oslo");
    goOn();
    expect(parts.shown).toBe(CAMERA);
  }
});

test("random and the tour go to a plain live video where something happens, as soon as the list is here", async () => {
  await import("../src/main.js");
  parts.chooseKind("films");
  await answer("yes");
  const goOn = [
    () => elements.get("random").dispatchEvent(new Event("click")),
    () => parts.goToNext(),
  ];
  const listStops = () =>
    Array.from({ length: 200 }, (_, i) => {
      goOn[i % 2]();
      return parts.shown.id;
    });
  // The list does not come.
  parts.canLoadFilms = false;
  parts.goToPlace({ place: TIMBUKTU, spot: "Mali" });
  await waitABit();
  expect(listStops()).not.toContain(FILM_OF_SHIBUYA.id);
  parts.canLoadFilms = true;
  parts.goToPlace({ place: TIMBUKTU, spot: "Mali" });
  await waitABit();
  const stops = listStops();
  expect(stops).toContain(FILM_OF_SHIBUYA.id);
  expect(stops).not.toContain(FILM_OF_TIMBUKTU.id);
});

test("a shared link opens a road camera", async () => {
  steps = ["#road-norway-oslo"];
  await import("../src/main.js");
  await waitABit();
  expect(parts.shown.id).toBe("road-norway-oslo");
  expect(parts.saysNoCameras).toBe(false);
});

test("a link to a road camera without its list says that the cameras did not load", async () => {
  steps = ["#road-norway-oslo"];
  parts.canLoadRoads = false;
  await import("../src/main.js");
  await waitABit();
  expect(parts.shown).toBeNull();
  expect(parts.saysNoCameras).toBe(true);
});

const never = new Promise(nothing);
const keepSaved = (...ids) =>
  vi.stubGlobal("localStorage", {
    getItem: (key) => (key === "meanwhile-saved" ? JSON.stringify(ids) : null),
    setItem() {},
  });

test("a saved road camera whose list does not come holds up no other camera", async () => {
  keepSaved("road-norway-oslo");
  parts.roadsWait = never;
  steps = ["#teide"];
  await import("../src/main.js");
  expect(parts.roadLoads).toEqual(["norway"]);
  expect(parts.shown).toBe(CAMERA);
});

test("the names of the towns come also when the cameras are slow and one is saved", async () => {
  keepSaved("teide");
  parts.windyService = "/windy-service";
  parts.camerasWait = waitABit();
  await import("../src/main.js");
  expect(parts.hasNames).toBe(true);
  expect(console.error).not.toHaveBeenCalled();
});

test("the list of a saved road camera is asked again a minute after it did not come", async () => {
  keepSaved("road-norway-oslo", "road-norway-gone");
  parts.canLoadRoads = false;
  vi.useFakeTimers();
  try {
    await import("../src/main.js");
    await vi.advanceTimersByTimeAsync(59 * 1000);
    expect(parts.roadLoads).toEqual(["norway"]);
    parts.canLoadRoads = true;
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(parts.roadLoads).toEqual(["norway", "norway"]);
  } finally {
    vi.useRealTimers();
  }
});

test("a saved webcam that Windy did not answer for is asked again after a minute, not at each change", async () => {
  parts.windyService = "/windy-service";
  keepSaved("windy-77");
  let asked = 0;
  vi.stubGlobal("fetch", async (address) => {
    asked += address === "/windy-service/webcams/77" ? 1 : 0;
    return new Response("", { status: 502 });
  });
  vi.useFakeTimers();
  try {
    await import("../src/main.js");
    await vi.advanceTimersByTimeAsync(1000);
    for (let i = 0; i < 20; i++) {
      page.dispatchEvent(Object.assign(new Event("storage"), { key: "meanwhile-saved" }));
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(asked).toBe(1);
    await vi.advanceTimersByTimeAsync(70 * 1000);
    expect(asked).toBe(2);
  } finally {
    vi.useRealTimers();
  }
});

test("a searched place shows after some seconds when the list of its road cameras is slow", async () => {
  parts.roadsWait = never;
  vi.useFakeTimers();
  try {
    await import("../src/main.js");
    parts.goToPlace({ place: OSLO, spot: "Norway" });
    await vi.advanceTimersByTimeAsync(1000);
    expect(parts.placeWords).toBeNull();
    await vi.advanceTimersByTimeAsync(2500);
    expect(parts.placeWords[0]).toBe(OSLO);
  } finally {
    vi.useRealTimers();
  }
});

test("who moves the globe or presses Escape while a search waits for its list stays there", async () => {
  await import("../src/main.js");
  let come;
  const leaves = [
    () => elements.get("globe").dispatchEvent(new Event("pointerdown")),
    () => page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" })),
  ];
  for (const leave of leaves) {
    parts.roadsWait = new Promise((resolve) => (come = resolve));
    parts.goToPlace({ place: leave === leaves[0] ? OSLO : AMES, spot: "" });
    leave();
    come();
    await waitABit();
    expect(location.hash).toBe("");
    expect(parts.placeWords).toBeNull();
  }
});

describe("a shared link whose list is slow", () => {
  const LINE = "The camera is on its way.";
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  test("shows the globe and a quiet line, and the camera of the road comes when it is here", async () => {
    let come;
    parts.roadsWait = new Promise((resolve) => (come = resolve));
    steps = ["#road-norway-oslo"];
    await import("../src/main.js");
    expect(parts.hasFirstEarth).toBe(true);
    expect(parts.note).toBe(LINE);
    expect(parts.shown).toBeNull();
    come();
    await waitABit();
    expect(parts.shown.id).toBe("road-norway-oslo");
    expect(parts.how.flightMs).toBeGreaterThan(0);
  });

  test("shows the globe while Windy is slow, and says when it does not answer", async () => {
    let fail;
    parts.windyService = "/windy-service";
    const slow = new Promise((_, reject) => (fail = reject));
    vi.stubGlobal("fetch", async (path) => (path === "down.json" ? new Response("") : slow));
    steps = ["#windy-1234567"];
    await import("../src/main.js");
    expect(parts.hasFirstEarth).toBe(true);
    expect(parts.note).toBe(LINE);
    fail(new Error("too late"));
    await waitABit();
    expect(parts.note).toBe("Windy does not answer right now.");
  });

  test("opens at once, with no line and no flight, when the list is quick", async () => {
    steps = ["#road-norway-oslo"];
    await import("../src/main.js");
    expect(parts.shown.id).toBe("road-norway-oslo");
    expect(parts.how.flightMs).toBe(0);
    await wait(500);
    expect(parts.note).toBe("");
  });

  test.each([
    [
      "presses Escape",
      () => page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" })),
    ],
    ["searches a place", () => parts.goToPlace({ place: LISBON, spot: "", isCountry: true })],
  ])("stays away when the visitor %s in that time", async (_, goOn) => {
    let come;
    parts.roadsWait = new Promise((resolve) => (come = resolve));
    steps = ["#road-norway-oslo"];
    await import("../src/main.js");
    goOn();
    come();
    await waitABit();
    expect(location.hash).toBe("");
    expect(parts.note).toBe("");
    expect(parts.shown).toBeNull();
  });
});

describe("the way on while an address waits for its list", () => {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  test("a searched town shows, also when the search gives its step in the history back", async () => {
    parts.roadsWait = never;
    steps = ["#road-norway-oslo"];
    await import("../src/main.js");
    parts.goToPlace({ place: LISBON, spot: "Portugal" });
    const newURL = "https://meanwhile.test/#road-norway-oslo";
    page.dispatchEvent(Object.assign(new Event("hashchange"), { newURL }));
    await waitABit();
    expect(parts.placeWords?.[0]).toBe(LISBON);
  });

  test("another camera that opens at once never gets the line of the one that waited", async () => {
    parts.roadsWait = never;
    await import("../src/main.js");
    location.hash = "road-norway-oslo";
    location.hash = "teide";
    await wait(500);
    expect(parts.shown).toBe(CAMERA);
    expect(parts.note).toBe("");
  });

  test("a step of the walk ends the waiting, so the screen can go quiet", async () => {
    steps = ["#teide"];
    await import("../src/main.js");
    parts.goToPlace({ place: AMES, spot: "Iowa" });
    await waitABit();
    parts.roadsWait = never;
    location.hash = "road-norway-oslo";
    expect(parts.isLoading()).toBe(true);
    elements.get("walk-next").click();
    expect(location.hash).not.toBe("#road-norway-oslo");
    expect(parts.isLoading()).toBe(false);
  });
});

test("a press on the words of a camera without a picture does not close it", async () => {
  await import("../src/main.js");
  const press = () =>
    elements
      .get("globe")
      .dispatchEvent(Object.assign(new Event("pointerdown"), { clientX: 1, clientY: 1 }));
  parts.isOnWords = true;
  press();
  expect(parts.globePresses).toBe(0);
  parts.isOnWords = false;
  press();
  expect(parts.globePresses).toBe(1);
});

test("the tour under 'Live videos' after a no asks before it starts, not at each step", async () => {
  await import("../src/main.js");
  parts.chooseKind("films");
  await answer("no");
  await parts.chooseKind("films");
  expect(parts.kind).toBe("films");
  const start = parts.goToNext;
  parts.isTourOn = true;
  start();
  expect(getQuestion().open).toBe(true);
  expect(parts.isTourOn).toBe(false);
  expect(location.hash).toBe("");
  await answer("yes");
  expect(parts.isTourOn).toBe(true);
  expect(parts.shown?.youtube).toBeDefined();
});

describe('"Play these" and live videos', () => {
  const play = async (...ids) => {
    keepSaved(...ids);
    await import("../src/main.js");
    await waitABit();
    parts.playSaved();
  };

  test("the tour passes by the live videos until there is a yes, and never asks on its way", async () => {
    await play("live-kilauea", "teide", "live-monterey", "road-norway-oslo");
    for (const id of ["teide", "road-norway-oslo", "teide"]) {
      await waitABit();
      expect(getQuestion().open).toBe(false);
      expect(parts.shown.id).toBe(id);
      parts.goToNext();
    }
    expect(parts.isTourOn).toBe(true);
  });

  test("with only live videos the press asks one time, and after a no nothing plays", async () => {
    await play("live-kilauea", "live-monterey");
    expect(getQuestion().open).toBe(true);
    expect(parts.isTourOn).toBe(false);
    await answer("no");
    expect(getQuestion().open).toBe(false);
    expect(parts.shown).toBeNull();
    expect(parts.isTourOn).toBe(false);
  });

  test("with one picture on the screen and one live video the press asks too", async () => {
    steps = ["#teide"];
    await play("teide", "live-monterey");
    expect(getQuestion().open).toBe(true);
    await answer("no");
    expect(parts.isTourOn).toBe(false);
    expect(parts.shown.id).toBe("teide");
    parts.playSaved();
    await answer("yes");
    expect(parts.isTourOn).toBe(true);
    expect(parts.shown.id).toBe("live-monterey");
  });

  test("with only live videos the tour plays them after a yes", async () => {
    await play("live-kilauea", "live-monterey");
    await answer("yes");
    expect(parts.shown.id).toBe("live-kilauea");
    parts.goToNext();
    expect(parts.shown.id).toBe("live-monterey");
    expect(parts.isTourOn).toBe(true);
  });
});

test("the dots of Windy make room when a list of ours comes later", async () => {
  parts.windyService = "/windy-service";
  await import("../src/main.js");
  const before = parts.getPointsBeforeWindy().length / 3;
  parts.goToPlace({ place: OSLO, spot: "Norway" });
  await waitABit();
  // Three live videos, then one road camera.
  expect(parts.windyGaveWayTo).toEqual([before + 3, before + 4]);
});

test("the dots of Windy come also without the list of the cameras", async () => {
  parts.windyService = "/windy-service";
  parts.canLoadCameras = false;
  await import("../src/main.js");
  expect(parts.getPointsBeforeWindy()).toHaveLength(0);
});

test("a road list that fails holds up no other country", async () => {
  parts.badDot = "road-norway-oslo";
  await import("../src/main.js");
  parts.goToPlace({ place: OSLO, spot: "Norway" });
  await waitABit();
  parts.goToPlace({ place: AMES, spot: "Iowa" });
  await waitABit();
  expect(parts.shown?.id).toBe("road-iowa-ames");
});

test("a search stops the tour, so its next step does not take the place away", async () => {
  await import("../src/main.js");
  parts.isTourOn = true;
  parts.goToPlace({ place: OSLO, spot: "Norway" });
  expect(parts.isTourOn).toBe(false);
  await waitABit();
  expect(parts.shown.id).toBe("road-norway-oslo");
});

test("all lists load by themselves after the globe stands", async () => {
  vi.stubGlobal("navigator", {});
  vi.useFakeTimers();
  try {
    await import("../src/main.js");
    await vi.advanceTimersByTimeAsync(5000);
    expect(parts.filmLoads).toBe(1);
    expect(parts.roadLoads).toEqual(["norway", "iowa"]);
  } finally {
    vi.useRealTimers();
  }
});

test("a town opens a plain live video, after the question, and a best camera comes before it", async () => {
  await import("../src/main.js");
  parts.goToPlace({ place: TIMBUKTU, spot: "Mali" });
  await waitABit();
  expect(location.hash).toBe("#live-TOWN__-abcd");
  expect(getQuestion().open).toBe(true);
  await answer("yes");
  expect(parts.shown.id).toBe("live-TOWN__-abcd");
  parts.goToPlace({ place: CAMERA, spot: "Spain" });
  await waitABit();
  expect(parts.shown).toBe(CAMERA);
});

describe("the walk from camera to camera", () => {
  const press = (id) => elements.get(id).dispatchEvent(new Event("click"));
  const pressKey = (key, more) =>
    page.dispatchEvent(Object.assign(new Event("keydown", { cancelable: true }), { key }, more));
  const getName = (id) => elements.get(id).attributes["aria-label"];
  const isOff = (id) => elements.get(id).attributes["aria-disabled"] === true;

  async function startWithAllLists({ hasYes = true } = {}) {
    vi.stubGlobal("navigator", { connection: {} });
    vi.stubGlobal("localStorage", {
      getItem: (key) => (key === "meanwhile-youtube" && hasYes ? "yes" : null),
      setItem() {},
    });
    await import("../src/main.js");
    await vi.waitFor(() => expect(parts.withDot).toContain("road-iowa-ames"));
    await waitABit();
    location.hash = "teide";
  }

  test("goes to the nearest one and back in one step of the history, and Back leaves it", async () => {
    await startWithAllLists();
    expect(isOff("walk-back")).toBe(true);
    press("walk-back");
    expect(parts.shown).toBe(CAMERA);
    press("walk-next");
    expect(parts.shown.id).toBe(FILM_AT_TEIDE.id);
    expect(parts.how.isInPlace).toBe(true);
    press("walk-next");
    const third = parts.shown.id;
    expect(["teide", FILM_AT_TEIDE.id]).not.toContain(third);
    press("walk-back");
    press("walk-back");
    expect(parts.shown).toBe(CAMERA);
    press("walk-next");
    press("walk-next");
    expect(parts.shown.id).toBe(third);
    history.back();
    expect(location.hash).toBe("");
    expect(parts.shown).toBeNull();
    pressKey("ArrowRight");
    expect(parts.shown).toBeNull();
  });

  test("goes with the arrow keys and N, but not while someone types or where a part of the page used the key", async () => {
    await startWithAllLists();
    pressKey("ArrowRight");
    expect(parts.shown.id).toBe(FILM_AT_TEIDE.id);
    pressKey("ArrowLeft");
    expect(parts.shown).toBe(CAMERA);
    pressKey("n");
    document.activeElement = { tagName: "INPUT" };
    pressKey("ArrowLeft");
    document.activeElement = null;
    pressKey("ArrowLeft", { altKey: true });
    pressKey("ArrowLeft", { repeat: true });
    const used = Object.assign(new Event("keydown", { cancelable: true }), { key: "ArrowLeft" });
    used.preventDefault();
    page.dispatchEvent(used);
    expect(parts.shown.id).toBe(FILM_AT_TEIDE.id);
  });

  test("a camera that opens in another way starts a new walk", async () => {
    await startWithAllLists();
    press("walk-next");
    location.hash = "road-iowa-ames";
    expect(isOff("walk-back")).toBe(true);
  });

  test("the first live video asks its question, and after a no the walk goes on with pictures", async () => {
    await startWithAllLists({ hasYes: false });
    press("walk-next");
    expect(getQuestion().open).toBe(true);
    await answer("no");
    expect(parts.shown).toBe(CAMERA);
    expect(isOff("walk-back")).toBe(true);
    press("walk-next");
    expect(getQuestion().open).toBe(false);
    expect(parts.shown.id).toBe("road-norway-oslo");
    press("walk-back");
    expect(parts.shown).toBe(CAMERA);
    // A new walk asks nothing either.
    history.back();
    location.hash = "teide";
    press("walk-next");
    expect(getQuestion().open).toBe(false);
    expect(parts.shown.id).toBe("road-norway-oslo");
  });

  test("after a yes to the question the live video is a step of the walk", async () => {
    await startWithAllLists({ hasYes: false });
    press("walk-next");
    await answer("yes");
    expect(parts.shown.id).toBe(FILM_AT_TEIDE.id);
    expect(isOff("walk-back")).toBe(false);
  });

  test("stays in the chosen kind, says how far the next one is, and ends at the last one", async () => {
    await startWithAllLists();
    await parts.chooseKind("pictures");
    location.hash = "teide";
    // From 28.3° N 16.5° W to 59.9° N 10.7° E.
    expect(getName("walk-next")).toMatch(/^Next camera: Oslo, 4,\d00 km$/);
    const stops = [];
    while (!isOff("walk-next") && stops.length < 10) {
      press("walk-next");
      stops.push(parts.shown.id);
    }
    expect(stops).toEqual(["road-norway-oslo", "road-iowa-ames", "road-iowa-hilo"]);
    press("walk-next");
    expect(parts.shown.id).toBe("road-iowa-hilo");
  });
});

test("a shared link opens a plain live video, and says it when its list does not come", async () => {
  steps = ["#live-TOWN__-abcd"];
  await import("../src/main.js");
  await waitABit();
  expect(getQuestion().open).toBe(true);
  parts.canLoadFilms = false;
  vi.resetModules();
  await import("../src/main.js");
  await waitABit();
  expect(parts.saysNoCameras).toBe(true);
});

describe("the cameras that do not work today", () => {
  const ALL = ["live-kilauea", "teide", "live-TOWN__-abcd", "road-norway-oslo", "road-iowa-ames"];
  const hide = (...hidden) => stubDown(Response.json({ hidden, failing: { teide: 1 } }));

  async function loadAll() {
    vi.stubGlobal("navigator", {});
    vi.useFakeTimers();
    try {
      const start = import("../src/main.js");
      await vi.advanceTimersByTimeAsync(5000);
      await start;
      await vi.advanceTimersByTimeAsync(5000);
    } finally {
      vi.useRealTimers();
    }
  }

  test("have no dot, in no list, and the others keep theirs", async () => {
    hide("live-kilauea", "teide", "live-TOWN__-abcd", "road-norway-oslo");
    await loadAll();
    const seen = ALL.filter((id) => parts.withDot.includes(id));
    expect(seen).toEqual(["road-iowa-ames"]);
    expect(parts.withDot).toContain("live-monterey");
    expect(parts.withDot).toContain("live-TEIDE_-abcd");
  });

  test("do not count in the number, that shows one time. What is no address of ours changes nothing", async () => {
    hide(
      "live-kilauea",
      "live-TOWN__-abcd",
      "teide",
      "teide",
      "nowhere",
      "road-atlantis-1",
      7,
      null,
    );
    await loadAll();
    const { all, pictures, films } = counts;
    expect(parts.counts).toEqual([{ all: all - 3, pictures: pictures - 1, films: films - 2 }]);
  });

  test.each([
    ["is not there", () => new Response("", { status: 404 })],
    ["is a page", () => new Response("<!doctype html>")],
    ["is cut off", () => new Response('{ "hidden": ["teide"')],
    ["is null", () => Response.json(null)],
    ["has no list", () => Response.json({ hidden: "teide" })],
    ["never comes", () => never],
  ])("all show when the file %s", async (_, answer) => {
    stubDown(answer());
    await loadAll();
    expect(ALL.filter((id) => !parts.withDot.includes(id))).toEqual([]);
    expect(parts.counts).toEqual([counts]);
    expect(console.error).not.toHaveBeenCalled();
  });

  test.each(["live-kilauea", "teide", "live-TOWN__-abcd", "road-norway-oslo"])(
    "a link to %s opens the globe with a short line",
    async (id) => {
      hide(id);
      steps = [`#${id}`];
      await import("../src/main.js");
      await waitABit();
      expect(parts.shown).toBeNull();
      expect(getQuestion().open).toBe(false);
      expect(parts.note).toBe("There is no camera at this address.");
      expect(parts.saysNoCameras).toBe(false);
    },
  );

  test("a saved one has no row, and is there again when it works", async () => {
    const saved = ["live-kilauea", "road-norway-oslo", "teide", "live-TOWN__-abcd"];
    keepSaved(...saved);
    const getRows = () => parts.savedList.getCameras().map(({ id }) => id);
    hide("live-kilauea", "road-norway-oslo", "live-TOWN__-abcd");
    await import("../src/main.js");
    await waitABit();
    expect(getRows()).toEqual(["teide"]);
    expect(parts.savedList.getAddresses()).toEqual(saved);

    hide();
    vi.resetModules();
    await import("../src/main.js");
    await waitABit();
    expect(getRows()).toEqual(saved);
  });
});
