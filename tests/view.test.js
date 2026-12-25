// The view on the globe: its limits, and a flight.
import { expect, test } from "vitest";
import { NEAREST, createView } from "../src/globe/view.js";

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
