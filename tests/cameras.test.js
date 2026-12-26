// The cameras: what each one holds, finding one, and the row of the good ones.
import { expect, test } from "vitest";
import { CAMERAS_OF_AMERICA } from "../src/cameras/america/america.js";
import { CAMERAS_OF_FINLAND } from "../src/cameras/finland/finland.js";
import { CAMERAS_OF_JAPAN } from "../src/cameras/japan/japan.js";
import { createCameras } from "../src/cameras/cameras.js";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { CAMERAS_OF_THE_ALPS } from "../src/cameras/alps/alps.js";
import { CAMERAS_OF_GALICIA } from "../src/cameras/world/galicia.js";
import { createSavedList } from "../src/saved/saved-list.js";

// Picked by eye, one by one.
const CHOSEN = [...CAMERAS_OF_THE_WORLD, ...CAMERAS_OF_AMERICA, ...CAMERAS_OF_JAPAN];
const ALL = [...CHOSEN, ...CAMERAS_OF_FINLAND];
const cameras = createCameras(ALL);
const NOON = new Date("2026-06-21T10:00:00Z");
const NIGHT = new Date("2026-12-25T22:00:00Z");

test("cameras that come later are found as the ones before them", () => {
  const list = createCameras(ALL.slice(0, 5));
  for (let start = 5; start < ALL.length; start += 100) {
    list.add(createCameras(ALL.slice(start, start + 100)));
  }
  expect(list.all).toEqual(ALL);
  expect(list.points).toEqual(cameras.points);
  for (const camera of [ALL[0], ALL[5], ALL.at(-1)]) {
    expect(list.findByAddress(camera.id)).toBe(camera);
    expect(list.findNearest(camera).km).toBeCloseTo(0, 1);
    expect(list.findInTown(camera, 25)).toBe(cameras.findInTown(camera, 25));
  }
});

test("the cameras of Finland stand in Finland, each with its own address", () => {
  expect(new Set(ALL.map(({ id }) => id)).size).toBe(ALL.length);
  for (const { id, name, latitude, longitude } of CAMERAS_OF_FINLAND) {
    expect(id).toMatch(/^[a-z0-9-]+$/);
    expect(name).not.toBe("");
    expect(latitude > 59 && latitude < 71 && longitude > 19 && longitude < 32).toBe(true);
  }
});

test("Finland has only beautiful views, from the south coast up to Lapland", () => {
  expect(CAMERAS_OF_FINLAND.every(({ isGood }) => isGood)).toBe(true);
  expect(CAMERAS_OF_FINLAND.every(({ focus }) => focus >= 0 && focus <= 1)).toBe(true);
  const countBetween = (from, to) =>
    CAMERAS_OF_FINLAND.filter(({ latitude }) => latitude >= from && latitude < to).length;
  for (const [from, to] of [
    [59, 61.5],
    [61.5, 64],
    [64, 66.5],
    [66.5, 71],
  ]) {
    expect(countBetween(from, to)).toBeGreaterThan(2);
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

test("the American cameras stand in the Americas, each volcano with the observatory that looks after it", () => {
  expect(CAMERAS_OF_AMERICA.length).toBeGreaterThan(80);
  for (const { longitude } of CAMERAS_OF_AMERICA) {
    // The last islands of Alaska lie on the other side of the 180th degree.
    expect(longitude < -30 || longitude > 170).toBe(true);
  }
  const getSource = (id) => cameras.findByAddress(id).source;
  expect(getSource("kanaga").name).toContain("Alaska Volcano Observatory");
  expect(getSource("mount-st-helens").link).toContain("/cvo");
  expect(getSource("crater-lake").name).toBe("National Park Service");
  expect(getSource("zion").name).toBe("National Park Service");
  expect(getSource("castle-valley").name).toBe("PhenoCam Network");
});

test("the cameras of foto-webcam.eu follow its rules: 720 pixels, whole, with a link to the page of the camera", () => {
  for (const camera of CAMERAS_OF_THE_ALPS) {
    const page = camera.page.match(/^https:\/\/www\.foto-webcam\.eu\/webcam\/[a-z0-9-]+\/$/)[0];
    expect(camera.fullPicture).toBe(`${page}current/720.jpg`);
    expect(camera.smallPicture).toBeNull();
    expect(camera.isWhole).toBe(true);
    expect(camera.crop).toBeUndefined();
    expect(camera.everyMinutes).toEqual({ day: 10, night: 30 });
    expect(camera.source.name).toBe("www.foto-webcam.eu");
  }
});

test("the cameras of Galicia show whole, and get none of the other rules of foto-webcam.eu", () => {
  for (const camera of CAMERAS_OF_GALICIA) {
    expect(camera.isWhole).toBe(true);
    expect(camera.crop).toBeUndefined();
    expect(camera.page).toBeUndefined();
    expect(camera.everyMinutes).toBeUndefined();
    expect(camera.smallPicture).not.toBeNull();
  }
});

test.each([
  ["the Alps", CAMERAS_OF_THE_ALPS],
  ["Finland", CAMERAS_OF_FINLAND],
])("each camera of %s stands 1.5 km or more from the next one", (_, list) => {
  const KM_IN_A_DEGREE = 111.2;
  const getKm = (a, b) => {
    const toEast = (a.longitude - b.longitude) * Math.cos((a.latitude * Math.PI) / 180);
    return Math.hypot(a.latitude - b.latitude, toEast) * KM_IN_A_DEGREE;
  };
  for (const camera of list) {
    const others = list.filter((other) => other !== camera);
    expect(Math.min(...others.map((other) => getKm(camera, other)))).toBeGreaterThan(1.5);
  }
});

test("an address gives its camera, and an unknown one gives none", () => {
  expect(cameras.findByAddress("rovaniemi-napapiiri").name).toBe("Rovaniemi");
  expect(cameras.findByAddress("atlantis")).toBeNull();
});

test("a plain road of Finland that the app had before is gone, and its old address gives none", () => {
  expect(cameras.findByAddress("inkoo")).toBeNull();
  expect(cameras.findByAddress("espoo-finnoo")).toBeNull();
});

test("a saved list with a place of Finland that is gone shows the others, and keeps its address", () => {
  let kept = '["inkoo","rovaniemi-napapiiri"]';
  const storage = { getItem: () => kept, setItem: (_, text) => (kept = text) };
  const list = createSavedList({
    getStorage: () => storage,
    findCamera: cameras.findByAddress,
  });
  expect(list.getCameras().map(({ id }) => id)).toEqual(["rovaniemi-napapiiri"]);
  list.toggle(cameras.findByAddress("kilauea"));
  expect(JSON.parse(kept)).toEqual(["kilauea", "inkoo", "rovaniemi-napapiiri"]);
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

test("every chosen camera has a place, a real time zone and a secure picture", () => {
  for (const camera of CHOSEN) {
    expect(camera.id).toMatch(/^[a-z0-9-]+$/);
    expect(Math.abs(camera.latitude)).toBeLessThan(90);
    expect(Math.abs(camera.longitude)).toBeLessThanOrEqual(180);
    expect(() => new Intl.DateTimeFormat("en", { timeZone: camera.zone })).not.toThrow();
    expect(camera.fullPicture).toMatch(/^https:\/\//);
    expect(camera.smallPicture === null || camera.smallPicture.startsWith("https://")).toBe(true);
  }
});

test("every chosen camera has a full credit, and a crop of a tenth at most", () => {
  for (const { source, crop = {} } of CHOSEN) {
    expect(source.name).not.toBe("");
    expect(source.license).not.toBe("");
    expect(source.link).toMatch(/^https:\/\//);
    expect(source.licenseLink).toMatch(/^https:\/\//);
    expect((crop.top ?? 0) + (crop.bottom ?? 0)).toBeLessThanOrEqual(12);
    expect(Math.max(0, ...Object.values(crop))).toBeLessThanOrEqual(10);
  }
});

const isFinnish = ({ fullPicture }) => fullPicture.includes("digitraffic.fi");

test("a camera comes back only after the whole row, and most of the row is outside of Finland", () => {
  // As if every camera had light, because somewhere it is always night.
  const { getNextGood } = createCameras(ALL.map((camera) => ({ ...camera, isGoodAtNight: true })));
  const row = Array.from({ length: 14 }, () => getNextGood(NOON));
  expect(new Set(row.map(({ id }) => id)).size).toBe(14);
  expect(row.filter(isFinnish).length).toBeLessThanOrEqual(3);
});

test("two cameras of Finland never follow each other, by day and by night", () => {
  for (const date of [NOON, NIGHT]) {
    const { getNextGood } = createCameras(ALL);
    const row = Array.from({ length: 600 }, () => isFinnish(getNextGood(date)));
    expect(row.some((is, i) => is && row[i + 1])).toBe(false);
  }
});

test("in the dark the row has only cameras that see something, also with one source", () => {
  for (let i = 0; i < 200; i++) {
    const { getNextGood } = createCameras(CAMERAS_OF_FINLAND);
    expect(getNextGood(NIGHT).isGoodAtNight).toBe(true);
  }
});

test("a camera that was chosen before is not the next one when it shows already, or in the dark", () => {
  const dayOnly = cameras.findByAddress("yellowstone-lake");
  const alsoAtNight = cameras.findByAddress("kilauea");
  const nightThere = new Date("2026-12-25T08:00:00Z");
  expect(cameras.isStillNext(alsoAtNight, null, nightThere)).toBe(true);
  expect(cameras.isStillNext(alsoAtNight, alsoAtNight, nightThere)).toBe(false);
  expect(cameras.isStillNext(dayOnly, null, nightThere)).toBe(false);
  expect(cameras.isStillNext(dayOnly, null, new Date("2026-12-25T19:00:00Z"))).toBe(true);
});

test("one whole round of the tour goes around the world, with at most 3 cameras of one source", () => {
  const { getNextGood } = createCameras(ALL.map((camera) => ({ ...camera, isGoodAtNight: true })));
  // As long as a round is when each source gives 3 good cameras, or all it has. The last two may be of one source, and never follow
  // each other: then the next round starts.
  const counts = new Map();
  for (const { source } of ALL.filter(({ isGood }) => isGood)) {
    counts.set(source.name, Math.min(3, (counts.get(source.name) ?? 0) + 1));
  }
  const length = [...counts.values()].reduce((sum, count) => sum + count, -2);
  const row = Array.from({ length }, () => getNextGood(NOON));
  expect(row.some(({ latitude }) => latitude < -20)).toBe(true);
  expect(row.some(({ latitude }) => latitude > 60)).toBe(true);
  expect(row.some(({ longitude }) => longitude < -60)).toBe(true);
  expect(row.some(({ longitude }) => longitude > 0)).toBe(true);
  for (const { source } of row) {
    expect(row.filter((camera) => camera.source.name === source.name).length).toBeLessThanOrEqual(
      3,
    );
  }
});

test("a round that passes by empty cameras still has at most 3 of one source", () => {
  const { getNextGood, getAnotherGood } = createCameras(
    ALL.map((camera) => ({ ...camera, isGoodAtNight: true })),
  );
  const row = Array.from({ length: 15 }, (_, i) => {
    const camera = getNextGood(NOON);
    return i % 3 === 0 ? getAnotherGood(NOON) : camera;
  });
  for (const [i, { source }] of row.entries()) {
    expect(row.filter((camera) => camera.source.name === source.name).length).toBeLessThanOrEqual(
      3,
    );
    expect(source.name).not.toBe(row[i + 1]?.source.name);
  }
});

test("two chosen cameras with the same name show another view of the place", () => {
  const spots = CHOSEN.map(({ name, spot }) => `${name}, ${spot}`);
  expect(new Set(spots).size).toBe(spots.length);
});

test("random and the tour pass by a camera that may not show yet", () => {
  const lit = ALL.map((camera) => ({ ...camera, isGoodAtNight: true }));
  let mayShowAll = false;
  const hidden = lit.find(({ isGood }) => isGood);
  const { getNextGood, isStillNext, findByAddress } = createCameras(
    lit,
    (camera) => mayShowAll || camera !== hidden,
  );
  const date = new Date();
  expect(Array.from({ length: 500 }, () => getNextGood(date))).not.toContain(hidden);
  expect(findByAddress(hidden.id)).toBe(hidden);
  expect(isStillNext(hidden, null, date)).toBe(false);
  mayShowAll = true;
  expect(isStillNext(hidden, null, date)).toBe(true);
});
