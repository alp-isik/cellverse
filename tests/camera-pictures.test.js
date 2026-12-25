// Loading the pictures of a camera, with a saved answer in place of its source.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const TAKEN = "Fri, 25 Dec 2026 10:00:00 GMT";
let pictures;
let asked;

beforeEach(async () => {
  vi.resetModules();
  asked = [];
  vi.stubGlobal(
    "Image",
    class {
      set src(address) {
        asked.push(address);
        setTimeout(() => (address.includes("broken") ? this.onerror() : this.onload()));
      }
    },
  );
  pictures = await import("../src/data/camera-pictures.js");
});

afterEach(() => vi.unstubAllGlobals());

function answerFetch(headers) {
  vi.stubGlobal("fetch", async () => new Response("picture", { headers }));
}

test("a picture that the page may read comes with the time it was taken", async () => {
  answerFetch({ "last-modified": TAKEN });
  const picture = await pictures.getFullPicture({ fullPicture: "https://a.example/now.jpg" });
  expect(picture.takenAtMs).toBe(Date.parse(TAKEN));
});

test("a picture without a time from a source that always gives one is an error", async () => {
  answerFetch({});
  const camera = { fullPicture: "https://a.example/now.jpg" };
  await expect(pictures.getFullPicture(camera)).rejects.toThrow("does not say when");
});

test("a picture that the page may only show has no time, and is never an old copy", async () => {
  const fullPicture = "https://a.example/now.jpg?take=1";
  const picture = await pictures.getFullPicture({ fullPicture, isImageOnly: true });
  expect(picture.takenAtMs).toBeNull();
  expect(picture.address).toMatch(/^https:\/\/a\.example\/now\.jpg\?take=1&at=\d+$/);
});

test("who asks twice loads one time", async () => {
  const camera = { fullPicture: "https://a.example/now.jpg", isImageOnly: true };
  await Promise.all([pictures.getFullPicture(camera), pictures.getFullPicture(camera)]);
  expect(asked.length).toBe(1);
});

test("a camera that is down or has no small picture says so", async () => {
  const camera = { smallPicture: null, fullPicture: "https://a.example/broken", isImageOnly: true };
  await expect(pictures.getFullPicture(camera)).rejects.toThrow("gave no picture");
  await expect(pictures.getSmallPicture(camera)).rejects.toThrow("no small picture");
});
