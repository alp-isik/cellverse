// @vitest-environment jsdom
// A page that loses its network: what it shows until the network is back, and that all comes by itself then.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPaintedScene } from "../src/painted/painted-scenes.js";

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];

// No frame of the browser: the test draws them.
vi.stubGlobal("requestAnimationFrame", () => 0);
vi.mock("../src/core/grey-png.js", () => ({ readGreyPngBytes: async () => new Uint8Array(4e6) }));
vi.mock("../src/painted/painted-pictures.js", async (importOriginal) => ({
  ...(await importOriginal()),
  canDrawPictures: () => true,
  hasGraphicsCard: () => true,
  isPaintedReady: () => false,
  isPaintingOnPage: () => false,
}));
vi.mock("../src/painted/painted-scenes.js", async (importOriginal) => ({
  ...(await importOriginal()),
  getPaintedScene: vi.fn(() => ({ view: { id: "test" }, season: "winter", isLeaving: false })),
}));

let isOnline;
// The seconds that the page is open.
let seconds;

function setOnline(value) {
  isOnline = value;
  window.dispatchEvent(new Event(value ? "online" : "offline"));
}

beforeEach(() => {
  isOnline = true;
  seconds = 0;
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => isOnline);
  vi.spyOn(performance, "now").mockImplementation(() => seconds * 1000);
  vi.stubGlobal("fetch", async (address) => {
    if (!isOnline) {
      throw new TypeError("Failed to fetch");
    }
    const isOwn = !String(address).startsWith("http");
    return { ok: isOwn, status: isOwn ? 200 : 503, json: async () => ({}) };
  });
  document.body.innerHTML = PAGE_HTML;
  // With a value in the address the page opens on the scene, not on the globe.
  history.replaceState(null, "", "/?hour=12");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

describe("a place that the page knows nothing about yet", () => {
  it("gets no guess of a painting without a network, and the right one right after", async () => {
    setOnline(false);
    const { drawFrame } = await import("../src/world/frame-loop.js");
    for (seconds = 0; seconds < 60; seconds++) {
      drawFrame();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    expect(getPaintedScene).not.toHaveBeenCalled();

    setOnline(true);
    const { isClimateFileRead } = await import("../src/place/climate.js");
    const { place } = await import("../src/place/place.js");
    const isRead = () => isClimateFileRead(place.latitude, place.longitude);
    for (let i = 0; i < 20 && !isRead(); i++) {
      drawFrame();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    expect(isRead()).toBe(true);
    expect(getPaintedScene).not.toHaveBeenCalled();
    // The weather may take 2 seconds more.
    seconds += 3;
    drawFrame();
    expect(getPaintedScene).toHaveBeenCalled();
  });
});

describe("a place whose map of the sea is slow", () => {
  it("gets no guess of a painting until the map is there: far from the sea that could be a wrong one", async () => {
    const { drawFrame } = await import("../src/world/frame-loop.js");
    const { place } = await import("../src/place/place.js");
    const placeBefore = { ...place };
    const answer = window.fetch;
    let sendWaves;
    vi.stubGlobal("fetch", async (address) => {
      if (String(address).includes("waves/")) {
        await new Promise((resolve) => (sendWaves = resolve));
      }
      return answer(address);
    });
    const drawSomeFrames = async () => {
      for (let i = 0; i < 20; i++) {
        drawFrame();
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    };
    // The weather may take 2 seconds, and the page waits 4 for the rest.
    seconds = 100;
    getPaintedScene.mockClear();
    Object.assign(place, { latitude: 55.75, longitude: 37.62, name: "Moscow", city: null });
    drawFrame();
    seconds += 3;
    await drawSomeFrames();
    expect(getPaintedScene).not.toHaveBeenCalled();
    sendWaves();
    await drawSomeFrames();
    expect(getPaintedScene).toHaveBeenCalled();
    Object.assign(place, placeBefore);
  });
});

describe("a small picture of the menu", () => {
  it("loads again when the network is back", async () => {
    const { showSceneRow } = await import("../src/ui/menu/scene-row.js");
    showSceneRow();
    const picture = document.querySelector("#scene-strip img");
    const { src } = picture;
    const asked = vi.fn();
    Object.defineProperty(picture, "src", { set: asked });
    setOnline(false);
    picture.dispatchEvent(new Event("error"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(asked).not.toHaveBeenCalled();
    setOnline(true);
    await vi.waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
    expect(new URL(asked.mock.calls[0][0], location.href).href).toBe(src);
  });
});
