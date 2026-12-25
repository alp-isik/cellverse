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

test("a dive to a place goes only down, and never away from the place", () => {
  const { view, flyTo, step } = createView({ latitude: 0, longitude: 0, distance: 5 });
  flyTo({ latitude: 0, longitude: 30, distance: 1.4 }, 900);
  let last = { ...view };
  // How far the place is from the middle of the window, seen from this height.
  const getAway = ({ longitude, distance }) => (30 - longitude) / (distance - 1);
  for (let ms = 0; ms <= 900; ms += 50) {
    step(ms);
    expect(view.distance).toBeLessThanOrEqual(last.distance);
    expect(getAway(view)).toBeLessThanOrEqual(getAway(last) + 1e-9);
    last = { ...view };
  }
  expect(view.distance).toBe(1.4);
});

test("a long way between two near places goes up in the middle, and down again", () => {
  const { view, getTarget, flyTo, step } = createView({ latitude: 0, longitude: 0, distance: 1.4 });
  flyTo({ latitude: 0, longitude: 100, distance: 1.4 }, 1700);
  expect(getTarget()).toEqual({ latitude: 0, longitude: 100, distance: 1.4 });
  step(0);
  step(850);
  expect(view.distance).toBeGreaterThan(2.4);
  step(1700);
  expect(view.distance).toBe(1.4);
});

test("a flight to the whole Earth ends there, also when the Earth moves aside meanwhile", () => {
  const { view, getTarget, flyTo, setFarthest, step } = createView(START);
  setFarthest(4);
  flyTo({ latitude: 0, longitude: 0, distance: 6 }, 1000);
  expect(getTarget().distance).toBe(4);
  step(0);
  setFarthest(6);
  step(500);
  step(1000);
  expect(view.distance).toBe(6);
});
