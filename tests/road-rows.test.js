// Which cameras of a source go into its list.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, expect, it } from "vitest";
import { getRoadPictures } from "../src/cameras/roads/roads.js";
import { findSpots, pickRows } from "../tools/road-rows.js";

// 0.001 degrees to the north are 111 m.
const row = (id, latitude, video) => [
  id,
  "Bergen",
  "road 1",
  latitude,
  5,
  ...(video ? [video] : []),
];
const getIds = (rows) => rows.map(([id]) => id);
let folder;
let file;

beforeEach(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), "roads-"));
  file = path.join(folder, "norway.json");
  await fs.writeFile(file, "[]");
});

it("keeps cameras that stand near each other, and the ones with a dot of their own come first", async () => {
  const rows = await pickRows(file, [row("c", 60), row("a", 60.001), row("b", 60.01)]);
  expect(getIds(rows)).toEqual(["b", "c", "a"]);
  const spots = findSpots([], rows);
  expect(spots.map(({ hasDot }) => hasDot)).toEqual([true, true, false]);
  expect(spots.map(({ here }) => here.length)).toEqual([1, 2, 2]);
});

it("keeps the 6 best ones of a spot", async () => {
  const corner = ["h", "g", "f", "e", "d", "c", "b", "a"].map((id, i) => row(id, 60 + i / 10000));
  const rows = await pickRows(file, corner);
  expect(getIds(rows).toSorted()).toEqual(["c", "d", "e", "f", "g", "h"]);
});

it("counts the cameras that the app has on the spot", async () => {
  const inTheApp = Array.from({ length: 5 }, (_, i) => ({
    id: `best ${i}`,
    latitude: 60,
    longitude: 5,
  }));
  const rows = await pickRows(file, [row("a", 60.001), row("b", 60.002)], { inTheApp });
  expect(getIds(rows)).toEqual(["a"]);
});

it("keeps each camera of the list of today, also one that the source has no more", async () => {
  const today = Array.from({ length: 7 }, (_, i) => row(`old ${i}`, 60));
  await fs.writeFile(file, JSON.stringify([...today, row("gone", 61)]));
  const rows = await pickRows(file, [row("new", 60), row("old 1", 60)]);
  expect(getIds(rows).toSorted()).toEqual(["gone", ...getIds(today)]);
});

it("counts the first of two cameras with the same picture", async () => {
  const rows = await pickRows(file, [row("a", 60), row("a", 62), row("b", 61)]);
  expect(rows.map(([id, , , latitude]) => [id, latitude])).toEqual([
    ["a", 60],
    ["b", 61],
  ]);
});

it("counts the first of two cameras with the same live video", async () => {
  const california = path.join(folder, "california.json");
  await fs.writeFile(california, "[]");
  const found = [
    row("d3/a", 38, "D3/one"),
    row("d3/b", 38.1, "D3/one"),
    row("d3/c", 38.2, "D3/two"),
  ];
  expect(getIds(await pickRows(california, found))).toEqual(["d3/a", "d3/c"]);
});

it("leaves out a camera whose picture the app has already, but not the one beside it", async () => {
  const { fullPicture } = getRoadPictures("norway", row("a", 60));
  const inTheApp = [{ id: "best", latitude: 60, longitude: 5, fullPicture }];
  expect(getIds(await pickRows(file, [row("a", 60), row("b", 60)], { inTheApp }))).toEqual(["b"]);
});

it("leaves out a camera near one of a list that shows some of the same cameras", async () => {
  const otherList = [{ latitude: 60, longitude: 5 }];
  const rows = await pickRows(file, [row("a", 60.004), row("b", 60.006)], { otherList });
  expect(getIds(rows)).toEqual(["b"]);
});
