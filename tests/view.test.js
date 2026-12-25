// The view on the globe: its limits, and a flight.
import { expect, test } from "vitest";
import { getFirstView } from "../src/globe/first-view.js";
import { NEAREST, createView } from "../src/globe/view.js";
import { getSunHeight } from "../src/globe/sun.js";

const START = { latitude: 40, longitude: 170, distance: 4 };

test("the view never goes over a pole, into the Earth or out of sight", () => {
  const { view, moveTo, setFarthest } = createView(START);
  setFarthest(5);
  moveTo({ latitude: 95, distance: 0.5 });
  expect(view.latitude).toBeLessThan(90);
  expect(view.distance).toBe(NEAREST);
  moveTo({ distance: 50 });
  expect(view.distance).toBe(5);
});

test("who sees the whole Earth still sees it in a smaller window", () => {
  const { view, moveTo, setFarthest } = createView(START);
  setFarthest(5);
  moveTo({ distance: 5 });
  setFarthest(9);
  expect(view.distance).toBe(9);
});

test("a flight takes the short way over the date line and ends at its place", async () => {
  const { view, flyTo, step } = createView(START);
  const end = flyTo({ latitude: 20, longitude: -170, distance: 2 }, 1000);
  step(0);
  step(500);
  expect(Math.abs(view.longitude)).toBeGreaterThan(169);
  step(1000);
  expect(view).toEqual({ latitude: 20, longitude: -170, distance: 2 });
  expect(await end).toBe(true);
  expect(step(1100)).toBe(false);
});

test("the hand stops a flight", async () => {
  const { flyTo, moveTo, step } = createView(START);
  const end = flyTo({ latitude: 0, longitude: 0 }, 1000);
  moveTo({ latitude: 41 });
  expect(await end).toBe(false);
  expect(step(500)).toBe(false);
});

test("the globe opens where the cameras are in sight, and in the day when there is one", () => {
  for (let hour = 0; hour < 24; hour++) {
    const { longitude } = getFirstView(new Date(Date.UTC(2026, 11, 25, hour)));
    expect(longitude).toBeGreaterThanOrEqual(-20);
    expect(longitude).toBeLessThanOrEqual(70);
  }
  const noon = new Date("2026-06-21T12:00:00Z");
  expect(getSunHeight(noon, getFirstView(noon))).toBeGreaterThan(20);
});
