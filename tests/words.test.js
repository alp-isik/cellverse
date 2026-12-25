// The clock and the weather of someone who stays for hours, in the words of a camera and next to a mouse that rests.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const HILO = { name: "Hilo", latitude: 19.7, longitude: -155.1, zone: "Pacific/Honolulu" };
const CAMERA = { ...HILO, spot: "Hawaii", source: {} };
const HOUR_MS = 60 * 60 * 1000;
const elements = new Map();
let degrees;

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
        children = [makeElement(), makeElement(), makeElement()];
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
  vi.stubGlobal("document", {
    getElementById: get,
    createElement: makeElement,
    body: makeElement(),
    fonts: { ready: Promise.resolve() },
    hidden: false,
  });
  vi.stubGlobal("addEventListener", () => {});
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

test("the thermometer has three heights, by the number that shows", async () => {
  const { nameWarmth } = await import("../src/screen/temperature.js");
  expect([-12, 4.4, 4.6, 5, 20, 20.4, 20.6, 31].map(nameWarmth)).toEqual([
    ...["cold", "cold", "mild", "mild"],
    ...["mild", "mild", "warm", "warm"],
  ]);
});
