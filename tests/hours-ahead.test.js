// @vitest-environment jsdom
// "10 hours ahead of you" in the title.

import { beforeEach, expect, it, vi } from "vitest";

let getHoursAheadText;

beforeEach(async () => {
  vi.resetModules();
  document.body.innerHTML = '<div id="title-extra"></div>';
  ({ getHoursAheadText } = await import("../src/ui/hours-ahead.js"));
});

it.each([
  [600, "10 hours ahead of you"],
  [60, "1 hour ahead of you"],
  [-60, "1 hour behind you"],
  [-570, "9½ hours behind you"],
  [90, "1½ hours ahead of you"],
  [285, "4¾ hours ahead of you"],
  [30, "30 minutes ahead of you"],
  [0, ""],
])("writes %i minutes as %j", (minutes, text) => {
  expect(getHoursAheadText(minutes)).toBe(text);
});

// The device of the tests is in UTC or in Oslo, and both are never on the clock of Kathmandu (UTC+5:45).
it("shows the clock of the place, and nothing at the own place", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-23T11:00:00Z") });
  const { setShownTimeZone } = await import("../src/core/time.js");
  const note = document.getElementById("hours-ahead");
  vi.advanceTimersByTime(300);
  expect(note.hidden).toBe(true);
  setShownTimeZone("Asia/Kathmandu");
  vi.useRealTimers();
  await vi.waitFor(() => expect(note.hidden).toBe(false));
  expect(note.textContent).toMatch(/^[45]¾ hours ahead of you$/);
});
