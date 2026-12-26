// The finest land when its service is down: how often it is asked, and that the land gets sharp again. Without a graphics card.
import { PerspectiveCamera } from "three";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createSharpGround } from "../src/globe/earth/sharp-ground.js";
import { toSpherePoint } from "../src/globe/sphere.js";

const loadTile = vi.hoisted(() => vi.fn());
vi.mock("../src/data/ground-tiles.js", () => ({ loadTile }));

const HOUR_MS = 60 * 60 * 1000;
const VIEW = { latitude: 47, longitude: 11, distance: 1.05 };
const DEGREES_PER_PIXEL = 0.001;

let isDown;
let asked;
let page;
let frame;
// The own land: "sea", "comes" or "is-down".
let land;
let landAsked;

function startGround({ distance = VIEW.distance, loadTone = async () => {} } = {}) {
  const camera = new PerspectiveCamera(40, 16 / 9, 0.01, 10);
  camera.position.set(...toSpherePoint(VIEW.latitude, VIEW.longitude)).setLength(distance);
  camera.updateMatrixWorld();
  const globe = {
    view: { ...VIEW, distance },
    size: { width: 1280, height: 720 },
    camera,
    canvas: new EventTarget(),
    zoomTarget: null,
    renderer: { getPixelRatio: () => 1, copyTextureToTexture() {} },
    getTarget: () => null,
    getMiddle: () => ({ x: 640, y: 360 }),
    getDegreesPerPixel: () => (DEGREES_PER_PIXEL * (distance - 1)) / (VIEW.distance - 1),
    getStand: () => ({ ...VIEW, distance, x: camera.view?.offsetX, y: camera.view?.offsetY }),
    onFrame: (next) => (frame = next),
    requestDraw() {},
  };
  createSharpGround(globe, { uGround: {}, uLamps: {}, uTable: {} }, loadTone).start();
  return globe;
}

beforeEach(() => {
  vi.useFakeTimers();
  isDown = false;
  asked = [];
  land = "sea";
  landAsked = 0;
  page = new EventTarget();
  page.hidden = false;
  page.documentElement = { classList: { toggle() {} } };
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("addEventListener", window.addEventListener.bind(window));
  loadTile.mockImplementation(async ({ key, level }) => {
    if (level.source !== "deep") {
      landAsked += 1;
      if (land === "is-down") {
        throw new Error("No line");
      }
      return land === "sea" ? null : { pictures: [], lights: null };
    }
    asked.push(key);
    if (isDown) {
      throw new Error("The service is down");
    }
    return { pictures: [], lights: null };
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function countIn(ms) {
  const before = asked.length;
  await vi.advanceTimersByTimeAsync(ms);
  return asked.length - before;
}

test("a service that works gives every part at once, each one time", async () => {
  startGround();
  await vi.advanceTimersByTimeAsync(200);
  expect(asked.length).toBeGreaterThan(8);
  expect(new Set(asked).size).toBe(asked.length);
  expect(await countIn(HOUR_MS)).toBe(0);
});

test("a service that is down is asked less and less, one part each 5 minutes in the end", async () => {
  isDown = true;
  startGround();
  await vi.advanceTimersByTimeAsync(HOUR_MS);
  expect(await countIn(HOUR_MS)).toBeLessThanOrEqual(13);
});

test("the land gets sharp again as soon as one part comes", async () => {
  startGround();
  await vi.advanceTimersByTimeAsync(200);
  const all = new Set(asked);
  asked = [];
  isDown = true;
  startGround();
  await vi.advanceTimersByTimeAsync(HOUR_MS);
  isDown = false;
  asked = [];
  await vi.advanceTimersByTimeAsync(5 * 60 * 1000 + 100);
  expect(new Set(asked)).toEqual(all);
});

test("our own land is asked less and less too, and all of it comes back", async () => {
  land = "comes";
  startGround();
  await vi.advanceTimersByTimeAsync(200);
  const all = landAsked;
  expect(all).toBeGreaterThan(1);

  land = "is-down";
  startGround();
  await vi.advanceTimersByTimeAsync(HOUR_MS);
  landAsked = 0;
  await vi.advanceTimersByTimeAsync(HOUR_MS);
  expect(landAsked).toBeLessThanOrEqual(13);

  land = "comes";
  landAsked = 0;
  await vi.advanceTimersByTimeAsync(6 * 60 * 1000);
  expect(landAsked).toBe(all);
});

test("when the Earth moves aside, the land that comes into the window gets sharp too", async () => {
  const { camera, size } = startGround();
  await vi.advanceTimersByTimeAsync(200);
  camera.setViewOffset(size.width, size.height, 600, 0, size.width, size.height);
  camera.updateProjectionMatrix();
  asked = [];
  frame(0);
  await vi.advanceTimersByTimeAsync(200);
  expect(asked.length).toBeGreaterThan(0);
});

test("a browser that is online again asks at once", async () => {
  isDown = true;
  startGround();
  await vi.advanceTimersByTimeAsync(HOUR_MS);
  isDown = false;
  asked = [];
  window.dispatchEvent(new Event("online"));
  await vi.advanceTimersByTimeAsync(100);
  expect(asked.length).toBeGreaterThan(8);
});

test("a hidden tab asks nothing, and goes on when it shows again", async () => {
  isDown = true;
  startGround();
  await vi.advanceTimersByTimeAsync(500);
  page.hidden = true;
  expect(await countIn(HOUR_MS)).toBe(0);
  page.hidden = false;
  asked = [];
  page.dispatchEvent(new Event("visibilitychange"));
  await vi.advanceTimersByTimeAsync(100);
  expect(asked).toHaveLength(1);
});

test("the map of the tones loads only from near, and the finest land waits for it", async () => {
  const loadTone = vi.fn();
  startGround({ distance: 5, loadTone });
  await vi.advanceTimersByTimeAsync(200);
  expect(loadTone).not.toHaveBeenCalled();

  let bringTone;
  startGround({ loadTone: () => new Promise((resolve) => (bringTone = resolve)) });
  await vi.advanceTimersByTimeAsync(200);
  expect(asked).toEqual([]);
  bringTone();
  await vi.advanceTimersByTimeAsync(200);
  expect(asked.length).toBeGreaterThan(8);
});

test("parts that end because the view moved away do not count against the service", async () => {
  let ended = 0;
  const sea = loadTile.getMockImplementation();
  loadTile.mockImplementation((tile, signal) => {
    if (tile.level.source !== "deep") {
      return sea(tile);
    }
    asked.push(tile.key);
    return new Promise((_, reject) => {
      signal.addEventListener("abort", () => {
        ended += 1;
        reject(signal.reason);
      });
    });
  });
  const { camera, size } = startGround();
  await vi.advanceTimersByTimeAsync(200);
  camera.setViewOffset(size.width, size.height, 3000, 0, size.width, size.height);
  camera.updateProjectionMatrix();
  asked = [];
  frame(0);
  await vi.advanceTimersByTimeAsync(200);
  // Eight that fail in a row would give it a rest.
  expect(ended).toBeGreaterThan(8);
  expect(asked.length).toBeGreaterThan(8);
});
