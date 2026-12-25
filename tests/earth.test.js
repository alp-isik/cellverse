// The maps of the Earth, when one of them does not come. Without a graphics card.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createEarth } from "../src/globe/earth/earth.js";

const sharp = vi.hoisted(() => ({ start: vi.fn(), loadTone: null }));
vi.mock("../src/globe/earth/sharp-ground.js", () => ({
  createSharpGround(_, __, loadTone) {
    sharp.loadTone = loadTone;
    return sharp;
  },
}));

let asked;

const globe = {
  renderer: { capabilities: { getMaxAnisotropy: () => 1 } },
  scene: { add() {} },
  requestDraw() {},
};

beforeEach(() => {
  sharp.start.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("createImageBitmap", async () => ({}));
  asked = [];
  vi.stubGlobal("fetch", async (address) => {
    asked.push(address);
    return address.includes("tone") ? new Response("", { status: 404 }) : new Response("map");
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("without the map of the tones the land still gets sharp, in its own tone", async () => {
  const earth = createEarth(globe);
  await earth.showFine();
  expect(sharp.start).toHaveBeenCalled();
  await sharp.loadTone();
  expect([...earth.uniforms.uTone.value.image.data]).toEqual([128, 128, 128, 255]);
});

test("the first look does not load the map of the tones", async () => {
  await createEarth(globe).showFine();
  expect(asked).toHaveLength(3);
  expect(asked.join()).not.toContain("tone");
});
