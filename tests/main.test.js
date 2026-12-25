// Where the address leads: the question before the first film with the button Back, and a searched place without the cameras. The parts
// that draw are left out.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const parts = vi.hoisted(() => ({ canLoadCameras: true }));
const nothing = () => {};

vi.mock("../src/globe/globe.js", () => ({
  createGlobe: () => ({
    flyTo: parts.flyTo,
    getHomeDistance: () => 4,
    onFrame() {},
    pick: () => null,
    view: {},
  }),
}));
vi.mock("../src/globe/earth/earth.js", () => ({
  createEarth: () => ({
    uniforms: { uSun: {} },
    setTime() {},
    showFirst: async () => {},
    showFine: async () => {},
    showClouds: async () => null,
  }),
}));
vi.mock("../src/cameras/camera-view.js", () => ({
  createCameraView: () => ({
    open(camera) {
      parts.shown = camera;
      parts.opened += 1;
    },
    close: () => (parts.shown = null),
    getCamera: () => parts.shown,
    skip() {},
    renew() {},
  }),
}));
vi.mock("../src/cameras/cameras.js", async (importOriginal) => {
  const { createCameras } = await importOriginal();
  return {
    createCameras,
    async loadCameras() {
      if (!parts.canLoadCameras) {
        throw new Error("no line");
      }
      return createCameras([CAMERA]);
    },
  };
});
vi.mock("../src/search/search-box.js", () => ({
  createSearch(options) {
    parts.goToPlace = options.goToPlace;
    return { listsHaveCome() {}, camerasHaveChanged() {} };
  },
}));
vi.mock("../src/screen/words.js", () => ({
  showGlobeWords() {},
  showNoCameras() {},
  showNoGlobe() {},
  showNote() {},
  showPlaceWords: (...words) => (parts.placeWords = words),
  updateWords() {},
}));
vi.mock("../src/globe/dots/camera-dots.js", () => ({
  createCameraDots: () => ({ setVisible() {}, showSaved() {} }),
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
vi.mock("../src/places/names.js", () => ({ createNames() {} }));
vi.mock("../src/places/places.js", () => ({ loadPlaces: async () => ({ all: [] }) }));
vi.mock("../src/films/film-screen.js", () => ({
  createFilmScreen: (options) => (parts.film = options),
}));
vi.mock("../src/saved/star.js", () => ({ createStar: () => ({ show() {} }) }));
vi.mock("../src/saved/saved-panel.js", () => ({
  createSavedPanel: () => ({ close() {}, listsHaveCome() {}, update() {} }),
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
    return { show: (kind) => (parts.kind = kind), showCounts() {} };
  },
}));
vi.mock("../src/screen/pointing.js", () => ({
  createPointing: () => ({ leave() {}, isOnDot: () => false }),
}));
vi.mock("../src/screen/quiet-screen.js", () => ({ createQuietScreen: () => ({ wake() {} }) }));
vi.mock("../src/screen/sun-line.js", () => ({ startSunLine() {} }));
vi.mock("../src/screen/fixed-boxes.js", () => ({ followFixedBoxes: () => () => [] }));
vi.mock("../src/screen/tour.js", () => ({
  createTour(_, goToNext) {
    parts.goToNext = goToNext;
    return {
      stop: () => (parts.isTourOn = false),
      isOn: () => parts.isTourOn,
      play() {},
      skip() {},
    };
  },
}));

const CAMERA = {
  id: "teide",
  name: "Teide",
  latitude: 28.3,
  longitude: -16.5,
  zone: "Atlantic/Canary",
  source: {},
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
    classList: { add() {}, remove() {}, contains: () => true },
    focus: vi.fn(),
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

const getQuestion = () => elements.get("youtube-question");
const waitABit = () => new Promise((resolve) => setTimeout(resolve, 5));
async function answer(value) {
  getQuestion().close(value);
  await waitABit();
}

beforeEach(async () => {
  vi.resetModules();
  Object.assign(parts, {
    canLoadCameras: true,
    shown: null,
    opened: 0,
    placeWords: null,
    flyTo: vi.fn(),
    isAboutOpen: false,
    isTourOn: false,
  });
  elements = new Map();
  page = new EventTarget();
  makeHistory();
  const get = (id) => elements.get(id) ?? elements.set(id, makeElement()).get(id);
  vi.stubGlobal("document", {
    getElementById: get,
    querySelectorAll: () => [],
    documentElement: makeElement(),
    body: makeElement(),
    fonts: { ready: Promise.resolve() },
  });
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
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
