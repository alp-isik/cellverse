// The next camera of random and the tour: which one shows when pictures are empty. The pictures come only from here.
import { beforeEach, expect, test, vi } from "vitest";
import { createCameras } from "../src/cameras/cameras.js";

const pictures = vi.hoisted(() => ({ getFullPicture: vi.fn(), getSmallPicture: vi.fn() }));
const judge = vi.hoisted(() => ({ isEmptyPicture: vi.fn() }));
vi.mock("../src/data/camera-pictures.js", () => pictures);
vi.mock("../src/data/empty-picture.js", () => judge);
const { createNextCamera } = await import("../src/cameras/next-camera.js");

const SOURCES = Array.from({ length: 5 }, (_, i) => ({ name: `source ${i}` }));
const ALL = Array.from({ length: 40 }, (_, i) => ({
  id: `camera-${i}`,
  latitude: 0,
  longitude: 0,
  source: SOURCES[i % SOURCES.length],
  isGood: true,
  isGoodAtNight: true,
}));

let here;
let isEmpty;
const settle = () => new Promise((resolve) => setImmediate(resolve));

function create(all = ALL) {
  const cameras = createCameras(all);
  return createNextCamera({ getCameras: () => cameras, getHere: () => here });
}

// What the visitor sees after a press, when the pictures had time to come.
async function press(next, isTour) {
  next.take((camera) => (here = camera), isTour);
  await settle();
  return here;
}

// The same mix of the cameras each time. By chance 6 empty ones can follow each other, and then the last one shows, as it should.
function mixTheSame(start = 1) {
  let number = start;
  vi.spyOn(Math, "random").mockImplementation(() => {
    number = (number * 16807) % 2147483647;
    return number / 2147483647;
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  here = null;
  isEmpty = () => false;
  pictures.getSmallPicture.mockImplementation(async (camera) => camera);
  pictures.getFullPicture.mockImplementation(async (camera) => camera);
  judge.isEmptyPicture.mockImplementation(async (camera) => isEmpty(camera));
});

const isOdd = ({ id }) => Number(id.split("-")[1]) % 2 === 1;

test("a camera with an empty picture is passed by, and each picture is asked once", async () => {
  mixTheSame();
  isEmpty = isOdd;
  const next = create();
  next.prepare();
  await settle();
  const seen = [];
  for (let i = 0; i < 6; i++) {
    seen.push(await press(next));
  }
  expect(seen.some(isOdd)).toBe(false);
  expect(pictures.getSmallPicture.mock.calls.length).toBe(judge.isEmptyPicture.mock.calls.length);
  expect(pictures.getFullPicture).not.toHaveBeenCalled();
});

test("a full picture that is empty is passed by too, when there is no small one", async () => {
  mixTheSame();
  isEmpty = isOdd;
  pictures.getSmallPicture.mockRejectedValue(new Error("This camera has no small picture"));
  const next = create();
  next.prepare();
  next.loadFully();
  await settle();
  expect(isOdd(await press(next))).toBe(false);
});

test("a source that does not let the page read its pictures stays in", async () => {
  isEmpty = () => true;
  const next = create(ALL.map((camera) => ({ ...camera, isImageOnly: true })));
  next.prepare();
  await settle();
  expect(pictures.getSmallPicture).toHaveBeenCalledTimes(1);
  expect(judge.isEmptyPicture).not.toHaveBeenCalled();
});

test("after 5 empty ones in a row the next one shows as it is, and nobody else is asked", async () => {
  isEmpty = () => true;
  const next = create();
  next.prepare();
  await settle();
  expect(pictures.getSmallPicture).toHaveBeenCalledTimes(6);
  const [last] = pictures.getSmallPicture.mock.lastCall;
  expect(await press(next)).toBe(last);
});

test("who presses before the picture was judged goes on at once", () => {
  pictures.getSmallPicture.mockReturnValue(new Promise(() => {}));
  const next = create();
  next.prepare();
  const show = vi.fn();
  next.take(show);
  expect(show).toHaveBeenCalledTimes(1);
});

test("a camera that is down stays the next one", async () => {
  pictures.getSmallPicture.mockRejectedValue(new Error("down"));
  const next = create();
  next.prepare();
  await settle();
  expect(pictures.getSmallPicture).toHaveBeenCalledTimes(1);
});

test("the tour loads the full picture only of a camera that shows something", async () => {
  mixTheSame();
  isEmpty = isOdd;
  const next = create();
  for (let i = 0; i < 8; i++) {
    await press(next, true);
  }
  expect(pictures.getFullPicture).toHaveBeenCalled();
  expect(pictures.getFullPicture.mock.calls.some(([camera]) => isOdd(camera))).toBe(false);
});

test("the next one comes from another source than the one on the screen, also after empty ones", async () => {
  isEmpty = ({ id }) => Number(id.split("-")[1]) % 3 === 0;
  const next = create();
  next.prepare();
  await settle();
  let before = null;
  for (let i = 0; i < 300; i++) {
    const { source } = await press(next);
    expect(source).not.toBe(before);
    before = source;
  }
});

test("a camera is passed by when its source says that it is down, but not when a line drops", async () => {
  mixTheSame(3);
  for (const isDown of [true, false]) {
    pictures.getFullPicture.mockImplementation(async (camera) => {
      if (isOdd(camera)) {
        throw Object.assign(new Error("no picture"), { isDown });
      }
      return camera;
    });
    const next = create();
    await press(next, true);
    let shown = 0;
    for (let i = 0; i < 60; i++) {
      shown += isOdd(await press(next, true)) ? 1 : 0;
    }
    expect(shown > 0).toBe(!isDown);
  }
});
