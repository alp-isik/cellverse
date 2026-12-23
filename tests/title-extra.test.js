// @vitest-environment jsdom
// The one extra line of the title: which of its parts shows.

import { afterEach, beforeEach, expect, it, vi } from "vitest";

let addTitlePart;

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="title-extra"></div>';
  ({ addTitlePart } = await import("../src/ui/title-extra.js"));
});

afterEach(() => {
  vi.useRealTimers();
  history.replaceState(null, "", "/");
});

function addPart(order) {
  const part = { order, element: document.createElement("span"), isOn: false };
  addTitlePart({ ...part, isWanted: () => part.isOn });
  return part;
}

it("shows only the part with the lowest order that has something to say", () => {
  const [last, first] = [addPart(2), addPart(1)];
  const readShown = () => {
    vi.advanceTimersByTime(300);
    return [first, last].map(({ element }) => !element.hidden);
  };
  expect(readShown()).toEqual([false, false]);
  last.isOn = true;
  expect(readShown()).toEqual([false, true]);
  first.isOn = true;
  expect(readShown()).toEqual([true, false]);
  first.isOn = false;
  expect(readShown()).toEqual([false, true]);
});

it("shows none with ?menu=off, for the pictures", () => {
  history.replaceState(null, "", "/?menu=off");
  const part = addPart(1);
  part.isOn = true;
  vi.advanceTimersByTime(300);
  expect(part.element.hidden).toBe(true);
});
