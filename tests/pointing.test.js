// The dot that stands out is always the one that a press opens. The label is the real one, on a page that only keeps what it is told.
import { beforeEach, expect, test, vi } from "vitest";
import { createCameras } from "../src/cameras/cameras.js";

vi.mock("../src/data/camera-pictures.js", () => ({
  getFullPicture: async () => {},
  getSmallPicture: async () => {},
}));
const note = vi.hoisted(() => ({ text: "" }));
vi.mock("../src/screen/words.js", () => ({
  showGlobeWords() {},
  showNote: (text) => (note.text = text),
}));
const label = vi.hoisted(() => ({ text: null }));
vi.mock("../src/screen/place-label.js", () => ({
  hideLabel: () => (label.text = null),
  showLabel: (_, text) => (label.text = text),
  showDotLabel(here, { name }) {
    label.text = name;
    label.count = here.length;
  },
}));
// The words at the bottom of the window.
const WORDS = { left: 20, right: 800, top: 700, bottom: 772 };
vi.stubGlobal("document", {
  body: { classList: { contains: () => false } },
  getElementById: () => ({
    getBoundingClientRect: () => WORDS,
    querySelectorAll: () => [
      { getBoundingClientRect: () => ({ right: 120 }) },
      { getBoundingClientRect: () => ({ right: 370 }) },
    ],
  }),
});
const { createPointing } = await import("../src/screen/pointing.js");

// One degree of the Earth is 10 pixels here, and the point 0, 0 of the window is the place 0, 0.
const PER_PIXEL = 0.1;
const camera = (id, longitude, latitude = 0) => ({ id, name: id, latitude, longitude });

let lit;
let opened;
let pointing;
let isShown;
let lists;
let flights;

// The dots of a list that write down which one stands out.
function addList(all) {
  const cameras = createCameras(all);
  const dots = {
    isShown: (index) => isShown(all[index]),
    getGap: (index) => all[index].gap ?? 1,
    choose(index) {
      lit.delete(dots);
      if (index !== -1) {
        lit.set(dots, all[index].id);
      }
    },
  };
  return { cameras, dots };
}

beforeEach(() => {
  vi.useFakeTimers();
  lit = new Map();
  opened = [];
  isShown = () => true;
  flights = 0;
  lists = {
    ...addList([camera("best", 10), camera("far", 90)]),
    places: null,
    more: [
      addList([camera("film", 11)]),
      addList([camera("road", 11.8), camera("small", 13)]),
      addList([
        { ...camera("beside", 90.003), gap: 0 },
        { ...camera("same", 90), gap: 0 },
      ]),
    ],
  };
  const globe = {
    canvas: { classList: { toggle() {}, remove() {} } },
    size: { width: 1000, height: 800, seat: { roomWidth: 1000 } },
    view: { distance: 3 },
    getDegreesPerPixel: () => PER_PIXEL,
    getSteepness: () => 1,
    pick: (x, y) => ({ latitude: -y * PER_PIXEL, longitude: x * PER_PIXEL }),
    getPoint: ({ latitude, longitude }) => ({ x: longitude / PER_PIXEL, y: -latitude / PER_PIXEL }),
    flyTo: async () => (flights += 1),
  };
  const plus = { putOn() {} };
  pointing = createPointing(globe, {
    getLists: () => lists,
    plus,
    mark: plus,
    openCamera: ({ id }) => opened.push(id),
    isCalm: () => true,
  });
});

const getLit = () => [...lit.values()];

test("what stands out is what a press opens, all the way over dots of three lists", () => {
  const seen = new Set();
  for (let x = 85; x < 160; x++) {
    pointing.point(x, 2);
    const before = getLit();
    expect(before.length).toBeLessThan(2);
    expect(label.text).toBe(before[0] ?? null);
    pointing.press(x, 2);
    expect(opened.splice(0)).toEqual(before);
    pointing.letGo();
    before.forEach((id) => seen.add(id));
  }
  expect([...seen]).toEqual(["best", "film", "road", "small"]);
});

test("a dot that is hidden is never chosen", () => {
  isShown = ({ id }) => id !== "film";
  pointing.point(110, 0);
  expect(getLit()).toEqual(["road"]);
});

test("a finger reaches farther than the mouse, and opens the one that it showed", () => {
  pointing.point(80, 0);
  expect(getLit()).toEqual([]);
  pointing.touch(80, 0);
  expect(getLit()).toEqual(["best"]);
  pointing.press(80, 0, true);
  expect(opened).toEqual(["best"]);
});

test("the label counts the cameras that share its dot", () => {
  pointing.point(130, 0);
  expect(label.count).toBe(1);
  pointing.point(900, 0);
  expect(label.text).toBe("far");
  expect(label.count).toBe(3);
});

test("a finger that drags away lets go of its dot", () => {
  pointing.touch(100, 0);
  pointing.leave();
  expect(getLit()).toEqual([]);
  expect(label.text).toBe(null);
});

test("after a press the ring stays on that dot, until its camera closes", () => {
  pointing.point(100, 0);
  pointing.press(100, 0);
  // The globe flies, and another dot comes under the mouse that rests.
  pointing.follow(101, 0);
  pointing.point(101, 1);
  expect(getLit()).toEqual(["best"]);
  pointing.point(130, 0);
  expect(getLit()).toEqual(["small"]);
  pointing.leave();
  expect(getLit()).toEqual(["best"]);
  pointing.letGo();
  expect(getLit()).toEqual([]);
});

test("a tap on the words moves no globe, and one beside them does", () => {
  for (const [x, y] of [
    [20, 700],
    [200, 730],
    [370, 772],
  ]) {
    pointing.touch(x, y);
    expect(label.text).toBe(null);
    pointing.press(x, y, true);
  }
  expect(flights).toBe(0);
  pointing.press(200, 699, true);
  expect(flights).toBe(1);
  // On a small window their box goes on beside the longest line.
  pointing.press(371, 730, true);
  expect(flights).toBe(2);
});

test("where nothing stands, it says what could stand there: a live video only when nothing else shows", () => {
  pointing.press(500, 500);
  expect(note.text).toBe("There is no open camera here yet.");
  Object.assign(lists, addList([{ ...camera("video", 10), youtube: "x" }]), { more: [] });
  pointing.press(500, 500);
  expect(note.text).toBe("There is no live video here yet.");
});
