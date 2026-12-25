// The player of an open stream, with a video that does only what the test says.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createOpenVideo } from "../src/cameras/open-video.js";

const ADDRESS = "https://a.example/list.m3u8";
let video;
let page;

class FakeVideo extends EventTarget {
  currentTime = 0;
  pause = vi.fn();
  load = vi.fn();
  play = vi.fn(async () => {});
  removeAttribute(name) {
    delete this[name];
  }
  moveTo(time) {
    this.currentTime = time;
    this.dispatchEvent(new Event("timeupdate"));
  }
}

function setHidden(isHidden) {
  page.hidden = isHidden;
  page.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  video = new FakeVideo();
  page = Object.assign(new EventTarget(), {
    hidden: false,
    createElement: (name) => (name === "video" ? video : {}),
  });
  vi.stubGlobal("document", page);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("plays by itself without sound, and has started when its time moves on", async () => {
  const onStart = vi.fn();
  createOpenVideo(ADDRESS, () => {}).started.then(onStart);
  expect(video).toMatchObject({ src: ADDRESS, muted: true, playsInline: true });
  expect(video.controls).toBeUndefined();
  expect(video.play).toHaveBeenCalled();
  video.moveTo(0);
  await Promise.resolve();
  expect(onStart).not.toHaveBeenCalled();
  video.moveTo(0.2);
  await Promise.resolve();
  expect(onStart).toHaveBeenCalled();
});

test("gives up after 8 seconds without a picture, and loads nothing more", async () => {
  const onFail = vi.fn();
  createOpenVideo(ADDRESS, () => {}).started.catch(onFail);
  await vi.advanceTimersByTimeAsync(7_900);
  expect(onFail).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(200);
  expect(onFail).toHaveBeenCalled();
  expect(video.src).toBeUndefined();
});

test("tells when a video that played stands still for 8 seconds", () => {
  const onEnd = vi.fn();
  createOpenVideo(ADDRESS, onEnd);
  for (const time of [0, 1, 2]) {
    video.moveTo(time);
    vi.advanceTimersByTime(5_000);
  }
  expect(onEnd).not.toHaveBeenCalled();
  vi.advanceTimersByTime(3_000);
  expect(onEnd).toHaveBeenCalledTimes(1);
});

test("loads nothing while the tab is hidden, and starts again at now", () => {
  const onEnd = vi.fn();
  createOpenVideo(ADDRESS, onEnd);
  video.moveTo(0);
  video.moveTo(1);
  setHidden(true);
  expect(video.src).toBeUndefined();
  vi.advanceTimersByTime(60_000);
  expect(onEnd).not.toHaveBeenCalled();
  setHidden(false);
  expect(video.src).toBe(ADDRESS);
});

test("a stopped one stays stopped when the tab comes back", () => {
  createOpenVideo(ADDRESS, () => {}).stop();
  vi.advanceTimersByTime(0);
  setHidden(true);
  setHidden(false);
  expect(video.pause).toHaveBeenCalled();
  expect(video.src).toBeUndefined();
});
