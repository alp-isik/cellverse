// How the lists come in: a few dots in each frame, one country after the other, and Windy after all of ours. What a visitor sees of it
// is in main.test.js.
import { beforeEach, expect, test, vi } from "vitest";
import { createCameraLists } from "../src/cameras/camera-lists.js";

const parts = vi.hoisted(() => ({}));

vi.mock("../src/take-breath.js", () => ({
  takeBreath: async () => (parts.frame += 1),
  takeRest: async () => {},
}));
vi.mock("../src/cameras/cameras.js", async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, loadCameras: async () => real.createCameras([]) };
});
vi.mock("../src/cameras/roads/roads.js", () => ({
  ROAD_COUNTRY_NAMES: ["norway", "iowa"],
  findRoadCountry: (id) => /^road-(norway|iowa)-/.exec(id)?.[1] ?? null,
  loadRoads: async (country) => makeCameras(`road-${country}`, 400),
}));
vi.mock("../src/films/more-films.js", async (importOriginal) => ({
  ...(await importOriginal()),
  loadMoreFilms: async () => makeCameras("live-more", 2),
}));
vi.mock("../src/windy/windy-dots.js", () => ({
  createWindyDots(_, __, { mayShow }) {
    parts.mayWindyShow = mayShow;
    return { hasDots: () => true, giveWay() {}, dots: { setVisible() {} } };
  },
}));

const makeCameras = (start, count) =>
  Array.from({ length: count }, (_, i) => ({
    id: `${start}-${i}`,
    latitude: i / 10,
    longitude: 0,
  }));

let onList;

async function start() {
  onList = vi.fn();
  const lists = createCameraLists({
    windy: { find: () => null },
    createDots(cameras, look) {
      parts.dots.push({ frame: parts.frame, look, first: cameras.all[0]?.id });
      return { setVisible() {}, showSaved() {} };
    },
    mayPlay: () => true,
    onDots() {},
    onList,
  });
  await lists.start();
  lists.showKind("all");
  parts.dots = [];
  return lists;
}

beforeEach(() => {
  Object.assign(parts, { frame: 0, dots: [], mayWindyShow: null });
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
});

test("the videos come before the roads, and each frame gets one part of one country", async () => {
  const lists = await start();
  await lists.askRoads(["norway", "iowa"]);
  expect(parts.dots).toEqual([
    { frame: 1, look: "film", first: "live-more-0" },
    { frame: 2, look: "film", first: "live-more-0" },
    { frame: 3, look: "road", first: "road-norway-0" },
    { frame: 4, look: "road", first: "road-norway-300" },
    { frame: 5, look: "road", first: "road-iowa-0" },
    { frame: 6, look: "road", first: "road-iowa-300" },
  ]);
  expect(onList.mock.calls).toEqual([["films"], ["roads"], ["roads"]]);
});

test("Windy shows only after our last list, and never in a camera or beside only live videos", async () => {
  const lists = await start();
  let isOnGlobe = true;
  lists.startWindy({}, () => isOnGlobe);
  expect(parts.mayWindyShow()).toBe(false);
  await lists.loadAll();
  expect(parts.mayWindyShow()).toBe(true);
  expect(lists.showsWindy()).toBe(true);
  isOnGlobe = false;
  expect(parts.mayWindyShow()).toBe(false);
  isOnGlobe = true;
  lists.showKind("films");
  expect(parts.mayWindyShow()).toBe(false);
  expect(lists.showsWindy()).toBe(false);
});

test("who saves data gets no list ahead, and Windy waits for none", async () => {
  vi.stubGlobal("navigator", { connection: { saveData: true } });
  const lists = await start();
  lists.startWindy({}, () => true);
  await lists.loadAll();
  expect(parts.dots).toEqual([]);
  expect(parts.mayWindyShow()).toBe(true);
});
