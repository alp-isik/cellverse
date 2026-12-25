// The line with the sources of the globe, when the clouds come at once, late or never.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { startGlobeCredit } from "../src/screen/credits.js";

const elements = {};
const isShown = () => elements["globe-credit"].classList.contains("is-ready");
const getDay = () => elements["cloud-day"].textContent;

beforeEach(() => {
  vi.useFakeTimers();
  for (const id of ["globe-credit", "cloud-day", "earth-credit"]) {
    const classes = new Set();
    const classList = { add: (name) => classes.add(name), contains: (name) => classes.has(name) };
    elements[id] = { classList, textContent: "", offsetWidth: 90, animate() {} };
  }
  vi.stubGlobal("document", { getElementById: (id) => elements[id] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the line comes with the day of the clouds, and keeps it", () => {
  const showCloudDay = startGlobeCredit();
  vi.advanceTimersByTime(1000);
  expect(isShown()).toBe(false);
  showCloudDay("2026-12-24");
  expect(isShown()).toBe(true);
  vi.advanceTimersByTime(10_000);
  expect(getDay()).toBe(" and clouds of 2026-12-24");
});

test("clouds that are late do not hold the line, and their day follows", () => {
  const showCloudDay = startGlobeCredit();
  vi.advanceTimersByTime(3000);
  expect(isShown()).toBe(true);
  expect(getDay()).toBe("");
  showCloudDay("2026-12-24");
  expect(getDay()).toBe(" and clouds of 2026-12-24");
});

test("without clouds the line says nothing of them", () => {
  startGlobeCredit()(null);
  expect(isShown()).toBe(true);
  expect(getDay()).toBe("");
});
