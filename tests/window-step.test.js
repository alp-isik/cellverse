// The button Back while "About" or the saved list is open, in a small history of a browser.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createWindowStep } from "../src/screen/window-step.js";

let steps;
let at;
let page;
// What shows behind the window.
let here;
let step;

const tell = () => page.dispatchEvent(new Event("popstate"));
const toHash = (hash) => (hash.replace("#", "") === "" ? "" : `#${hash.replace("#", "")}`);

beforeEach(() => {
  vi.useFakeTimers();
  steps = ["", "#teide"];
  at = 1;
  here = "#teide";
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal("location", {
    pathname: "/",
    search: "",
    get hash() {
      return steps[at];
    },
    set hash(hash) {
      steps = [...steps.slice(0, ++at), toHash(hash)];
      tell();
    },
    replace(hash) {
      steps[at] = toHash(hash);
      tell();
    },
  });
  vi.stubGlobal("history", {
    pushState: () => (steps = [...steps.slice(0, ++at), steps[at - 1]]),
    replaceState: (_, __, address) => (steps[at] = address.replace(/^[^#]*/, "")),
    back() {
      at -= 1;
      tell();
    },
  });
  step = createWindowStep(() => here);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("Back closes the window and stays at the camera", () => {
  step.open();
  expect(at).toBe(2);
  history.back();
  step.leave();
  vi.runAllTimers();
  expect(at).toBe(1);
  expect(location.hash).toBe("#teide");
});

test("a window that closes by its cross leaves no step behind", () => {
  step.open();
  step.leave();
  vi.runAllTimers();
  expect(at).toBe(1);
});

test("a camera that someone opens from the window takes its step, so Back leads to the place before", () => {
  step.open();
  step.leave();
  step.goTo("hilo");
  vi.runAllTimers();
  expect(steps).toEqual(["", "#teide", "#hilo"]);
  expect(at).toBe(2);

  step.goTo("");
  expect(steps).toEqual(["", "#teide", "#hilo", ""]);
});

test("a second window in the same moment uses the step of the first one", () => {
  step.open();
  step.leave();
  step.open();
  vi.runAllTimers();
  expect(at).toBe(2);
});

test("Back keeps the camera where the tour is by now", () => {
  step.open();
  here = "#hilo";
  steps[at] = here;
  history.back();
  expect(at).toBe(1);
  expect(location.hash).toBe("#hilo");
});
