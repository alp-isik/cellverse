// The daily check of the cameras and live videos, with saved answers in place of the sources and YouTube.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkCameras, loadLast } from "../tools/camera-check.js";
import { isPicture, readWidth } from "../tools/picture-size.js";

const DAY_1 = new Date("2026-12-25T04:23:00Z");
const DAY_2 = new Date("2026-12-26T04:23:00Z");
const EMPTY = { checkedAt: null, hidden: [], failing: {} };

// The first bytes of a GIF hold its width. count makes the bytes of each one different.
let count = 0;
function makePicture(width = 640) {
  const bytes = Buffer.alloc(20);
  bytes.write("GIF89a");
  bytes.writeUInt16LE(width, 6);
  bytes.writeUInt32LE((count += 1), 12);
  return new Response(bytes, { headers: { "last-modified": "Fri, 25 Dec 2026 04:00:00 GMT" } });
}

const makeCamera = (id, more) => ({
  id,
  source: { name: "Roads" },
  smallPicture: null,
  fullPicture: `https://roads.test/${id}.jpg`,
  isImageOnly: true,
  ...more,
});
const makeCameras = (length, name = "n") =>
  Array.from({ length }, (_, i) => makeCamera(`${name}${i}`));
const CAMERAS = ["a", "b", "c", "d", "e"].map((id) => makeCamera(id));
// They always work, so a few that fail are no large part of everything.
const OTHERS = makeCameras(100, "other").map((camera) => ({
  ...camera,
  source: { name: "Rivers" },
  fullPicture: `https://rivers.test/${camera.id}.jpg`,
}));

const FILMS = Array.from({ length: 60 }, (_, i) => ({
  id: `live-v${i}`,
  youtube: `v${i}`,
  source: { name: "A channel" },
}));
const makeVideo = (id, live = "live", embeddable = true) => ({
  id,
  snippet: { liveBroadcastContent: live, channelId: "UCabc", title: `Video ${id}` },
  status: { embeddable },
});

const failWith = (status) => () => new Response("", { status });
// answers: { address: () => Response }. Every other picture works.
let answers;
let videos;
let asked;
function answerYouTube(url) {
  if (url.pathname.endsWith("/playlistItems")) {
    return Response.json({ items: [{ contentDetails: { videoId: "new" } }] });
  }
  const ids = url.searchParams.get("id").split(",");
  expect(ids.length).toBeLessThanOrEqual(50);
  return Response.json({ items: videos.filter(({ id }) => ids.includes(id)) });
}
function answer(input) {
  const url = new URL(input);
  asked.push(String(input));
  if (answers[input]) {
    return answers[input]();
  }
  return url.host === "www.googleapis.com" ? answerYouTube(url) : makePicture();
}
const fail = (...ids) => {
  answers = Object.fromEntries(ids.map((id) => [`https://roads.test/${id}.jpg`, failWith(404)]));
};
// Every picture of the roads comes from answerRoad.
const answerRoads = (answerRoad) =>
  fetch.mockImplementation(async (address) =>
    String(address).includes("roads.test") ? answerRoad() : answer(address),
  );

let lines;
beforeEach(() => {
  answers = {};
  asked = [];
  lines = [];
  videos = [...FILMS.map(({ youtube }) => makeVideo(youtube)), makeVideo("new")];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (address) => answer(address)),
  );
  vi.stubEnv("YOUTUBE_KEY", "a-secret");
  vi.spyOn(console, "log").mockImplementation((line) => lines.push(line));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const check = (last, now, cameras = CAMERAS) =>
  checkCameras({ pictures: [...cameras, ...OTHERS], films: FILMS }, last, now);

describe("the live videos", () => {
  it("hides one that is gone and one that is not live at once, and shows them when they play again", async () => {
    const all = videos;
    videos = [makeVideo("v1", "none"), ...all.slice(2)];
    const down = await check(EMPTY, DAY_1);
    expect(down).toEqual({
      checkedAt: "2026-12-25T04:23:00Z",
      hidden: ["live-v0", "live-v1"],
      failing: { "live-v0": "2026-12-25", "live-v1": "2026-12-25" },
    });
    expect(lines).toContain("live-v0 (v0, A channel) is gone");
    expect(lines).toContain("  live now: new Video new");
    videos = all;
    expect((await check(down, DAY_2)).hidden).toEqual([]);
  });

  it("hides one that may not be shown on other pages", async () => {
    videos[0] = makeVideo("v0", "live", false);
    expect((await check(EMPTY, DAY_1)).hidden).toEqual(["live-v0"]);
  });

  it("keeps the last state without a key, and asks YouTube nothing", async () => {
    vi.stubEnv("YOUTUBE_KEY", "");
    const last = { ...EMPTY, hidden: ["live-v0"], failing: { "live-v0": "2026-12-20" } };
    expect(await check(last, DAY_1)).toMatchObject({ hidden: last.hidden, failing: last.failing });
    expect(asked.some((address) => address.includes("googleapis"))).toBe(false);
  });

  it("keeps the last state when YouTube refuses the question, and never prints the key", async () => {
    fetch.mockImplementation(async (address) =>
      String(address).includes("googleapis")
        ? Response.json({ error: { message: "quota" } }, { status: 403 })
        : answer(address),
    );
    expect((await check({ ...EMPTY, hidden: ["live-v2"] }, DAY_1)).hidden).toEqual(["live-v2"]);
    expect(lines.join("\n")).toContain("quota");
    expect(lines.join("\n")).not.toContain("a-secret");
  });
});

describe("the pictures", () => {
  it("hides a camera on the second day it fails, and shows it when it works again", async () => {
    fail("a");
    const first = await check(EMPTY, DAY_1);
    expect(first).toMatchObject({ hidden: [], failing: { a: "2026-12-25" } });
    // A second check on the same day proves nothing new.
    expect((await check(first, DAY_1)).hidden).toEqual([]);
    const second = await check(first, DAY_2);
    expect(second).toMatchObject({ hidden: ["a"], failing: { a: "2026-12-25" } });
    fail();
    const third = await check(second, DAY_2);
    expect(third.hidden).toEqual([]);
    expect(third.failing).toEqual({});
  });

  it("asks a camera that failed a second time", async () => {
    const replies = [failWith(500), makePicture];
    answers["https://roads.test/a.jpg"] = () => replies.shift()();
    expect((await check(EMPTY, DAY_1)).failing).toEqual({});
  });

  it("changes nothing of a source when more than half of it fails", async () => {
    fail("b", "c", "d");
    const last = { ...EMPTY, hidden: ["a"], failing: { a: "2026-12-20", b: "2026-12-24" } };
    const down = await check(last, DAY_2);
    expect(down.hidden).toEqual(["a"]);
    expect(down.failing).toEqual(last.failing);
    expect(lines.join("\n")).toContain("Roads: 3 of 5 fail. Too many");
  });

  it("forgets a camera that is in no list any more", async () => {
    const last = { ...EMPTY, hidden: ["old"], failing: { old: "2026-12-20" } };
    const down = await check(last, DAY_2);
    expect(down.hidden).toEqual([]);
    expect(down.failing).toEqual({});
  });

  it("knows the notice of a source by its width, and one that three cameras share", async () => {
    const cameras = makeCameras(9).map((camera) => ({ ...camera, cardWidth: 320 }));
    answers["https://roads.test/n0.jpg"] = () => makePicture(320);
    for (const id of ["n1", "n2", "n3"]) {
      answers[`https://roads.test/${id}.jpg`] = () => new Response("GIF89a, the same bytes");
    }
    const { failing } = await check(EMPTY, DAY_1, cameras);
    expect(Object.keys(failing)).toEqual(["n0", "n1", "n2", "n3"]);
  });

  it("wants the time of a picture only when the app wants it", async () => {
    const noTime = () => new Response("GIF89a without a time");
    answers = { "https://roads.test/a.jpg": noTime, "https://roads.test/b.jpg": noTime };
    const cameras = CAMERAS.with(1, makeCamera("b", { isImageOnly: false }));
    expect((await check(EMPTY, DAY_1, cameras)).failing).toEqual({ b: "2026-12-25" });
  });

  it("asks the open list of Norway once, and not for each camera", async () => {
    const list = "https://norway.test/ows?request=GetFeature";
    const cameras = ["1", "2", "3"].map((id) =>
      makeCamera(id, {
        downSign: { page: `${list}&CQL_FILTER=cameraId='${id}'`, words: "Unavailable" },
      }),
    );
    answers[list] = () =>
      Response.json({
        features: [
          { properties: { cameraId: "1", still: "Unavailable" } },
          { properties: { cameraId: "2", still: "Available" } },
        ],
      });
    expect((await check(EMPTY, DAY_1, cameras)).failing).toEqual({ 1: "2026-12-25" });
    expect(asked.filter((address) => address.includes("norway"))).toEqual([list]);
  });

  it("judges no camera by the silence of a host that has had enough", async () => {
    let questions = 0;
    answerRoads(() => ((questions += 1) > 70 ? failWith(429)() : makePicture()));
    expect((await check(EMPTY, DAY_1, makeCameras(200))).failing).toEqual({});
    expect(questions).toBeLessThan(100);
  });

  it("never asks one host more than four things at once", async () => {
    let open = 0;
    let most = 0;
    answerRoads(async () => {
      most = Math.max(most, (open += 1));
      await new Promise((resolve) => setTimeout(resolve, 1));
      open -= 1;
      return makePicture();
    });
    await check(EMPTY, DAY_1, makeCameras(30));
    expect(most).toBe(4);
  });
});

describe("a check that cannot be right", () => {
  const LAST = { checkedAt: "2026-12-24T04:23:00Z", hidden: ["live-v9"], failing: {} };

  it("hides nothing new when more than 10% of the videos would go, and says so in the job", async () => {
    videos = videos.slice(6);
    expect((await check(LAST, DAY_1)).hidden).toHaveLength(6);
    videos = videos.slice(1);
    const last = { ...LAST, hidden: ["live-v3"], failing: { "live-v3": "2026-12-20" } };
    expect(await check(last, DAY_1)).toEqual({ ...last, checkedAt: "2026-12-25T04:23:00Z" });
    expect(lines.at(-1)).toBe(
      "::warning::The check would hide 7: that is too much, so it hides nothing new. 1 stay hidden, 0 show again.",
    );
  });

  it("still shows again what works when too much would go", async () => {
    videos = videos.slice(7);
    const days = { "live-v3": "2026-12-20", "live-v9": "2026-12-20", a: "2026-12-20" };
    const last = { ...LAST, hidden: ["live-v3", "live-v9", "a"], failing: days };
    const down = await check(last, DAY_1);
    expect(down.hidden).toEqual(["live-v3"]);
    expect(down.failing).toEqual({ "live-v3": "2026-12-20" });
    expect(lines.at(-1)).toMatch(/^::warning::.* 1 stay hidden, 2 show again\.$/);
  });

  it("hides nothing new when more than 5% of everything would go", async () => {
    // 60 videos, 100 rivers and 40 roads: 5% are 10.
    const roads = makeCameras(40);
    const days = Object.fromEntries(roads.map(({ id }) => [id, "2026-12-24"]));
    const last = { ...LAST, hidden: [], failing: days };
    fail(...roads.slice(0, 10).map(({ id }) => id));
    expect((await check(last, DAY_1, roads)).hidden).toHaveLength(10);
    fail(...roads.slice(0, 11).map(({ id }) => id));
    const down = await check(last, DAY_1, roads);
    expect(down.hidden).toEqual([]);
    // The first day of those that still fail stays, and a check that may be wrong begins no new one.
    expect(Object.keys(down.failing)).toHaveLength(11);
  });
});

describe("the last down.json", () => {
  const ADDRESS = "https://site.test/down.json";

  it("is read from the site", async () => {
    const last = { checkedAt: "2026-12-25T04:23:00Z", hidden: ["a"], failing: { a: "2026-12-24" } };
    answers[ADDRESS] = () => Response.json(last);
    expect(await loadLast(ADDRESS)).toEqual(last);
  });

  it("is empty when there is none, or no address", async () => {
    answers[ADDRESS] = () => new Response("<h1>Not found</h1>", { status: 404 });
    expect(await loadLast(ADDRESS)).toEqual(EMPTY);
    expect(await loadLast(undefined)).toEqual(EMPTY);
  });
});

describe("the bytes of a picture", () => {
  it("tell the width of a JPEG behind its other parts", () => {
    const bytes = Buffer.from("ffd8ffe000040000ffc400041111ffc0000b0801e00280", "hex");
    expect(isPicture(bytes)).toBe(true);
    expect(readWidth(bytes)).toBe(640);
  });

  it("tell a page of text from a picture", () => {
    expect(isPicture(Buffer.from("<html>Page not found</html>"))).toBe(false);
  });
});
