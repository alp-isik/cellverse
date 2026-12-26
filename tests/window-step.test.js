// The button Back while "About", the saved list, the search or the filter is open, in a small history of a browser.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createWindowStep } from "../src/screen/window-step.js";

let steps;
let at;
let page;
// What shows behind the window.
let here;
let step;
let openWindows;

// As a window does it: it tells the step when it opens and when it closes, and Back calls its close().
function makeWindow(name) {
  const close = () => {
    if (openWindows.delete(name)) {
      step.leave(close);
    }
  };
  return {
    close,
    open() {
      openWindows.add(name);
      step.open(close);
    },
  };
}
let about;
let search;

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
    // The browser arrives a moment later.
    go: (by) =>
      setTimeout(() => {
        at += by;
        tell();
      }, 5),
  });
  openWindows = new Set();
  about = makeWindow("about");
  search = makeWindow("search");
  step = createWindowStep(() => here);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("Back closes the window and stays at the camera", () => {
  about.open();
  expect(at).toBe(2);
  history.back();
  expect(openWindows.size).toBe(0);
  vi.runAllTimers();
  expect(at).toBe(1);
  expect(location.hash).toBe("#teide");
});

test("a window that closes by its cross leaves no step behind", () => {
  about.open();
  about.close();
  vi.runAllTimers();
  expect(at).toBe(1);
});

test("a camera that someone opens from the window takes its step, so Back leads to the place before", () => {
  about.open();
  about.close();
  step.goTo("hilo");
  vi.runAllTimers();
  expect(steps).toEqual(["", "#teide", "#hilo"]);
  expect(at).toBe(2);

  step.goTo("");
  expect(steps).toEqual(["", "#teide", "#hilo", ""]);
});

test("a second window in the same moment uses the step of the first one", () => {
  about.open();
  about.close();
  search.open();
  vi.runAllTimers();
  expect(at).toBe(2);
});

test("Back keeps the camera where the tour is by now", () => {
  about.open();
  here = "#hilo";
  steps[at] = here;
  history.back();
  expect(at).toBe(1);
  expect(location.hash).toBe("#hilo");
});

describe("two at the same time", () => {
  beforeEach(() => {
    about.open();
    search.open();
    expect(at).toBe(3);
  });

  test("Back closes the last one, and the next Back the first one", () => {
    history.back();
    vi.runAllTimers();
    expect([...openWindows]).toEqual(["about"]);
    expect(at).toBe(2);
    history.back();
    vi.runAllTimers();
    expect(openWindows.size).toBe(0);
    expect(at).toBe(1);
  });

  test("one that closes in another way takes only its own step, and the other one stays", () => {
    search.close();
    vi.runAllTimers();
    expect([...openWindows]).toEqual(["about"]);
    expect(at).toBe(2);
  });

  test("both that close in the same moment leave no step behind", () => {
    search.close();
    about.close();
    vi.runAllTimers();
    expect(at).toBe(1);
  });

  test("a camera that opens from one takes the place of both", () => {
    search.close();
    step.goTo("hilo");
    vi.runAllTimers();
    expect(steps.slice(0, at + 1)).toEqual(["", "#teide", "#hilo"]);
    expect(openWindows.size).toBe(0);
  });
});

test("one that opens while the browser still goes back gets its step", () => {
  about.open();
  about.close();
  vi.advanceTimersByTime(1);
  search.open();
  vi.runAllTimers();
  expect([...openWindows]).toEqual(["search"]);
  expect(at).toBe(2);
});

test("a camera that shows already gets no second step", () => {
  search.open();
  search.close();
  step.goTo("teide");
  vi.runAllTimers();
  expect(at).toBe(1);
  expect(location.hash).toBe("#teide");
});

test("an address that was given up while the search was open does not come back", () => {
  here = "";
  steps[at] = "#road-norway-oslo";
  search.open();
  steps[at] = "";
  search.close();
  vi.runAllTimers();
  expect(at).toBe(1);
  expect(location.hash).toBe("");
});

test("an address that was given up in an open window does not come back with the button Back", () => {
  here = "";
  steps[at] = "#road-norway-oslo";
  about.open();
  step.forgetAddress();
  expect(location.hash).toBe("");
  history.back();
  expect(openWindows.size).toBe(0);
  expect(location.hash).toBe("");
});
