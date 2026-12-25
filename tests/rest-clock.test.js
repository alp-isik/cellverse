// When the screen may go quiet. The clock here is a number that the test sets.
import { beforeEach, expect, test } from "vitest";
import { createRestClock } from "../src/screen/rest-clock.js";

const FREE = { isBusy: false, isTour: false };
let seconds;
let clock;

function isQuietAt(second, state = FREE) {
  seconds = second;
  clock.step(state);
  return clock.isResting();
}

beforeEach(() => {
  seconds = 0;
  clock = createRestClock(() => seconds * 1000);
});

test("it goes quiet after 10 seconds without any input", () => {
  expect(isQuietAt(9.5)).toBe(false);
  clock.wake(false);
  expect(isQuietAt(19)).toBe(false);
  expect(isQuietAt(19.5)).toBe(true);
});

test("after a button it waits 15 seconds, also when the mouse goes away from it", () => {
  clock.wake(true);
  seconds = 1;
  clock.wake(false);
  expect(isQuietAt(14.5)).toBe(false);
  expect(isQuietAt(15)).toBe(true);
});

test("while the tour plays it waits 5 seconds, also after its button", () => {
  clock.wake(true);
  expect(isQuietAt(4.5, { isBusy: false, isTour: true })).toBe(false);
  expect(isQuietAt(5, { isBusy: false, isTour: true })).toBe(true);
});

test("while something needs the buttons it never goes quiet, and the wait begins after that", () => {
  expect(isQuietAt(60, { isBusy: true, isTour: false })).toBe(false);
  expect(isQuietAt(69)).toBe(false);
  expect(isQuietAt(70)).toBe(true);
});

test("the next picture of the tour does not bring the buttons back, but any input does", () => {
  expect(isQuietAt(10)).toBe(true);
  expect(isQuietAt(20, { isBusy: true, isTour: true })).toBe(true);
  clock.wake(false);
  expect(clock.isResting()).toBe(false);
});
