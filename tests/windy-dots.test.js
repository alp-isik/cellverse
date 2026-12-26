// The dots of Windy: what comes while the visitor goes on to something else, and the room for our own dots that come later.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createWindyDots } from "../src/windy/windy-dots.js";
import { toPoints } from "../src/globe/sphere.js";

const LYON = { id: "windy-1", latitude: 45.8, longitude: 4.8 };
const QUITO = { id: "windy-2", latitude: -0.2, longitude: -78.5 };
const REST_MS = 400;

let frame;
let ours;
let answer;
let made;
let globe;

function createDots() {
  const windy = { askBox: () => new Promise((resolve) => (answer = resolve)) };
  return createWindyDots(globe, windy, {
    mayShow: () => true,
    getPointsBefore: () => toPoints(ours),
    onChange() {},
    addDots({ all }, inFront) {
      // Two places on a ball of size 1 are never farther apart than 2.
      const givesWay = inFront(...toPoints(all)) <= 2 ** 2;
      const one = { ids: all.map(({ id }) => id), givesWay, isVisible: true };
      made.push({ ...one, isThere: true });
      const mine = made.at(-1);
      return {
        showSaved() {},
        setOn() {},
        setVisible: (isVisible) => (mine.isVisible = isVisible),
        remove: () => (mine.isThere = false),
      };
    },
  });
}

async function rest(...webcams) {
  frame();
  await vi.advanceTimersByTimeAsync(REST_MS);
  answer(webcams);
  await vi.advanceTimersByTimeAsync(0);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", { hidden: false });
  made = [];
  ours = [];
  globe = {
    view: { distance: 1.3, latitude: 0, longitude: 0 },
    size: { width: 900, height: 600 },
    onFrame: (next) => (frame = next),
    requestDraw() {},
    pick: () => ({ latitude: 0, longitude: 0 }),
    getDegreesPerPixel: () => 0.01,
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("an answer that comes after the visitor chose the live videos shows no dots, until they show again", async () => {
  const { dots } = createDots();
  dots.setVisible(false);
  await rest(LYON);
  expect(made.map(({ isVisible }) => isVisible)).toEqual([false]);
  dots.setVisible(true);
  expect(made[0].isVisible).toBe(true);
});

test("a dot of ours that comes later gets its room, and only the dots of Windy around it are built again", async () => {
  const windyDots = createDots();
  await rest(LYON);
  await rest(QUITO);
  windyDots.dots.setVisible(false);
  ours = [{ latitude: 45.8, longitude: 4.81 }];
  windyDots.giveWay();
  expect(made.filter(({ isThere }) => isThere)).toEqual([
    { ids: ["windy-2"], givesWay: false, isVisible: false, isThere: true },
    { ids: ["windy-1"], givesWay: true, isVisible: false, isThere: true },
  ]);
  expect(windyDots.cameras.all.map(({ id }) => id)).toEqual(["windy-1", "windy-2"]);
  windyDots.giveWay();
  expect(made).toHaveLength(3);
});
