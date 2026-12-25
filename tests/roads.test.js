// The road cameras: what each one holds, which one a town opens, and what a camera that is down shows.
import { afterEach, expect, test, vi } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import { ROAD_COUNTRIES, isRoadAddress, loadRoads } from "../src/cameras/roads/roads.js";
import { getFullPicture } from "../src/data/camera-pictures.js";
import { listSources } from "../src/screen/about/sources.js";

const OSLO = { latitude: 59.913, longitude: 10.746 };
const roads = (await loadRoads()).flat();

afterEach(() => vi.unstubAllGlobals());

test("each road camera has an address of its own, a place, a real time zone and a secure picture", async () => {
  const { all } = await loadCameras();
  expect(all.some(({ id }) => isRoadAddress(id))).toBe(false);
  expect(new Set(roads.map(({ id }) => id)).size).toBe(roads.length);
  for (const { id, name, spot, latitude, longitude, zone, fullPicture } of roads) {
    expect(isRoadAddress(id)).toBe(true);
    expect(id).toMatch(/^[a-z0-9-]+$/);
    expect(name).not.toBe("");
    expect(spot).not.toBe("");
    expect(latitude > 54 && latitude < 72 && longitude > -25 && longitude < 32).toBe(true);
    expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
    expect(fullPicture).toMatch(/^https:\/\//);
  }
});

test("the address of a road camera is made from the number of its source, so it stays", () => {
  const camera = roads.find(({ id }) => id === "road-norway-0329002-1");
  expect(camera).toMatchObject({ name: "Oslo", spot: "Hjortnes, E18", zone: "Europe/Oslo" });
  expect(camera.fullPicture).toBe("https://kamera.atlas.vegvesen.no/api/images/0329002_1");
});

test("the pictures of Finland and Iceland stand at the address of their source", () => {
  const finnish = roads.find(({ id }) => id === "road-finland-c0150301");
  expect(finnish).toMatchObject({
    name: "Inkoo",
    zone: "Europe/Helsinki",
    fullPicture: "https://weathercam.digitraffic.fi/C0150301.jpg",
    smallPicture: "https://weathercam.digitraffic.fi/C0150301.jpg?thumbnail=true",
  });
  const icelandic = roads.find(({ id }) => id === "road-iceland-almannaskard-1");
  expect(icelandic).toMatchObject({
    name: "Höfn",
    zone: "Atlantic/Reykjavik",
    fullPicture: "https://www.vegagerdin.is/vgdata/vefmyndavelar/almannaskard_1.jpg",
    isImageOnly: true,
  });
});

test("a road camera is near Oslo, and never one of the good ones", () => {
  expect(createCameras(roads).findInTown(OSLO, 25).id).toBe("road-norway-0329002-1");
  expect(roads.some(({ isGood }) => isGood)).toBe(false);
});

test("the source of the road cameras stands in the list of the sources, once", () => {
  const names = listSources([...roads, ...ROAD_COUNTRIES]).map(({ name }) => name);
  expect(names).toContain("The Norwegian Public Roads Administration");
  expect(names).toContain("Fintraffic / digitraffic.fi");
  expect(names).toContain("Icelandic Road and Coastal Administration (IRCA), road cameras");
  expect(new Set(names).size).toBe(names.length);
});

function answer(state) {
  vi.stubGlobal(
    "Image",
    class {
      set src(address) {
        setTimeout(() => this.onload(address));
      }
    },
  );
  vi.stubGlobal("fetch", async () => state());
}
const [first, second, third] = roads;

test("a camera that is down shows no notice of its source, but counts as failed", async () => {
  answer(() => new Response('{"state":"videoOrImagesUnavailableDueToCameraFault"}'));
  await expect(getFullPicture(first)).rejects.toThrow("is down");
});

test("a camera that works shows its picture, also when nobody can say that it works", async () => {
  answer(() => new Response('{"state":"videoOrImagesAvailable"}'));
  expect((await getFullPicture(second)).address).toContain(second.fullPicture);
  answer(() => Promise.reject(new TypeError("no line")));
  expect((await getFullPicture(third)).address).toContain(third.fullPicture);
});
