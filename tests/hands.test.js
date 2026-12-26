// The hand on the globe, with a page that only passes events on.
import { beforeEach, expect, test, vi } from "vitest";
import { addHands } from "../src/globe/hands.js";
import { toHalfTurn } from "../src/globe/sphere.js";
import { createView } from "../src/globe/view.js";

let canvas;
let view;
let events;
let frame;
let flights;
let home;
let isCalm;
// Where the Earth stands in the window.
let offset;

beforeEach(() => {
  canvas = Object.assign(new EventTarget(), {
    setPointerCapture() {},
    classList: new Set(),
  });
  canvas.classList.remove = canvas.classList.delete;
  canvas.classList.contains = canvas.classList.has;
  isCalm = false;
  offset = { x: 0, y: 0 };
  home = 4;
  flights = createView({ latitude: 0, longitude: 0, distance: 3 });
  flights.setFarthest(4);
  view = flights.view;
  events = {
    point: vi.fn(),
    follow: vi.fn(),
    leave: vi.fn(),
    press: vi.fn(),
    touch: vi.fn(),
    pointWithKey: vi.fn(),
  };
  const globe = {
    view,
    getStand: () => ({ ...view, ...offset }),
    getMiddle: () => ({ x: 720, y: 450 }),
    getHomeDistance: () => home,
    getDegreesPerPixel: () => 0.1,
    pick: () => null,
    placeCamera() {},
    requestDraw() {},
    onFrame: (next) => (frame = next),
    moveTo: flights.moveTo,
    getTarget: flights.getTarget,
  };
  addHands(
    canvas,
    globe,
    events,
    () => isCalm,
    () => false,
  );
});

function send(type, pointerId, clientX, clientY = 0, atMs = 0, pointerType = "mouse") {
  const event = Object.assign(new Event(type), {
    pointerId,
    clientX,
    clientY,
    button: 0,
    pointerType,
  });
  Object.defineProperty(event, "timeStamp", { value: atMs });
  canvas.dispatchEvent(event);
}

test("a press that does not move is a click, and a drag turns the globe", () => {
  send("pointerdown", 1, 100);
  send("pointerup", 1, 102);
  expect(events.press).toHaveBeenCalledWith(102, 0);
  send("pointerdown", 1, 100);
  send("pointermove", 1, 150);
  send("pointerup", 1, 150);
  expect(events.press).toHaveBeenCalledTimes(1);
  expect(view.longitude).toBeCloseTo(-5);
});

const touch = (type, pointerId, x) => send(type, pointerId, x, 0, 0, "touch");

test("a finger shows what it would open, and opens it when it goes up", () => {
  touch("pointerdown", 1, 100);
  expect(events.touch).toHaveBeenLastCalledWith(100, 0);
  touch("pointermove", 1, 103);
  expect(events.touch).toHaveBeenLastCalledWith(103, 0);
  expect(events.press).not.toHaveBeenCalled();
  touch("pointerup", 1, 103);
  expect(events.press).toHaveBeenCalledWith(103, 0, true);
});

test("a drag of the finger opens nothing and shows nothing more", () => {
  touch("pointerdown", 1, 100);
  touch("pointermove", 1, 140);
  expect(events.leave).toHaveBeenCalledTimes(1);
  touch("pointerup", 1, 140);
  expect(events.press).not.toHaveBeenCalled();
});

test("a second finger opens nothing and shows nothing more", () => {
  touch("pointerdown", 1, 100);
  touch("pointerdown", 2, 200);
  expect(events.leave).toHaveBeenCalledTimes(1);
  touch("pointerup", 2, 200);
  touch("pointerup", 1, 100);
  expect(events.press).not.toHaveBeenCalled();
});

test("when the Earth moves aside, a mouse that rests points at the place that is under it then", () => {
  send("pointermove", 1, 100);
  events.point.mockClear();
  offset = { x: 200, y: 0 };
  frame(0);
  expect(events.follow).toHaveBeenCalledWith(100, 0);
  frame(16);
  expect(events.point).toHaveBeenCalledWith(100, 0);
});

test("two fingers that go apart zoom in", () => {
  send("pointerdown", 1, 100);
  send("pointerdown", 2, 200);
  send("pointermove", 2, 300);
  expect(view.distance).toBeCloseTo(2);
});

test("a third finger does not make the globe jump", () => {
  send("pointerdown", 1, 100);
  send("pointerdown", 2, 500);
  send("pointerdown", 3, 900);
  for (const id of [1, 2, 3, 1, 2, 3]) {
    send("pointermove", id, { 1: 100, 2: 500, 3: 900 }[id]);
  }
  expect(view.longitude).toBeCloseTo(0);
  expect(events.point).not.toHaveBeenCalled();
  send("pointerup", 3, 900);
  send("pointermove", 2, 500);
  expect(view.longitude).toBeCloseTo(0);
});

// A drag of 10 pixels in each frame of 10 ms, to the right.
function drag(stepPixels = 10) {
  send("pointerdown", 1, 0, 0, 1000);
  for (let i = 1; i <= 10; i++) {
    send("pointermove", 1, i * stepPixels, 0, 1000 + i * 10);
  }
}

// Draws until nothing moves, and gives how long that took.
function rest(startMs = 2000) {
  frame(startMs);
  for (let ms = startMs + 16; ms < startMs + 10000; ms += 16) {
    if (!frame(ms)) {
      return ms - startMs;
    }
  }
  return Infinity;
}

test("a globe that is thrown turns on the same way, slower and slower, and comes to rest", () => {
  drag();
  const atLetGo = view.longitude;
  send("pointerup", 1, 100, 0, 1105);
  frame(2000);
  const first = view.longitude;
  frame(2100);
  const second = view.longitude;
  frame(2200);
  expect(first).toBeLessThan(atLetGo);
  expect(second - view.longitude).toBeLessThan(first - second);
  expect(rest(2200)).toBeLessThan(3000);
  // 1 pixel in each ms, and 0.1 degrees for each pixel: about 40 degrees farther.
  expect(atLetGo - view.longitude).toBeGreaterThan(30);
  expect(atLetGo - view.longitude).toBeLessThan(45);
});

test("no hand throws the globe around and around", () => {
  drag(100);
  const atLetGo = view.longitude;
  send("pointerup", 1, 1000, 0, 1105);
  rest();
  expect(Math.abs(toHalfTurn(atLetGo - view.longitude))).toBeLessThan(130);
});

test("a hand that rests before it lets go throws nothing, and nobody is thrown who asked for less motion", () => {
  drag();
  send("pointerup", 1, 100, 0, 1400);
  expect(frame(2000)).toBe(false);
  isCalm = true;
  drag();
  send("pointerup", 1, 100, 0, 1105);
  expect(frame(3000)).toBe(false);
});

test("a touch stops a globe that turns, and opens nothing", () => {
  drag();
  send("pointerup", 1, 100, 0, 1105);
  frame(2000);
  send("pointerdown", 1, 300, 0, 2010);
  const atTouch = view.longitude;
  send("pointerup", 1, 300, 0, 2050);
  frame(2100);
  expect(view.longitude).toBe(atTouch);
  expect(events.press).not.toHaveBeenCalled();
});

test("the hand holds the globe until the button is up, and then the mouse is on the globe again", () => {
  drag();
  expect(canvas.classList.has("is-held")).toBe(true);
  expect(events.leave).toHaveBeenCalledTimes(1);
  expect(events.point).not.toHaveBeenCalled();
  send("pointerup", 1, 100, 0, 1105);
  expect(canvas.classList.has("is-held")).toBe(false);
  expect(events.follow).toHaveBeenLastCalledWith(100, 0);
  expect(events.point).not.toHaveBeenCalled();
  rest();
  expect(events.point).toHaveBeenLastCalledWith(100, 0);
});

function wheel(deltaY, more = {}) {
  const event = Object.assign(new Event("wheel"), { deltaY, deltaMode: 0, clientX: 0, clientY: 0 });
  canvas.dispatchEvent(Object.assign(event, more));
}

function pressKey(key) {
  canvas.dispatchEvent(Object.assign(new Event("keydown"), { key }));
}

test("a notch of the wheel starts in the first frame, and glides softly to its goal", () => {
  wheel(-100);
  frame(1000);
  expect(view.distance).toBeLessThan(3);
  const ms = rest(1016);
  expect(ms).toBeGreaterThan(300);
  expect(ms).toBeLessThan(800);
  // 100 pixels of 0.0016 each, in parts of the height of 2.
  expect(view.distance).toBeCloseTo(1 + 2 * Math.exp(-0.16));
});

test("a few notches are one movement: the zoom never slows down between them", () => {
  const heights = [];
  for (let i = 0; i < 24; i++) {
    if (i % 6 === 0) {
      wheel(-100);
    }
    frame(1000 + i * 16);
    heights.push(Math.log(view.distance - 1));
  }
  const steps = heights.slice(1).map((height, i) => heights[i] - height);
  steps.forEach((step, i) => {
    expect(step).toBeGreaterThan(0.85 * Math.max(...steps.slice(0, i + 1)));
  });
});

test("the zoom stays close to the fingers on a trackpad", () => {
  for (let i = 0; i < 20; i++) {
    wheel(-10);
    frame(1000 + i * 16);
  }
  const goal = 1 + 2 * Math.exp(-0.32);
  expect(view.distance - goal).toBeLessThan(0.15);
  expect(rest(1320)).toBeLessThan(300);
  expect(view.distance).toBeCloseTo(goal);
});

test("the zoom comes to rest at its limits, and goes back from there at once", () => {
  for (let i = 0; i < 30; i++) {
    wheel(400);
  }
  rest();
  expect(view.distance).toBeCloseTo(4);
  wheel(-100);
  rest();
  expect(view.distance).toBeCloseTo(1 + 3 * Math.exp(-0.16));
});

test("a key zooms the same way, and then says what lies in the middle", () => {
  pressKey("+");
  pressKey("+");
  frame(1000);
  expect(events.pointWithKey).not.toHaveBeenCalled();
  rest(1016);
  expect(view.distance).toBeCloseTo(1 + 2 / 1.35 ** 2);
  expect(events.pointWithKey).toHaveBeenCalledExactlyOnceWith(720, 450);
});

test("with less motion the zoom is at its goal in one frame", () => {
  isCalm = true;
  wheel(-100);
  expect(frame(1000)).toBe(false);
  expect(view.distance).toBeCloseTo(1 + 2 * Math.exp(-0.16));
});

test("a pinch that lets go while it moves glides on a little, and one that rests stays", () => {
  const pinch = (letGoMs) => {
    send("pointerdown", 1, 0, 0, 1000);
    send("pointerdown", 2, 200, 0, 1000);
    for (let i = 1; i <= 5; i++) {
      send("pointermove", 2, 200 + i * 10, 0, 1000 + i * 16);
    }
    const atLetGo = view.distance;
    send("pointerup", 2, 250, 0, letGoMs);
    send("pointerup", 1, 0, 0, letGoMs);
    rest();
    return (atLetGo - 1) / (view.distance - 1);
  };
  expect(pinch(1400)).toBeCloseTo(1);
  const glide = pinch(1085);
  expect(glide).toBeGreaterThan(1.1);
  expect(glide).toBeLessThan(1.4);
});

test("a flight that starts while the zoom or the globe still glides goes all the way", async () => {
  const fly = async () => {
    const end = flights.flyTo({ latitude: 50, longitude: 10, distance: 1.4 }, 500);
    for (let ms = 1016; ms < 2000; ms += 16) {
      flights.step(ms);
      frame(ms);
    }
    expect(await end).toBe(true);
    expect(view).toEqual({ latitude: 50, longitude: 10, distance: 1.4 });
  };
  pressKey("+");
  frame(1000);
  await fly();
  drag();
  send("pointerup", 1, 100, 0, 1105);
  frame(1000);
  await fly();
});

test("the wheel stops a flight, and zooms from there", async () => {
  const end = flights.flyTo({ latitude: 50, longitude: 10, distance: 1.4 }, 500);
  wheel(-100);
  frame(1000);
  expect(await end).toBe(false);
  rest(1016);
  expect(view.latitude).toBe(0);
  expect(view.distance).toBeCloseTo(1 + 2 * Math.exp(-0.16));
});

test("a zoom out comes to rest when the window gets another size on the way", () => {
  wheel(1000);
  frame(1000);
  home = 3.2;
  flights.setFarthest(home);
  expect(rest(1016)).toBeLessThan(1000);
  expect(view.distance).toBeCloseTo(3.2);
});
