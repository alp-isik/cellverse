// The cameras: what each one holds, finding one, and the row of the good ones.
import { expect, test } from "vitest";
import { CAMERAS_OF_FINLAND } from "../src/cameras/finland/finland.js";
import { createCameras } from "../src/cameras/cameras.js";

const cameras = createCameras(CAMERAS_OF_FINLAND);
const NOON = new Date("2026-06-21T10:00:00Z");
const NIGHT = new Date("2026-12-25T22:00:00Z");

test("every camera of Finland is there, each with its own address", () => {
  expect(CAMERAS_OF_FINLAND.length).toBeGreaterThan(780);
  expect(new Set(CAMERAS_OF_FINLAND.map(({ id }) => id)).size).toBe(CAMERAS_OF_FINLAND.length);
  for (const { id, name, latitude, longitude } of CAMERAS_OF_FINLAND) {
    expect(id).toMatch(/^[a-z0-9-]+$/);
    expect(name).not.toBe("");
    expect(latitude > 59 && latitude < 71 && longitude > 19 && longitude < 32).toBe(true);
  }
});

test("every camera has its pictures, a credit, and a crop of a tenth at most", () => {
  for (const { smallPicture, fullPicture, source, crop = {} } of CAMERAS_OF_FINLAND) {
    expect(fullPicture).toMatch(/^https:\/\/weathercam\.digitraffic\.fi\/C\d{7}\.jpg$/);
    expect(smallPicture).toBe(`${fullPicture}?thumbnail=true`);
    expect(source.name).not.toBe("");
    expect(source.license).not.toBe("");
    expect(Math.max(0, ...Object.values(crop))).toBeLessThanOrEqual(10);
  }
});

test("an address gives its camera, and an unknown one gives none", () => {
  expect(cameras.findByAddress("rovaniemi-napapiiri").name).toBe("Rovaniemi");
  expect(cameras.findByAddress("atlantis")).toBeNull();
});

test("the camera nearest to the polar circle north of Rovaniemi is the one that stands there", () => {
  const { camera, km } = cameras.findNearest({ latitude: 66.545, longitude: 25.85 });
  expect(camera.id).toBe("rovaniemi-napapiiri");
  expect(km).toBeLessThan(2);
});

test("a town shows its good camera, and a town without a camera shows none", () => {
  const rovaniemi = { latitude: 66.5, longitude: 25.72 };
  const bergen = { latitude: 60.39, longitude: 5.32 };
  expect(cameras.findInTown(rovaniemi, 25).id).toBe("rovaniemi-napapiiri");
  expect(cameras.findInTown(bergen, 25)).toBeNull();
});

test("by day the row goes through all 12 good cameras before one comes back", () => {
  const { getNextGood } = createCameras(CAMERAS_OF_FINLAND);
  const row = Array.from({ length: 12 }, () => getNextGood(NOON).id);
  expect(new Set(row).size).toBe(12);
});

test("in the dark the row has only cameras that see something", () => {
  const { getNextGood } = createCameras(CAMERAS_OF_FINLAND);
  for (let i = 0; i < 40; i++) {
    expect(getNextGood(NIGHT).isGoodAtNight).toBe(true);
  }
});
