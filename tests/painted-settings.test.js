// @vitest-environment jsdom
// The quality of the paintings: what the visitor picked, what the address says, and an old save that also held a camera.

import fs from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const STORAGE_KEY = "cellverse-painted";

const loadSettings = () => import("../src/painted/painted-settings.js");

beforeEach(() => vi.resetModules());

afterEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/");
});

it("keeps the picked quality for the next visit", async () => {
  const { getPickedQuality, pickQuality } = await loadSettings();
  expect(getPickedQuality()).toBe("fine");
  pickQuality("pixel");
  vi.resetModules();
  expect((await loadSettings()).getPickedQuality()).toBe("pixel");
});

it("takes the quality of the address first", async () => {
  history.replaceState(null, "", "/?quality=pixel");
  expect((await loadSettings()).getPickedQuality()).toBe("pixel");
});

it("reads an old save with a camera, and offers no camera", async () => {
  localStorage.setItem(STORAGE_KEY, '{"quality":"pixel","camera":"drift"}');
  const { getPickedQuality, pickQuality } = await loadSettings();
  expect(getPickedQuality()).toBe("pixel");
  pickQuality("fine");
  expect(localStorage.getItem(STORAGE_KEY)).toBe('{"quality":"fine"}');
  expect(fs.readFileSync("index.html", "utf8")).not.toMatch(/drift/);
});
