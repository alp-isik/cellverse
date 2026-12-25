// The picture that opens out of its dot, on a page that only keeps what it is given.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createOpening, getHole } from "../src/cameras/opening.js";

const WINDOW = { width: 1440, height: 900 };
const CAMERA = { id: "hanko" };
let room;
let hole;
let dot;
let isCalm;
let frame;
let opening;

beforeEach(() => {
  vi.useFakeTimers();
  isCalm = false;
  dot = { x: 300, y: 200 };
  const classes = new Set();
  const toggle = (name, isOn) => (isOn ? classes.add(name) : classes.delete(name));
  hole = {
    style: {},
    classList: { toggle, add: classes.add.bind(classes), remove: classes.delete.bind(classes) },
    isMoving: () => classes.has("is-moving"),
  };
  room = {
    style: {},
    parentElement: hole,
    children: [],
    replaceChildren: () => (room.children = []),
  };
  addPicture();
  const globe = {
    size: WINDOW,
    getPoint: (camera) => camera.dot ?? dot,
    requestDraw() {},
    onFrame: (next) => (frame = next),
  };
  opening = createOpening(globe, room, () => isCalm);
});

afterEach(() => vi.useRealTimers());

function addPicture() {
  const picture = { classList: { add: vi.fn() } };
  picture.remove = () => (room.children = room.children.filter((one) => one !== picture));
  room.children = [...room.children, picture];
}

// Draws until nothing moves, and gives how long that took.
function rest() {
  let ms = 0;
  while (frame(5000 + ms) && ms < 5000) {
    ms += 10;
  }
  return ms;
}

const getNumbers = (text) => text.match(/-?[\d.]+(?=px|\))/g).map(Number);
// The middle of the hole in the window.
function getMiddle() {
  const [x, y, size] = getNumbers(hole.style.transform);
  return { x: x + 256 * size, y: y + 256 * size };
}

test("the hole grows all the way from the dot until the whole window shows, also from a corner", () => {
  for (const at of [
    { x: 720, y: 450 },
    { x: 0, y: 900 },
  ]) {
    const radii = [0, 0.25, 0.5, 0.75, 1].map((open) => getHole(open, at, WINDOW).radius);
    expect(radii[0]).toBeLessThan(15);
    expect(radii).toEqual([...radii].sort((a, b) => a - b));
    const farthestCorner = Math.hypot(Math.max(at.x, 1440 - at.x), Math.max(at.y, 900 - at.y));
    // The soft edge begins at 72%.
    expect(radii.at(-1) * 0.72).toBeCloseTo(farthestCorner);
    expect(getHole(1, at, WINDOW).zoom).toBe(1);
  }
});

test("no straight edge of the picture shows in the hole while it still grows", () => {
  for (let open = 0; open < 1; open += 0.05) {
    const { radius, zoom } = getHole(open, { x: 300, y: 200 }, WINDOW);
    expect(zoom === 1 || radius <= zoom * 200 + 1e-9).toBe(true);
  }
});

test("the picture opens in half a second and follows its dot, and then nothing of the hole is left", () => {
  opening.open(CAMERA, false);
  expect(getMiddle().x).toBeCloseTo(300);
  expect(hole.style.opacity).toBe(0);
  frame(0);
  dot = { x: 500, y: 400 };
  frame(100);
  expect(getMiddle().x).toBeCloseTo(500);
  expect(getMiddle().y).toBeCloseTo(400);
  expect(rest()).toBeLessThan(500);
  expect(hole.isMoving()).toBe(false);
  expect(hole.style.transform + room.style.transform + hole.style.opacity).toBe("");
});

test("who does not want to wait has the picture at once", () => {
  opening.hurry();
  opening.open(CAMERA, false);
  expect(rest()).toBeLessThan(150);
  opening.close();
  expect(rest()).toBeGreaterThan(400);
});

test("the way back ends in the dot, and only then the picture goes", () => {
  opening.open(CAMERA, false);
  rest();
  opening.close();
  frame(0);
  frame(200);
  expect(room.children).toHaveLength(1);
  frame(1000);
  expect(room.children).toHaveLength(0);
  expect(frame(1010)).toBe(false);
});

test("a new picture that comes in the middle of the way back takes the hole where it is", () => {
  opening.open(CAMERA, false);
  rest();
  opening.close();
  frame(0);
  frame(100);
  opening.open({ id: "inkoo", dot: { x: 1000, y: 700 } }, false);
  expect(getMiddle().x).toBeCloseTo(300);
  expect(getMiddle().y).toBeCloseTo(200);
  frame(200);
  frame(260);
  expect(getMiddle().x).toBeGreaterThan(400);
  rest();
  expect(room.children).toHaveLength(1);
  expect(hole.isMoving()).toBe(false);
});

test("with less motion nothing moves: the picture only fades away", () => {
  isCalm = true;
  opening.open(CAMERA, true);
  expect(hole.isMoving()).toBe(false);
  expect(frame(0)).toBe(false);
  const [picture] = room.children;
  opening.close();
  expect(hole.isMoving()).toBe(false);
  expect(picture.classList.add).toHaveBeenCalledWith("is-leaving");
  vi.advanceTimersByTime(400);
  expect(room.children).toHaveLength(0);
});
