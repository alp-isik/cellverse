// The list of the saved cameras while the weather does not answer.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const MINUTE_MS = 60 * 1000;
const CAMERAS = [
  { id: "hilo", name: "Hilo", latitude: 19.7, longitude: -155.1, zone: "Pacific/Honolulu" },
  { id: "teide", name: "Teide", latitude: 28.3, longitude: -16.5, zone: "Atlantic/Canary" },
];
const elements = new Map();
let shown;
let questions;
let isDown;

vi.mock("../src/saved/saved-row.js", () => ({
  createSavedRow: (camera) => ({
    camera,
    item: {},
    showDetail() {},
    showSaved() {},
    showTime() {},
    showTemperature: (degrees) => (shown[camera.id] = degrees),
  }),
}));

function makeElement() {
  return Object.assign(new EventTarget(), {
    open: false,
    classList: { toggle() {} },
    setAttribute() {},
    prepend() {},
    replaceChildren() {},
    querySelector: () => null,
    show() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
  });
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  elements.clear();
  shown = {};
  questions = 0;
  isDown = true;
  const get = (id) => elements.get(id) ?? elements.set(id, makeElement()).get(id);
  vi.stubGlobal("document", { getElementById: get, hidden: false });
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", async () => {
    questions += 1;
    if (isDown) {
      throw new Error("no line");
    }
    return Response.json(
      [19, 8].map((degrees) => ({ current: { temperature_2m: degrees, weather_code: 3 } })),
    );
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("an open list asks the weather again after a minute, and a closed one asks nothing", async () => {
  const { createSavedPanel } = await import("../src/saved/saved-panel.js");
  const savedList = { getCameras: () => CAMERAS, has: () => true, onChange() {} };
  const panel = createSavedPanel({
    savedList,
    hasCameras: () => true,
    describeCountry: () => "",
    windowStep: { open() {}, leave() {} },
  });
  const stay = async (ms) => {
    for (let i = 0; i < ms / 1000; i++) {
      await vi.advanceTimersByTimeAsync(1000);
      panel.update();
    }
    await vi.advanceTimersByTimeAsync(0);
  };
  elements.get("saved-button").dispatchEvent(new Event("click"));
  await stay(5000);
  expect(questions).toBe(1);
  isDown = false;
  await stay(MINUTE_MS);
  expect(questions).toBe(2);
  expect(shown).toEqual({ hilo: 19, teide: 8 });

  panel.close();
  await stay(60 * MINUTE_MS);
  expect(questions).toBe(2);
});
