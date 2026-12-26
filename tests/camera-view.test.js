// The camera view and the globe behind it. The page is only what the view asks for, and the pictures come only when a test says so.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createView } from "../src/globe/view.js";

const words = vi.hoisted(() => ({
  nameHere: () => "",
  showCameraWords() {},
  showGlobeWords() {},
  showNote: vi.fn(),
  showPictureTime: vi.fn(),
}));
const pictureLink = vi.hoisted(() => ({ showPictureLink: vi.fn() }));
const video = vi.hoisted(() => ({
  canPlayStreams: vi.fn(),
  createOpenVideo: vi.fn(),
  getStill: () => "still.jpg",
}));
const pictures = vi.hoisted(() => ({
  getFullPicture: vi.fn(),
  getSmallPicture: vi.fn(),
  getNewPicture: vi.fn(),
}));
vi.mock("../src/screen/words.js", () => words);
vi.mock("../src/screen/picture-link.js", () => pictureLink);
vi.mock("../src/data/camera-pictures.js", () => pictures);
vi.mock("../src/cameras/open-video.js", () => video);

const CAMERA = { id: "hanko", latitude: 59.9, longitude: 23 };
const AT_ONCE = { headMs: 0, flightMs: 0 };
const elements = {};
// The frames around the pictures, in the order in which they were made.
let frames;
// What the page does when the browser is online again.
let onlineParts;
const comeOnline = () => onlineParts.forEach((run) => run());
let flights;
let homeDistance;
let cameraView;
let films;
let isCalm;

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  Object.values(pictures).forEach((ask) => ask.mockReturnValue(new Promise(() => {})));
  const classList = { add() {}, remove() {} };
  for (const id of ["camera", "camera-room", "title", "globe"]) {
    elements[id] = {
      children: [],
      dataset: {},
      classList: { toggle: vi.fn(), remove: vi.fn() },
      inert: false,
      focus: vi.fn(),
      append: vi.fn(),
    };
  }
  elements["camera-room"].parentElement = {
    classList: { toggle() {}, add() {}, remove() {} },
    style: {},
  };
  elements["camera-room"].style = {};
  onlineParts = [];
  vi.stubGlobal("addEventListener", (type, run) => type === "online" && onlineParts.push(run));
  frames = [];
  isCalm = false;
  vi.stubGlobal("document", {
    createElement() {
      const frame = {
        style: { setProperty: vi.fn() },
        classList: { toggle() {} },
        append: vi.fn(),
        prepend() {},
      };
      frames.push(frame);
      return frame;
    },
    getElementById: (id) => elements[id],
    body: { classList },
    activeElement: { closest: () => null },
  });
  flights = createView({ latitude: 0, longitude: 0, distance: 5 });
  homeDistance = 5;
  flights.setFarthest(homeDistance);
  const { createCameraView } = await import("../src/cameras/camera-view.js");
  const globe = {
    view: flights.view,
    flyTo: flights.flyTo,
    getHomeDistance: () => homeDistance,
    getPoint: () => ({ x: 720, y: 450 }),
    onFrame() {},
    requestDraw() {},
  };
  films = { show: vi.fn(), hide: vi.fn(), isWaiting: () => false, isPlaying: vi.fn() };
  cameraView = createCameraView(globe, () => isCalm, films);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// Runs the flight to its end.
async function arrive() {
  flights.step(0);
  flights.step(10000);
  await Promise.resolve();
  await Promise.resolve();
}

test("a click on the picture is not for the globe behind it", () => {
  cameraView.open(CAMERA, AT_ONCE);
  expect(elements.globe.inert).toBe(true);
  cameraView.close();
  expect(elements.globe.inert).toBe(false);
});

test("who saw the whole Earth sees it whole again, also after the phone was turned", async () => {
  cameraView.open(CAMERA, AT_ONCE);
  homeDistance = 9;
  flights.setFarthest(homeDistance);
  cameraView.close();
  await arrive();
  expect(flights.view.distance).toBe(9);
});

test("who was near comes back as near, also after Back and Forward in one go", async () => {
  flights.moveTo({ distance: 3 });
  cameraView.open(CAMERA, AT_ONCE);
  cameraView.close();
  flights.step(0);
  flights.step(200);
  cameraView.open(CAMERA, AT_ONCE);
  cameraView.close();
  await arrive();
  expect(flights.view.distance).toBe(3);
});

test("the title takes the focus, but not from someone who types in the search", () => {
  cameraView.open(CAMERA, AT_ONCE);
  expect(elements.title.focus).toHaveBeenCalledTimes(1);
  document.activeElement.closest = (selector) => (selector.includes("#controls") ? {} : null);
  cameraView.open({ ...CAMERA, id: "inkoo" }, AT_ONCE);
  expect(elements.title.focus).toHaveBeenCalledTimes(1);
});

// A picture that is ready at once.
class ReadyImage {
  naturalWidth = 1280;
  naturalHeight = 720;
  style = { setProperty() {} };
  classList = { toggle() {} };
  decode = async () => {};
}

test("the globe takes a press again when a camera is late or sends no picture, until a picture covers it", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  let fail;
  pictures.getFullPicture.mockReturnValue(new Promise((_, reject) => (fail = reject)));
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(2_000);
  expect(elements.globe.inert).toBe(false);
  fail(new Error("down"));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(elements.globe.inert).toBe(false);

  pictures.getNewPicture.mockResolvedValue({ address: "new.jpg", loadedAtMs: Date.now() });
  await cameraView.renew();
  expect(elements.globe.inert).toBe(true);
});

test("a press on the globe leaves a camera without a picture, and the globe stays where the visitor moves it", async () => {
  cameraView.open(CAMERA, AT_ONCE);
  expect(cameraView.leaveForGlobe()).toBe(false);
  elements.globe.inert = false;
  flights.moveTo({ distance: 2 });
  expect(cameraView.leaveForGlobe()).toBe(true);
  expect(cameraView.getCamera()).toBe(null);
  await arrive();
  expect(flights.view.distance).toBe(2);
});

test("a camera that failed is asked again after a minute, and its picture then shows", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  pictures.getFullPicture.mockRejectedValue(new Error("down"));
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(59_000);
  await cameraView.renew();
  expect(words.showNote).toHaveBeenLastCalledWith(expect.stringContaining("No picture right now"));
  expect(pictures.getNewPicture).not.toHaveBeenCalled();

  pictures.getNewPicture.mockRejectedValueOnce(new Error("still down"));
  await vi.advanceTimersByTimeAsync(1_000);
  await cameraView.renew();
  expect(elements["camera-room"].append).not.toHaveBeenCalled();
  await cameraView.renew();
  expect(pictures.getNewPicture).toHaveBeenCalledTimes(1);

  const picture = { address: "blob:new", takenAtMs: Date.now(), loadedAtMs: Date.now() };
  pictures.getNewPicture.mockResolvedValueOnce(picture);
  await vi.advanceTimersByTimeAsync(60_000);
  await cameraView.renew();
  expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);
  expect(words.showPictureTime).toHaveBeenLastCalledWith(picture);
  expect(words.showNote).toHaveBeenLastCalledWith("");
});

test("when no newer picture comes the old one stays, and is asked again after a minute or when the line is back", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  const now = () => ({ address: "a.jpg", takenAtMs: Date.now(), loadedAtMs: Date.now() });
  pictures.getFullPicture.mockResolvedValue(now());
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(11 * 60_000);
  pictures.getNewPicture.mockRejectedValue(new Error("no line"));
  await cameraView.renew();
  await vi.advanceTimersByTimeAsync(59_000);
  await cameraView.renew();
  expect(pictures.getNewPicture).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1_000);
  await cameraView.renew();
  expect(pictures.getNewPicture).toHaveBeenCalledTimes(2);
  expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);

  comeOnline();
  const newer = now();
  pictures.getNewPicture.mockResolvedValue(newer);
  await cameraView.renew();
  expect(words.showPictureTime).toHaveBeenLastCalledWith(newer);
});

test("a camera that is still on its way is not asked twice", async () => {
  vi.useFakeTimers();
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(600_000);
  await cameraView.renew();
  expect(pictures.getNewPicture).not.toHaveBeenCalled();
});

test("a camera with a new picture every 30 minutes in the dark is asked again only after 30 minutes", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-25T20:00:00Z") });
  vi.stubGlobal("Image", ReadyImage);
  pictures.getFullPicture.mockResolvedValue({
    address: "https://a.example/now.jpg",
    takenAtMs: null,
    loadedAtMs: Date.now(),
  });
  cameraView.open({ ...CAMERA, everyMinutes: { day: 10, night: 30 } }, AT_ONCE);
  await vi.advanceTimersByTimeAsync(29 * 60_000);
  await cameraView.renew();
  expect(pictures.getNewPicture).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(60_000);
  cameraView.renew();
  expect(pictures.getNewPicture).toHaveBeenCalledTimes(1);
});

test("from camera to camera the globe never shows and takes no press, also when the next one is down", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  const IN_PLACE = { ...AT_ONCE, isInPlace: true };
  const { toggle, remove } = elements.camera.classList;
  const old = { classList: { add: vi.fn() }, remove: vi.fn() };
  elements["camera-room"].children = [old];
  pictures.getFullPicture.mockRejectedValue(new Error("down"));
  cameraView.open(CAMERA, IN_PLACE);
  expect(toggle).toHaveBeenLastCalledWith("hides-globe", true);
  // The picture before stays until the next one is there, or does not come.
  expect(old.remove).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(3_000);
  expect(old.remove).toHaveBeenCalled();
  expect(elements.globe.inert).toBe(true);
  expect(words.showNote).toHaveBeenLastCalledWith(expect.stringContaining("No picture right now"));

  // The walk goes on with the next press.
  pictures.getFullPicture.mockResolvedValue({ address: "b.jpg", takenAtMs: 0, loadedAtMs: 0 });
  cameraView.open({ ...CAMERA, id: "ekenas" }, IN_PLACE);
  await vi.advanceTimersByTimeAsync(1_000);
  expect(elements.camera.dataset.shows).toBe("full");
  cameraView.close();
  expect(remove).toHaveBeenCalledWith("hides-globe");
  expect(elements.globe.inert).toBe(false);
});

test("the link over a picture comes with the picture, and goes with it", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  pictures.getFullPicture.mockResolvedValue({ address: "a.jpg", takenAtMs: 0, loadedAtMs: 0 });
  const camera = { ...CAMERA, page: "https://a.example/hanko/" };
  cameraView.open(camera, AT_ONCE);
  expect(pictureLink.showPictureLink).toHaveBeenLastCalledWith(null);
  await vi.advanceTimersByTimeAsync(1_000);
  expect(pictureLink.showPictureLink).toHaveBeenLastCalledWith(camera, 1280 / 720);
  cameraView.close();
  expect(pictureLink.showPictureLink).toHaveBeenLastCalledWith(null);
});

test("the middle of a picture shows when its camera names no best part", async () => {
  const shown = async (camera) => {
    vi.stubGlobal("Image", ReadyImage);
    frames = [];
    const picture = { address: "blob:one", takenAtMs: null, loadedAtMs: Date.now() };
    pictures.getFullPicture.mockResolvedValue(picture);
    cameraView.open(camera, AT_ONCE);
    await vi.waitFor(() => expect(frames).toHaveLength(1));
    return Object.fromEntries(frames[0].style.setProperty.mock.calls)["--focus"];
  };
  expect(await shown(CAMERA)).toBe(0.5);
  expect(await shown({ ...CAMERA, focus: 0 })).toBe(0);
});

describe("a camera with an open video", () => {
  const LIVE = { ...CAMERA, video: "https://a.example/list.m3u8" };
  const STILL = { address: "a.jpg", takenAtMs: 0, loadedAtMs: 0 };
  const element = { videoWidth: 896, videoHeight: 504, classList: { toggle() {} } };
  // What the frame on the screen holds, the newest last.
  const getContents = () => frames.map((frame) => frame.append.mock.calls[0][0]);
  let start;
  let fail;
  let stop;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("Image", ReadyImage);
    pictures.getFullPicture.mockResolvedValue(STILL);
    video.canPlayStreams.mockReturnValue(true);
    stop = vi.fn();
    const started = new Promise((resolve, reject) => {
      start = resolve;
      fail = reject;
    });
    video.createOpenVideo.mockReturnValue({ element, started, stop });
  });

  test("shows its picture first, then the video, and is never asked for a newer picture", async () => {
    cameraView.open(LIVE, AT_ONCE);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(elements.camera.dataset.shows).toBe("small");
    expect(cameraView.isWaiting()).toBe(true);
    start();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(getContents().at(-1)).toBe(element);
    expect(cameraView.isWaiting()).toBe(false);
    expect(words.showPictureTime).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    await cameraView.renew();
    expect(pictures.getNewPicture).not.toHaveBeenCalled();
  });

  test("shows its picture with its time when the video does not start", async () => {
    cameraView.open(LIVE, AT_ONCE);
    fail(new Error("no stream"));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(elements.camera.dataset.shows).toBe("full");
    expect(getContents()).not.toContain(element);
    expect(words.showPictureTime).toHaveBeenCalledWith(STILL);
  });

  test("gets a new picture when the video stops by itself", async () => {
    cameraView.open(LIVE, AT_ONCE);
    start();
    await vi.advanceTimersByTimeAsync(1_000);
    const [, tellEnd] = video.createOpenVideo.mock.calls[0];
    tellEnd();
    pictures.getNewPicture.mockResolvedValue(STILL);
    await cameraView.renew();
    expect(getContents().at(-1)).toBeInstanceOf(ReadyImage);
    expect(words.showPictureTime).toHaveBeenCalledWith(STILL);
  });

  test("stops the video when it closes, also before it started", () => {
    cameraView.open(LIVE, AT_ONCE);
    cameraView.close();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  test("shows only its picture with reduced motion, and in a browser that plays no streams", async () => {
    isCalm = true;
    cameraView.open(LIVE, AT_ONCE);
    isCalm = false;
    video.canPlayStreams.mockReturnValue(false);
    cameraView.open({ ...LIVE, id: "inkoo" }, AT_ONCE);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(video.createOpenVideo).not.toHaveBeenCalled();
    expect(elements.camera.dataset.shows).toBe("full");
  });
});

test("a live video that did not play starts again with the network, and one that plays goes on", async () => {
  vi.useFakeTimers();
  cameraView.open({ ...CAMERA, youtube: "x" }, AT_ONCE);
  await vi.advanceTimersByTimeAsync(10);
  expect(films.show).toHaveBeenCalledTimes(1);
  comeOnline();
  await vi.advanceTimersByTimeAsync(10);
  expect(films.show).toHaveBeenCalledTimes(2);
  films.isPlaying.mockReturnValue(true);
  comeOnline();
  await vi.advanceTimersByTimeAsync(10);
  expect(films.show).toHaveBeenCalledTimes(2);
});
