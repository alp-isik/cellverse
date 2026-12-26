// The road cameras: what each one holds, which one a town opens, and what a camera that is down shows.
import { afterEach, expect, test, vi } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import {
  ROAD_COUNTRIES,
  ROAD_COUNTRY_NAMES,
  findRoadCountry,
  listRoadCountries,
  loadRoads,
} from "../src/cameras/roads/roads.js";
import { getFullPicture } from "../src/data/camera-pictures.js";
import { isBlack, isWhiteCard } from "../src/data/empty-picture.js";
import { listSources } from "../src/screen/about/sources.js";

const OSLO = { latitude: 59.913, longitude: 10.746 };
const lists = await Promise.all(ROAD_COUNTRY_NAMES.map(loadRoads));
const roads = lists.flat();
const findRoad = (address) => roads.find(({ id }) => id === address);

afterEach(() => vi.unstubAllGlobals());

test("each road camera has an address of its own, a place, a real time zone and a secure picture", async () => {
  const { all } = await loadCameras();
  expect(all.some(({ id }) => findRoadCountry(id) !== null)).toBe(false);
  expect(new Set(roads.map(({ id }) => id)).size).toBe(roads.length);
  for (const { id, name, spot, zone, fullPicture } of roads) {
    expect(id).toMatch(/^[a-z0-9-]+$/);
    expect(name).not.toBe("");
    expect(spot).not.toBe("");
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

test("each road camera leads back to its country, and the search and the view find that country at its place", () => {
  ROAD_COUNTRY_NAMES.forEach((country, i) => {
    for (const camera of lists[i]) {
      expect(findRoadCountry(camera.id)).toBe(country);
      expect(listRoadCountries(camera, 1)).toContain(country);
    }
  });
  expect(findRoadCountry("road-nowhere-1")).toBeNull();
  expect(findRoadCountry("teide")).toBeNull();
});

test("only the country of a place is near it", () => {
  const near = (latitude, longitude, km = 25) => listRoadCountries({ latitude, longitude }, km);
  expect(near(OSLO.latitude, OSLO.longitude)).toEqual(["norway"]);
  expect(near(49.28, -123.12)).toEqual(["british-columbia", "surrey"]);
  expect(near(41.59, -93.62)).toEqual(["iowa", "american-rivers"]);
  // Omaha is on the other side of the river.
  expect(near(41.26, -95.94)).toEqual(["iowa", "american-rivers"]);
  expect(near(30.27, -97.74)).toEqual(["austin", "american-rivers"]);
  expect(near(37.77, -122.42)).toEqual(["california", "american-rivers", "buoys"]);
  expect(near(22.63, 120.3)).toEqual(["taiwan"]);
  // The harbor city next to Taipei has a list of its own.
  expect(near(25.04, 121.56)).toEqual(["taiwan", "keelung"]);
  expect(near(1.29, 103.85)).toEqual(["singapore"]);
  expect(near(43.65, -79.38)).toEqual(["toronto", "ontario", "american-rivers"]);
  expect(near(47.56, -52.71)).toEqual(["newfoundland"]);
  expect(near(40.42, -3.7)).toEqual(["spain"]);
  expect(near(36.72, -4.42)).toEqual(["spain", "malaga"]);
  expect(near(-33.87, 151.21)).toEqual(["new-south-wales"]);
  // The box of British Columbia reaches over the border here.
  expect(near(51.05, -114.07)).toEqual(["british-columbia", "calgary"]);
  // The rivers have a box for each part of the United States, and none for the land and the sea between them.
  expect(near(61.22, -149.9)).toEqual(["american-rivers"]);
  expect(near(21.31, -157.86)).toEqual(["american-rivers", "buoys"]);
  expect(near(53.55, -113.49)).toEqual([]);
  expect(near(48.85, 2.35)).toEqual([]);
  expect(near(51.51, -0.13)).toEqual(["london"]);
  expect(near(49.61, 6.13)).toEqual(["luxembourg"]);
  expect(near(43.26, -2.93)).toEqual(["spain", "biscay"]);
  expect(near(41.39, 2.17)).toEqual(["spain", "catalonia"]);
  expect(near(45.76, 4.84)).toEqual(["lyon"]);
  expect(near(46.5, 11.35)).toEqual(["brenner"]);
  expect(near(42.24, -8.72)).toEqual(["spain", "vigo"]);
  expect(near(42.85, -2.67)).toEqual(["spain", "vitoria"]);
  expect(near(61, 9, 550)).toEqual(["norway"]);
});

test("the pictures of North America stand at the address of their source", () => {
  expect(findRoad("road-british-columbia-10")).toMatchObject({
    name: "Fort St. John",
    fullPicture: "https://www.drivebc.ca/images/10.jpg",
  });
  expect(findRoad("road-iowa-metro-80tv010hd")).toMatchObject({
    name: "Council Bluffs",
    zone: "America/Chicago",
    fullPicture: "https://atmsqf.iowadot.gov/snapshots/public/metro/80tv010hd.jpeg",
  });
  expect(findRoad("road-austin-1042")).toMatchObject({
    name: "Austin",
    zone: "America/Chicago",
    fullPicture: "https://cctv.austinmobility.io/image/1042.jpg",
  });
});

test("the pictures of Vigo and Catalonia show whole, because their licenses forbid a change", async () => {
  for (const country of ["vigo", "catalonia"]) {
    expect((await loadRoads(country)).every(({ isWhole }) => isWhole)).toBe(true);
  }
});

test("the pictures of Spain, Málaga, New South Wales, Calgary, Surrey, Vigo and Vitoria-Gasteiz stand at the address of their source", () => {
  const getPicture = (id) => findRoad(id)?.fullPicture;
  expect(getPicture("road-spain-1155")).toBe("https://etraffic.dgt.es/camarasEtraffic/1155.jpg");
  expect(getPicture("road-malaga-tv-02")).toBe(
    "https://ctraficomovilidad.malaga.eu/recursos/movilidad/camaras_trafico/TV-02.jpg",
  );
  expect(getPicture("road-new-south-wales-broadway-glebe")).toBe(
    "https://webcams.transport.nsw.gov.au/livetraffic-webcams/cameras/broadway_glebe.jpeg",
  );
  expect(getPicture("road-surrey-tmcnvr01-enc-152-152fg-cam1")).toBe(
    "https://stcameleonprod.blob.core.windows.net/prodcameleon-blob/TMCNVR01/enc_152_152fg_cam1.jpg",
  );
  expect(getPicture("road-calgary-61")).toBe("https://trafficcam.calgary.ca/loc61.jpg");
  expect(getPicture("road-vigo-05")).toBe("https://camaras.vigo.org/webcam/camv2.php?id=05");
  expect(getPicture("road-vitoria-cm06-roi-4")).toBe(
    "https://www.vitoria-gasteiz.org/c11-01w/cameras?action=get&id=CM06_ROI_4",
  );
});

test("a road camera of California has its picture, and a live video when its source has one", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("california")];
  const withVideo = list.filter(({ video }) => video !== undefined);
  expect(withVideo.length).toBeGreaterThan(500);
  expect(withVideo.length).toBeLessThan(list.length);
  for (const { fullPicture, zone, video } of list) {
    expect(fullPicture).toMatch(
      /^https:\/\/cwwp2\.dot\.ca\.gov\/data\/d\d+\/cctv\/image\/(\w+)\/\1\.jpg$/,
    );
    expect(zone).toBe("America/Los_Angeles");
    if (video !== undefined) {
      expect(video).toMatch(
        /^https:\/\/wzmedia\.dot\.ca\.gov\/D\d+\/[^/]+\.stream\/playlist\.m3u8$/,
      );
    }
  }
});

test("a road camera of Taiwan is asked at most once in a minute, as its source wants", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("taiwan")];
  for (const { id, fullPicture, everyMinutes } of list) {
    expect(id).toMatch(/^road-taiwan-0\d-[tc]\d/);
    expect(fullPicture).toMatch(/^https:\/\/cctv-ss0\d\.thb\.gov\.tw\/[TC]\d[^/]+\/snapshot$/);
    expect(everyMinutes).toEqual({ day: 1, night: 1 });
  }
});

test("the rivers of the United States each have the time of their own place", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("american-rivers")];
  const zones = Object.groupBy(list, ({ zone }) => zone);
  expect(Object.keys(zones).toSorted()).toEqual([
    "America/Anchorage",
    "America/Chicago",
    "America/Denver",
    "America/Indiana/Indianapolis",
    "America/Los_Angeles",
    "America/New_York",
    "America/Phoenix",
    "Pacific/Honolulu",
  ]);
  const river = list.find(({ spot }) => spot === "Kickapoo River at La Farge");
  expect(river).toMatchObject({ zone: "America/Chicago" });
  expect(river.fullPicture).toBe(
    "https://usgs-nims-images.s3.amazonaws.com/overlay/WI_Kickapoo_River_at_La_Farge/WI_Kickapoo_River_at_La_Farge_newest.jpg",
  );
});

test("a buoy shows one of the six views of its picture, without the bar below, and has the hour of its longitude", () => {
  expect(findRoad("road-buoys-41040")).toMatchObject({
    before: "in the",
    name: "Atlantic Ocean",
    // 53 degrees west, and the fourth hour begins at 52.5.
    zone: "Etc/GMT+4",
    fullPicture: "https://www.ndbc.noaa.gov/buoycam.php?station=41040",
    isImageOnly: true,
  });
  const views = lists[ROAD_COUNTRY_NAMES.indexOf("buoys")].map(({ crop }) => crop);
  for (const { left, right, bottom } of views) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeGreaterThanOrEqual(0);
    expect(100 - left - right).toBeCloseTo(100 / 6);
    expect(bottom).toBe(12.5);
  }
});

test("Oregon has the time of the Pacific, and its southeast corner the time of Idaho", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("oregon")];
  const zoneOf = (words) => list.find(({ spot }) => spot.includes(words)).zone;
  expect(zoneOf("Jordan Valley")).toBe("America/Boise");
  expect(zoneOf("Snake River")).toBe("America/Boise");
  for (const place of ["Nevada State Line", "Sweet Home", "Cabbage Hill"]) {
    expect(zoneOf(place)).toBe("America/Los_Angeles");
  }
  // Two near its north edge: the hill lies in Malheur County, and the bend of the river in Baker County.
  expect(zoneOf("Brogan Hill")).toBe("America/Boise");
  expect(zoneOf("Farewell Bend")).toBe("America/Los_Angeles");
});

test("the far west of Ontario has the time of Manitoba", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("ontario")];
  const zoneOf = (town) => list.find(({ name }) => name === town).zone;
  expect(zoneOf("Red Lake")).toBe("America/Winnipeg");
  expect(zoneOf("Atikokan")).toBe("America/Atikokan");
  expect(zoneOf("Thunder Bay")).toBe("America/Toronto");
  expect(zoneOf("Kingston")).toBe("America/Toronto");
});

test("Labrador has the time of the Atlantic, and the island and the south coast have their own", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("newfoundland")];
  const getZone = (name) => list.find((camera) => camera.name === name).zone;
  for (const name of ["Happy Valley-Goose Bay", "Wabush", "Churchill Falls"]) {
    expect(getZone(name)).toBe("America/Goose_Bay");
  }
  for (const name of ["Gander", "St. Anthony", "L'Anse Au Loup"]) {
    expect(getZone(name)).toBe("America/St_Johns");
  }
});

test("the mountains in the southeast of British Columbia have the time of Alberta", () => {
  const list = lists[ROAD_COUNTRY_NAMES.indexOf("british-columbia")];
  const getZones = (name) => [
    ...new Set(list.filter((camera) => camera.name === name).map(({ zone }) => zone)),
  ];
  for (const name of ["Golden", "Cranbrook", "Fernie"]) {
    expect(getZones(name)).toEqual(["America/Edmonton"]);
  }
  for (const name of ["Creston", "Revelstoke", "Kelowna", "Fort St. John"]) {
    expect(getZones(name)).toEqual(["America/Vancouver"]);
  }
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
  expect(names).toContain("Iowa Department of Transportation");
  expect(names).toContain("City of Austin, Texas");
  expect(names.join()).toContain(
    "Contains information licensed under the Open Government Licence – British Columbia",
  );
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
const [first, second, third, fourth] = roads;

test("a camera that is down shows no notice of its source, but counts as failed", async () => {
  answer(() => new Response('{"state":"videoOrImagesUnavailableDueToCameraFault"}'));
  await expect(getFullPicture(first)).rejects.toThrow("is down");
  await expect(getFullPicture(first)).rejects.toMatchObject({ isDown: true });
});

test("a camera that works shows its picture, also when nobody can say that it works", async () => {
  answer(() => new Response('{"state":"videoOrImagesAvailable"}'));
  expect((await getFullPicture(second)).address).toContain(second.fullPicture);
  answer(() => Promise.reject(new TypeError("no line")));
  expect((await getFullPicture(third)).address).toContain(third.fullPicture);
  // The answer starts, and then stops on the way.
  answer(() => new Response(new ReadableStream({ start: (body) => body.error(new Error()) })));
  expect((await getFullPicture(fourth)).address).toContain(fourth.fullPicture);
});

test("the notice of a dead camera of Austin counts as failed, and a real picture shows", async () => {
  const [dead, alive] = roads.filter(({ id }) => id.startsWith("road-austin-"));
  let width = 320;
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = width;
      set src(_) {
        setTimeout(() => this.onload());
      }
    },
  );
  await expect(getFullPicture(dead)).rejects.toThrow("is down");
  width = 1920;
  expect((await getFullPicture(alive)).address).toContain(alive.fullPicture);
});

// light(x, y): the light of a pixel of the small copy that is judged, 128 x 72.
const paint = (light) =>
  Uint8ClampedArray.from({ length: 128 * 72 * 4 }, (_, i) =>
    light(Math.floor(i / 4) % 128, Math.floor(i / 4 / 128)),
  );
const BLACK = paint(() => 0);

test("a picture is black with the bar of its source, but not with one lamp or in fog", () => {
  expect(isBlack(BLACK)).toBe(true);
  expect(isBlack(paint((x, y) => (y >= 67 ? 200 : 3)))).toBe(true);
  expect(isBlack(paint((x, y) => (x === 60 && y === 30 ? 90 : 3)))).toBe(false);
  expect(isBlack(paint(() => 150))).toBe(false);
});

test("the white card of California is seen by its light, and a road in snow is no card", () => {
  const isInWords = (x, y) => x > 20 && x < 108 && y > 22 && y < 44 && (x + y) % 3 === 0;
  expect(isWhiteCard(paint((x, y) => (y >= 67 ? 90 : isInWords(x, y) ? 20 : 255)))).toBe(true);
  expect(isWhiteCard(paint((x, y) => (y < 45 ? 225 : x < 40 ? 250 : 120)))).toBe(false);
  expect(isWhiteCard(BLACK)).toBe(false);
});

test("a black picture of British Columbia counts as failed, and a good one tells its time", async () => {
  const [dead, alive] = roads.filter(({ id }) => id.startsWith("road-british-columbia-"));
  let pixels = BLACK;
  vi.stubGlobal(
    "Image",
    class {
      decode = async () => {};
    },
  );
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ drawImage() {}, getImageData: () => ({ data: pixels }) }),
    }),
  });
  const expires = "Fri, 25 Dec 2026 10:00:00 GMT";
  vi.stubGlobal("fetch", async () => new Response("picture", { headers: { expires } }));
  await expect(getFullPicture(dead)).rejects.toMatchObject({ isDown: true });
  pixels = paint((x) => x);
  expect((await getFullPicture(alive)).takenAtMs).toBe(Date.parse(expires));
});
