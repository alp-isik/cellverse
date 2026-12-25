// The hand on the globe, with a page that only passes events on.
import { beforeEach, expect, test, vi } from "vitest";
import { addHands } from "../src/globe/hands.js";
import { createView } from "../src/globe/view.js";

let canvas;
let view;
let events;

beforeEach(() => {
  canvas = Object.assign(new EventTarget(), {
    setPointerCapture() {},
    classList: { add() {}, remove() {} },
  });
  const flights = createView({ latitude: 0, longitude: 0, distance: 3 });
  flights.setFarthest(4);
  view = flights.view;
  events = { point: vi.fn(), leave: vi.fn(), press: vi.fn() };
  const globe = {
    view,
    getDegreesPerPixel: () => 0.1,
    pick: () => null,
    placeCamera() {},
    requestDraw() {},
    onFrame() {},
    moveTo: flights.moveTo,
  };
  addHands(canvas, globe, events, () => true);
});

function send(type, pointerId, clientX, clientY = 0) {
  const event = Object.assign(new Event(type), { pointerId, clientX, clientY, button: 0 });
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
