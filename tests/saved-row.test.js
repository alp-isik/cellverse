// The picture of a saved camera shows the part that the camera shows in the window, in every browser.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("../src/data/camera-pictures.js", () => ({
  getTilePicture: async () => ({ address: "blob:picture" }),
}));

let made;
let createSavedRow;

function makeElement(tag) {
  const element = Object.assign(new EventTarget(), {
    tag,
    children: [],
    style: {},
    classList: { toggle() {} },
    append: (...more) => element.children.push(...more),
    drawImage: vi.fn(),
    getContext: () => element,
  });
  made.push(element);
  return element;
}

beforeEach(async () => {
  made = [];
  vi.stubGlobal("addEventListener", () => {});
  ({ createSavedRow } = await import("../src/saved/saved-row.js"));
  vi.stubGlobal("document", { createElement: makeElement });
  vi.stubGlobal("Image", function Image() {
    return Object.assign(makeElement("img"), {
      naturalWidth: 2880,
      naturalHeight: 300,
      decode: async () => {},
    });
  });
});

afterEach(() => vi.unstubAllGlobals());

const getTile = () => made.find(({ className }) => className === "saved-picture");
const camera = { id: "buoy", name: "Buoy", zone: "UTC" };
const load = (more) => createSavedRow({ ...camera, ...more }, {}).loadPicture();

test("a buoy with six views in one picture shows its own view", async () => {
  await load({ crop: { top: 10, left: 50, right: 25 } });
  const [picture] = getTile().children;
  expect([picture.tag, picture.width, picture.height]).toEqual(["canvas", 720, 270]);
  expect(picture.drawImage.mock.calls[0].slice(1)).toEqual([-1440, -30]);
});

test("a picture without a crop stays as it is", async () => {
  await load({});
  expect(getTile().children.map(({ tag }) => tag)).toEqual(["img"]);
});
