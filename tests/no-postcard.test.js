// @vitest-environment jsdom
// "No postcard of Berlin yet. This is its real sky." in the title: where it stands, and what it says.

import fs from "node:fs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import { place } from "../src/place/place.js";
import { fetchPageFile } from "./almanac/page-files.js";
import { getWorldAt, goTo } from "./almanac/world-at.js";

let hasCard = true;
vi.mock("../src/core/grey-png.js", () => ({
  readGreyPngBytes: async (response) => response.bytes,
}));
vi.mock("../src/painted/painted-pictures.js", () => ({
  hasGraphicsCard: () => hasCard,
  isPaintedReady: () => true,
  isPaintedThere: () => true,
  hasPaintedFailed: () => false,
}));
vi.mock("../src/place/osm-water.js", async (importOriginal) => ({
  ...(await importOriginal()),
  getOsmWaterAt: () => null,
}));

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];
const placeBefore = { ...place };
let sceneName;
let views;

beforeAll(async () => {
  vi.stubGlobal("fetch", fetchPageFile);
  document.body.innerHTML = PAGE_HTML;
  sceneName = await import("../src/ui/scene-name.js");
  const { sky } = await import("../src/painted/views/sky/view.js");
  const { fjord } = await import("../src/painted/views/fjord/view.js");
  views = { sky, fjord };
});
afterAll(() => {
  vi.unstubAllGlobals();
  Object.assign(place, placeBefore);
  setShownTimeZone(null);
});

// What the title says over a view of a city. name: how the title writes the place.
async function getText(city, view, name = city) {
  await goTo(city);
  getWorldAt("2026-10-15T12:00Z");
  place.name = name;
  return sceneName.getNoPostcardText(view);
}

it("names a city with no painting, without its country", async () => {
  expect(await getText("Berlin", views.sky, "Berlin, Germany")).toBe(
    "No postcard of Berlin yet. This is its real sky.",
  );
});

it("does not repeat a very long name, or the coordinates of a place with no name", async () => {
  expect(await getText("Berlin", views.sky, "San Fernando del Valle de Catamarca, Argentina")).toBe(
    "No postcard of this place yet. This is its real sky.",
  );
  expect(await getText("Berlin", views.sky, "52.52° N, 13.40° E")).toBe(
    "No postcard of this place yet. This is its real sky.",
  );
});

it("is not there under a painting, in a city with paintings, or without a graphics card", async () => {
  expect(await getText("Berlin", views.fjord)).toBe(null);
  expect(await getText("Paris", views.sky)).toBe(null);
  hasCard = false;
  expect(await getText("Berlin", views.sky)).toBe(null);
  hasCard = true;
});

it("is what a screen reader hears in place of the name of the scene, once", async () => {
  await getText("Berlin", views.sky, "Berlin, Germany");
  const message = document.getElementById("scene-message");
  sceneName.showSceneName(views.sky);
  expect(message.textContent).toBe("No postcard of Berlin yet. This is its real sky.");
  message.textContent = "";
  sceneName.showSceneName(views.sky);
  expect(message.textContent).toBe("");
});
