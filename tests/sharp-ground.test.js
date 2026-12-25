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

function startGround() {
  const camera = new PerspectiveCamera(40, 16 / 9, 0.01, 10);
  camera.position.set(...toSpherePoint(VIEW.latitude, VIEW.longitude)).setLength(VIEW.distance);
  camera.updateMatrixWorld();
  const globe = {
    view: { ...VIEW },
    size: { width: 1280, height: 720 },
    camera,
    canvas: new EventTarget(),
    zoomTarget: null,
    renderer: { getPixelRatio: () => 1, copyTextureToTexture() {} },
    getTarget: () => null,
    getMiddle: () => ({ x: 640, y: 360 }),
    getDegreesPerPixel: () => DEGREES_PER_PIXEL,
    onFrame() {},
    requestDraw() {},
  };
  createSharpGround(globe, { uGround: {}, uLamps: {}, uTable: {} }).start();
}

beforeEach(() => {
  vi.useFakeTimers();
  isDown = false;
  asked = [];
  page = new EventTarget();
  page.hidden = false;
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("addEventListener", window.addEventListener.bind(window));
  loadTile.mockImplementation(async ({ key, level }) => {
    if (level.source !== "deep") {
      return null;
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
