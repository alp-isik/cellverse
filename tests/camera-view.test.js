// The camera view and the globe behind it. The page is only what the view asks for, and the pictures never come.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createView } from "../src/globe/view.js";

vi.mock("../src/screen/words.js", () => ({
  nameHere: () => "",
  showCameraWords() {},
  showGlobeWords() {},
  showNote() {},
  showPictureTime() {},
}));
vi.mock("../src/data/camera-pictures.js", () => {
  const waitForever = () => new Promise(() => {});
  return { getFullPicture: waitForever, getSmallPicture: waitForever, getNewPicture: waitForever };
});

const CAMERA = { id: "hanko", latitude: 59.9, longitude: 23 };
const AT_ONCE = { headMs: 0, flightMs: 0 };
const elements = {};
let flights;
let homeDistance;
let cameraView;

beforeEach(async () => {
  vi.resetModules();
  const classList = { add() {}, remove() {} };
  for (const id of ["camera", "title", "globe"]) {
    elements[id] = { children: [], dataset: {}, inert: false, focus: vi.fn() };
  }
  vi.stubGlobal("document", {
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
  };
  cameraView = createCameraView(globe, () => false);
});

afterEach(() => vi.unstubAllGlobals());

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
  document.activeElement.closest = (selector) => (selector.includes("#search-line") ? {} : null);
  cameraView.open({ ...CAMERA, id: "inkoo" }, AT_ONCE);
  expect(elements.title.focus).toHaveBeenCalledTimes(1);
});
