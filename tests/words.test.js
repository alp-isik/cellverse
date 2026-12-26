// The clock and the weather of someone who stays for hours, in the words of a camera and next to a mouse that rests.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const HILO = { name: "Hilo", latitude: 19.7, longitude: -155.1, zone: "Pacific/Honolulu" };
const CAMERA = { ...HILO, spot: "Hawaii", source: {} };
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const elements = new Map();
let degrees;
// What the page does when the browser is online again, and when it is not any more.
let onlineParts;
let offlineParts;
// The classes of <html>, as index.html leaves them for the address of a camera.
let rootClasses;

function makeElement() {
  let children = [];
  return {
    get textContent() {
      return children.map((child) => child.textContent ?? child).join("");
    },
    set textContent(text) {
      children = [text];
    },
    set innerHTML(html) {
      children = [html.replace(/<[^>]*>/g, "")];
    },
    append: (...more) => children.push(...more),
    replaceChildren: (...next) => (children = next),
    style: {},
    animate() {},
    classList: { add() {}, remove() {}, toggle() {} },
    querySelectorAll() {
      if (children.length === 0) {
        children = Array.from({ length: 4 }, makeElement);
      }
      return [...children];
    },
  };
}

function get(id) {
  if (!elements.has(id)) {
    elements.set(id, makeElement());
  }
  return elements.get(id);
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ now: Date.parse("2026-12-25T12:00:00Z") });
  elements.clear();
  onlineParts = [];
  offlineParts = [];
  rootClasses = new Set(["is-opening"]);
  vi.stubGlobal("document", {
    getElementById: get,
    createElement: makeElement,
    body: makeElement(),
    documentElement: { classList: { remove: (name) => rootClasses.delete(name) } },
    fonts: { ready: Promise.resolve() },
    hidden: false,
  });
  vi.stubGlobal("addEventListener", (type, run) => {
    ({ online: onlineParts, offline: offlineParts })[type]?.push(run);
  });
  vi.stubGlobal("navigator", { onLine: true });
  degrees = 19;
  const answer = () => ({ current: { temperature_2m: degrees, weather_code: 3 } });
  vi.stubGlobal("fetch", async () => {
    if (degrees === null) {
      throw new Error("no line");
    }
    return Response.json(answer());
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the weather of a camera is asked again, and an old one goes when no new one comes", async () => {
  const { showCameraWords, updateWords } = await import("../src/screen/words.js");
  showCameraWords(CAMERA);
  await vi.advanceTimersByTimeAsync(100);
  const getFacts = () =>
    ["fact-time", "fact-weather"].map(get).map(({ hidden, textContent }) => !hidden && textContent);
  expect(getFacts()).toEqual(["02:00", "19 °C cloudy"]);
  for (const [next, facts] of [
    [7, ["03:00", "7 °C cloudy"]],
    [null, ["04:00", false]],
  ]) {
    degrees = next;
    await vi.advanceTimersByTimeAsync(HOUR_MS);
    updateWords();
    await vi.advanceTimersByTimeAsync(100);
    expect(getFacts()).toEqual(facts);
  }
});

test("the label of a place keeps the time and the temperature of now", async () => {
  const { showLabel, updateLabel } = await import("../src/screen/place-label.js");
  const [, time, temperature] = get("place-label").querySelectorAll();
  showLabel(HILO, "Hilo", { x: 0, y: 0 }, 1000);
  await vi.advanceTimersByTimeAsync(300);
  const before = time.textContent;
  expect(temperature.textContent).toBe("19 °C");
  degrees = 7;
  await vi.advanceTimersByTimeAsync(HOUR_MS);
  updateLabel();
  await vi.advanceTimersByTimeAsync(100);
  expect(time.textContent).not.toBe(before);
  expect(temperature.textContent).toBe("7 °C");
});

// The two places with weather, each as its visitor sees it.
const showInCamera = async () => {
  const { showCameraWords, updateWords } = await import("../src/screen/words.js");
  const part = get("fact-weather");
  showCameraWords(CAMERA);
  return { update: updateWords, read: () => (part.hidden ? "" : part.textContent) };
};
const showInLabel = async () => {
  const { showLabel, updateLabel } = await import("../src/screen/place-label.js");
  const temperature = get("place-label").querySelectorAll()[2];
  showLabel(HILO, "Hilo", { x: 0, y: 0 }, 1000);
  return { update: updateLabel, read: () => temperature.textContent };
};

test.each([
  ["a camera", showInCamera],
  ["the label of a place", showInLabel],
])(
  "a question without an answer takes no weather away from %s, and the next one comes after a minute",
  async (_, show) => {
    const { update, read } = await show();
    const stay = async (ms) => {
      for (let i = 0; i < ms / 1000; i++) {
        await vi.advanceTimersByTimeAsync(1000);
        update();
      }
      await vi.advanceTimersByTimeAsync(0);
    };
    await stay(MINUTE_MS);
    expect(read()).toContain("19 °C");

    degrees = null;
    await stay(15 * MINUTE_MS);
    expect(read()).toContain("19 °C");
    degrees = 7;
    await stay(MINUTE_MS);
    expect(read()).toContain("7 °C");

    // After an hour without an answer the last one is no longer true.
    degrees = null;
    await stay(50 * MINUTE_MS);
    expect(read()).toContain("7 °C");
    await stay(12 * MINUTE_MS);
    expect(read()).toBe("");

    degrees = 12;
    onlineParts.forEach((run) => run());
    await stay(1000);
    expect(read()).toContain("12 °C");
  },
);

test("a camera in a zone that the browser does not know shows no clock, and all the rest", async () => {
  const { showCameraWords } = await import("../src/screen/words.js");
  showCameraWords({ ...CAMERA, zone: "America/Not_Yet_Known" });
  await vi.advanceTimersByTimeAsync(100);
  expect(get("fact-time").hidden).toBe(true);
  expect(get("fact-weather").textContent).toBe("19 °C cloudy");
});

test("at the address of a camera the words show and say why, without a globe or without the cameras", async () => {
  const { showNoCameras, showNoGlobe } = await import("../src/screen/words.js");
  showNoCameras();
  expect(rootClasses).not.toContain("is-opening");
  expect(get("note").textContent).toContain("The cameras did not load.");

  rootClasses.add("is-opening");
  showNoGlobe();
  expect(rootClasses).not.toContain("is-opening");
  expect(get("hint").textContent).toContain("This browser cannot draw the globe.");
});

test("the thermometer has three heights, by the number that shows", async () => {
  const { nameWarmth } = await import("../src/screen/temperature.js");
  expect([-12, 4.4, 4.6, 5, 20, 20.4, 20.6, 31].map(nameWarmth)).toEqual([
    ...["cold", "cold", "mild", "mild"],
    ...["mild", "mild", "warm", "warm"],
  ]);
});

test("a searched place shows its clock without the list of the cameras, and names no nearest one", async () => {
  const { showPlaceWords } = await import("../src/screen/words.js");
  showPlaceWords(HILO, "United States", undefined);
  expect(get("title").textContent).toBe("Hilo");
  expect(get("fact-time").textContent).toBe("02:00");
  expect(get("note").textContent).toBe("");
});

const loseNetwork = () => {
  navigator.onLine = false;
  offlineParts.forEach((run) => run());
};
const getNetwork = () => {
  navigator.onLine = true;
  onlineParts.forEach((run) => run());
};
const EIBSEE = { ...CAMERA, id: "eibsee", name: "the Eibsee" };

test("without a network a camera says so, and the last note comes back with the network", async () => {
  const { showCameraWords, showNote } = await import("../src/screen/words.js");
  showCameraWords(CAMERA);
  loseNetwork();
  expect(get("note").textContent).toBe("No network. It goes on by itself.");
  showNote("No picture right now. Trying again soon.");
  expect(get("note").textContent).toBe("No network. It goes on by itself.");
  getNetwork();
  expect(get("note").textContent).toBe("No picture right now. Trying again soon.");
  loseNetwork();
  showNote("");
  getNetwork();
  expect(get("note").textContent).toBe("");
});

test("without a network a place says so, and then names its nearest camera again", async () => {
  const { showPlaceWords, showGlobeWords } = await import("../src/screen/words.js");
  navigator.onLine = false;
  showPlaceWords(HILO, "United States", { camera: EIBSEE, km: 1912 });
  expect(get("note").textContent).toBe("No network. It goes on by itself.");
  getNetwork();
  expect(get("note").textContent).toBe("Nearest camera: The Eibsee, 1,900 km away.");
  loseNetwork();
  showGlobeWords();
  expect(get("note").textContent).toBe("");
});

test.each([
  [0.4, "Nearest camera: The Eibsee, here."],
  [3.2, "Nearest camera: The Eibsee, 3 km away."],
  [42, "Nearest camera: The Eibsee, 40 km away."],
])("the nearest camera at %s km", async (km, text) => {
  const { showPlaceWords } = await import("../src/screen/words.js");
  showPlaceWords(HILO, "United States", { camera: EIBSEE, km });
  expect(get("note").textContent).toBe(text);
});

test("the title begins large, and the sentence of the page keeps its small word", async () => {
  const { showCameraWords } = await import("../src/screen/words.js");
  showCameraWords({ ...EIBSEE, before: "at" });
  expect(get("title").textContent).toBe("The Eibsee");
  expect(document.title).toBe("Meanwhile at the Eibsee");
});
