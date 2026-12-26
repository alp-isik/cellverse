// Two tabs of the app with one store: the saved list and the webcams of Windy together. As in a browser, each change wakes the other tab.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createSavedList } from "../src/saved/saved-list.js";
import { createWindy } from "../src/windy/windy.js";

const OSLO = {
  id: 77,
  title: "Harbor",
  city: "Oslo",
  country: "Norway",
  latitude: 59.9,
  longitude: 10.7,
};
const BERGEN = { ...OSLO, id: 78, city: "Bergen", latitude: 60.4, longitude: 5.3 };
const ROW_OF_OSLO = [77, "Oslo, Norway", 59.9, 10.7];
const ROW_OF_BERGEN = [78, "Bergen, Norway", 60.4, 5.3];
// A loop between the tabs would never end.
const MOST_EVENTS = 50;

let store;
let events;
let writes;
let tabs;

function openTab() {
  const tab = {};
  const getStorage = () => ({
    getItem: (key) => store.get(key) ?? null,
    setItem(key, text) {
      writes += 1;
      if (store.get(key) !== text) {
        store.set(key, text);
        events.push({ key, from: tab });
      }
    },
  });
  tab.windy = createWindy({ service: "/service", getZone: () => "Europe/Oslo", getStorage });
  tab.list = createSavedList({ getStorage, findCamera: tab.windy.find, details: tab.windy });
  tab.getNames = () => tab.list.getCameras().map(({ name }) => name);
  tabs.push(tab);
  return tab;
}

function tellOtherTabs() {
  let told = 0;
  while (events.length > 0 && told < MOST_EVENTS) {
    const { key, from } = events.shift();
    tabs.filter((tab) => tab !== from).forEach(({ list }) => list.hearStorage({ key }));
    told += 1;
  }
  return told;
}

const answerWith = (webcam) => vi.stubGlobal("fetch", async () => Response.json(webcam));
const readRows = () => JSON.parse(store.get("meanwhile-windy"));

async function save(tab, webcam) {
  answerWith(webcam);
  const { camera } = await tab.windy.askWebcam(`windy-${webcam.id}`);
  tab.list.toggle(camera);
  return camera;
}

beforeEach(() => {
  store = new Map();
  events = [];
  writes = 0;
  tabs = [];
});

afterEach(() => vi.unstubAllGlobals());

test("a webcam that one tab saves shows its name in the other, and that tab writes nothing", async () => {
  const [here, there] = [openTab(), openTab()];
  await save(here, OSLO);
  const writesOfHere = writes;
  expect(tellOtherTabs()).toBeLessThanOrEqual(2);
  expect(writes).toBe(writesOfHere);
  expect(there.getNames()).toEqual(["Oslo, Norway"]);
  expect(readRows()).toEqual([ROW_OF_OSLO]);
});

test("the other tab hears of a saved webcam only when its name and place are in the store", async () => {
  const here = openTab();
  await save(here, OSLO);
  expect(events.map(({ key }) => key)).toEqual(["meanwhile-windy", "meanwhile-saved"]);
});

test("a tab that saves another one keeps the webcam that it has not heard of yet", async () => {
  const [here, there] = [openTab(), openTab()];
  await save(here, OSLO);
  await save(there, BERGEN);
  expect(readRows()).toEqual([ROW_OF_BERGEN, ROW_OF_OSLO]);
  tellOtherTabs();
  expect(here.getNames()).toEqual(["Bergen, Norway", "Oslo, Norway"]);
  expect(openTab().getNames()).toEqual(["Bergen, Norway", "Oslo, Norway"]);
});

test("a webcam that Windy does not have today keeps its row while it is saved", async () => {
  const here = openTab();
  await save(here, OSLO);
  vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
  const there = openTab();
  expect(await there.windy.askWebcam("windy-77")).toBeNull();
  await save(there, BERGEN);
  expect(there.getNames()).toEqual(["Bergen, Norway"]);
  expect(readRows()).toEqual([ROW_OF_BERGEN, ROW_OF_OSLO]);
});

test("a webcam that is not saved any more loses its row", async () => {
  const [here, there] = [openTab(), openTab()];
  const camera = await save(here, OSLO);
  tellOtherTabs();
  there.list.toggle(camera);
  tellOtherTabs();
  expect(readRows()).toEqual([]);
  expect(here.getNames()).toEqual([]);
});

test("only the saved list and a cleared store wake the list", async () => {
  const [here, there] = [openTab(), openTab()];
  const hear = vi.fn();
  there.list.onChange(hear);
  await save(here, OSLO);
  for (const key of ["meanwhile-windy", "meanwhile-shows", "something-else"]) {
    there.list.hearStorage({ key });
  }
  expect(hear).not.toHaveBeenCalled();
  there.list.hearStorage({ key: "meanwhile-saved" });
  expect(there.getNames()).toEqual(["Oslo, Norway"]);
  store.clear();
  there.list.hearStorage({ key: null });
  expect(hear).toHaveBeenCalledTimes(2);
  expect(there.getNames()).toEqual([]);
});
