// The drawing of the globe, without a graphics card.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const renderer = vi.hoisted(() => ({ setPixelRatio: vi.fn(), setSize() {}, render: vi.fn() }));
vi.mock("three", async (importOriginal) => ({
  ...(await importOriginal()),
  WebGLRenderer: class {
    constructor() {
      return renderer;
    }
  },
}));

let waiting;
let page;
let screens;
let globe;

function drawNext() {
  const draws = waiting;
  waiting = [];
  draws.forEach((draw) => draw(0));
}

beforeEach(async () => {
  waiting = [];
  renderer.render.mockClear();
  vi.stubGlobal("innerWidth", 1440);
  vi.stubGlobal("innerHeight", 900);
  vi.stubGlobal("devicePixelRatio", 1);
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  screens = [];
  vi.stubGlobal("matchMedia", (question) => {
    screens.push(Object.assign(new EventTarget(), { question }));
    return screens.at(-1);
  });
  vi.stubGlobal("reportError", vi.fn());
  vi.stubGlobal("requestAnimationFrame", (draw) => waiting.push(draw));
  const { createGlobe } = await import("../src/globe/globe.js");
  globe = createGlobe({ addEventListener() {} }, { latitude: 20, longitude: 0 });
});

afterEach(() => vi.unstubAllGlobals());

test("an error in one part is reported, and the globe goes on with all the other parts", () => {
  const error = new Error("a part broke");
  const others = vi.fn(() => true);
  globe.onFrame(() => {
    throw error;
  });
  globe.onFrame(others);
  drawNext();
  drawNext();
  expect(others).toHaveBeenCalledTimes(2);
  expect(renderer.render).toHaveBeenCalledTimes(2);
  expect(reportError).toHaveBeenCalledWith(error);
});

test("a globe that stands still draws once for each question", () => {
  drawNext();
  drawNext();
  globe.requestDraw();
  globe.requestDraw();
  drawNext();
  expect(renderer.render).toHaveBeenCalledTimes(2);
});

test("a zoom of the page and another screen change the pixels, at most 2 for each", () => {
  expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(1);
  vi.stubGlobal("devicePixelRatio", 1.5);
  page.dispatchEvent(new Event("resize"));
  expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(1.5);

  // A window that keeps its size gets no resize.
  for (const [ratio, drawn] of [
    [3, 2],
    [1.25, 1.25],
  ]) {
    vi.stubGlobal("devicePixelRatio", ratio);
    screens.at(-1).dispatchEvent(new Event("change"));
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(drawn);
    expect(screens.at(-1).question).toBe(`(resolution: ${ratio}dppx)`);
  }
});
