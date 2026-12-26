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

test("a picture keeps its address until the next one is there, longer in the dark, so the source sends it once", async () => {
  vi.useFakeTimers();
  const camera = {
    fullPicture: "https://a.example/now.jpg",
    isImageOnly: true,
    latitude: 47,
    longitude: 11,
    everyMinutes: { day: 10, night: 30 },
  };
  const ask = async (time) => {
    vi.setSystemTime(new Date(`2026-12-25T${time}Z`));
    const picture = pictures.getNewPicture(camera);
    await vi.advanceTimersByTimeAsync(10);
    return (await picture).address;
  };
  const atNoon = await ask("11:06:00");
  expect(await ask("11:14:00")).toBe(atNoon);
  expect(await ask("11:16:00")).not.toBe(atNoon);
  const atNight = await ask("20:06:00");
  expect(await ask("20:34:00")).toBe(atNight);
  expect(await ask("20:36:00")).not.toBe(atNight);
  vi.useRealTimers();
});

test("a camera with a new address for each picture shows the first one that its page names", async () => {
  const answers = {
    "https://a.example/list/page.php?VC=1": 'x="../camera/1/1202.jpg"; y="../camera/1/1200.jpg";',
    "https://a.example/camera/1/1202.jpg": "picture",
  };
  vi.stubGlobal(
    "fetch",
    async (address) => new Response(answers[address], { headers: { "last-modified": TAKEN } }),
  );
  const camera = { fullPicture: "https://a.example/list/page.php?VC=1", isNamedInPage: true };
  const picture = await pictures.getFullPicture(camera);
  expect(picture.takenAtMs).toBe(Date.parse(TAKEN));
});

test("a camera in a list with the pictures of many cameras shows its own one", async () => {
  // As the list of Singapore says it.
  const list = JSON.stringify({
    cameras: [
      { image: "https://b.example/2026/12/first.jpg", camera_id: "2701" },
      { image: "https://b.example/2026/12/second.jpg", camera_id: "2702" },
    ],
  });
  vi.stubGlobal("fetch", async () => new Response(list));
  const camera = {
    fullPicture: "https://a.example/images#2702",
    isNamedInPage: true,
    nameInPage: '"camera_id":"2702"',
    isImageOnly: true,
  };
  const picture = await pictures.getFullPicture(camera);
  expect(picture.address).toMatch(/^https:\/\/b\.example\/2026\/12\/second\.jpg\?at=\d+$/);
  const gone = {
    ...camera,
    fullPicture: "https://a.example/images#9",
    nameInPage: '"camera_id":"9"',
  };
  await expect(pictures.getFullPicture(gone)).rejects.toThrow("names no picture");
});

test("a page that names no picture is an error", async () => {
  answerFetch({});
  const camera = { fullPicture: "https://a.example/page.php", isNamedInPage: true };
  await expect(pictures.getFullPicture(camera)).rejects.toThrow("names no picture");
});

test("who asks twice loads one time", async () => {
  const camera = { fullPicture: "https://a.example/now.jpg", isImageOnly: true };
  await Promise.all([pictures.getFullPicture(camera), pictures.getFullPicture(camera)]);
  expect(asked.length).toBe(1);
});

test("an error that comes late does not throw away the newer picture", async () => {
  const camera = { fullPicture: "https://a.example/now.jpg" };
  const answers = [];
  vi.stubGlobal("fetch", () => new Promise((yes, no) => answers.push({ yes, no })));
  const old = pictures.getFullPicture(camera);
  const newer = pictures.getNewPicture(camera);
  answers[0].no(new Error("too late"));
  await expect(old).rejects.toThrow("too late");
  answers[1].yes(new Response("picture", { headers: { "last-modified": TAKEN } }));
  const again = pictures.getFullPicture(camera);
  expect(answers).toHaveLength(2);
  expect(await again).toBe(await newer);
});

test("a camera that is down or has no small picture says so", async () => {
  const camera = { smallPicture: null, fullPicture: "https://a.example/broken", isImageOnly: true };
  await expect(pictures.getFullPicture(camera)).rejects.toThrow("gave no picture");
  await expect(pictures.getSmallPicture(camera)).rejects.toThrow("no small picture");
});

test("the small picture of a source that the page may only show comes too", async () => {
  const camera = { smallPicture: "https://a.example/small.jpg", isImageOnly: true };
  const { address } = await pictures.getTilePicture(camera);
  expect(address).toMatch(/^https:\/\/a\.example\/small\.jpg\?at=\d+$/);
});

test("a tile gets the small picture, else the full one, and never a grey card", async () => {
  answerFetch({ "last-modified": TAKEN });
  const [smallPicture, fullPicture] = ["https://a.example/small.jpg", "https://a.example/now.jpg"];
  const small = await pictures.getTilePicture({ smallPicture, fullPicture });
  expect(small).toBe(await pictures.getSmallPicture({ smallPicture }));
  const full = await pictures.getTilePicture({ smallPicture: null, fullPicture });
  expect(full).toBe(await pictures.getFullPicture({ fullPicture }));
  answerFetch({});
  const card = { smallPicture: "https://a.example/card.jpg", fullPicture };
  await expect(pictures.getTilePicture(card)).rejects.toThrow("does not say when");
});
