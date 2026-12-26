// The list of the saved cameras, with a store that works, one that is broken, and one that is not there.
import { beforeEach, expect, test } from "vitest";
import { createSavedList } from "../src/saved/saved-list.js";

const KEY = "meanwhile-saved";
const [teide, paranal, kilauea] = ["teide", "paranal", "kilauea"].map((id) => ({ id }));
const findCamera = (id) => [teide, paranal, kilauea].find((camera) => camera.id === id) ?? null;

let kept;
const storage = {
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, text) => kept.set(key, text),
};
const openList = (getStorage = () => storage) => createSavedList({ getStorage, findCamera });

beforeEach(() => {
  kept = new Map();
});

test("a saved camera is still there on the next visit, the newest first", () => {
  const list = openList();
  list.toggle(teide);
  list.toggle(paranal);
  expect(openList().getCameras()).toEqual([paranal, teide]);
});

test("a second press takes it out", () => {
  const list = openList();
  list.toggle(teide);
  expect(list.has(teide)).toBe(true);
  list.toggle(teide);
  expect(list.has(teide)).toBe(false);
  expect(openList().getCameras()).toEqual([]);
});

test.each(["", "{", "null", "7", '"teide"', '{"teide":true}'])(
  "broken data (%s) is an empty list that works",
  (text) => {
    kept.set(KEY, text);
    const list = openList();
    expect(list.getCameras()).toEqual([]);
    list.toggle(teide);
    expect(openList().getCameras()).toEqual([teide]);
  },
);

test("cameras that are gone, doubles and other things are left out", () => {
  kept.set(KEY, '["gone", "teide", 7, null, "teide", "paranal"]');
  expect(openList().getCameras()).toEqual([teide, paranal]);
});

test("without a store the list works until the page closes", () => {
  const list = openList(() => {
    throw new Error("The store is turned off");
  });
  list.toggle(teide);
  list.toggle(paranal);
  expect(list.getCameras()).toEqual([paranal, teide]);
});

test("a full store does not lose what was saved on this page", () => {
  const setItem = () => {
    throw new Error("The store is full");
  };
  const list = openList(() => ({ ...storage, setItem }));
  list.toggle(teide);
  list.toggle(paranal);
  expect(list.getCameras()).toEqual([paranal, teide]);
});

test("what another tab saved stays", () => {
  const [here, there] = [openList(), openList()];
  there.toggle(teide);
  here.toggle(paranal);
  expect(openList().getCameras()).toEqual([paranal, teide]);
  there.hearStorage({ key: KEY });
  expect(there.has(paranal)).toBe(true);
});

test("the tour goes round, and stops at the last one that is left", () => {
  const list = openList();
  expect(list.getNext(null)).toBe(null);
  [kilauea, paranal, teide].forEach(list.toggle);
  expect(list.getNext(null)).toBe(teide);
  expect(list.getNext(teide)).toBe(paranal);
  expect(list.getNext(kilauea)).toBe(teide);
  list.toggle(paranal);
  list.toggle(kilauea);
  expect(list.getNext(teide)).toBe(null);
});

test("the tour goes on behind a camera that was just taken out, here or in another tab", () => {
  const list = openList();
  [kilauea, paranal, teide].forEach(list.toggle);
  list.toggle(paranal);
  expect(list.getNext(paranal)).toBe(kilauea);
  list.putBack(paranal, [teide, paranal, kilauea]);
  openList().toggle(paranal);
  list.hearStorage({ key: KEY });
  expect(list.getNext(paranal)).toBe(kilauea);
  // Nothing stands behind the last one any more, so the round starts again.
  list.toggle(kilauea);
  expect(list.getNext(paranal)).toBe(teide);
});

test("undo puts cameras back in their old places, in any order", () => {
  const list = openList();
  const order = [teide, paranal, kilauea];
  [kilauea, paranal, teide].forEach(list.toggle);
  [teide, kilauea, paranal].forEach(list.toggle);
  expect(openList().getCameras()).toEqual([]);
  [paranal, kilauea, teide].forEach((camera) => list.putBack(camera, order));
  expect(openList().getCameras()).toEqual(order);
});
