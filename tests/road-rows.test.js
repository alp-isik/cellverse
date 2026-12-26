// Which cameras of a source go into its list.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, expect, it } from "vitest";
import { findNearest, toPoints } from "../src/globe/sphere.js";
import { pickRows } from "../tools/road-rows.js";

// 0.001 degrees to the north are 111 m.
const view = (id, latitude, way = null) => ({ row: [id, "Bergen", "road 1", latitude, 5], way });
const getIds = (rows) => rows.map(([id]) => id);
let file;

beforeEach(async () => {
  file = path.join(await fs.mkdtemp(path.join(os.tmpdir(), "roads-")), "list.json");
  await fs.writeFile(file, "[]");
});

it("keeps cameras 550 m apart, and one of those that stand nearer, also when they look different ways", async () => {
  const views = [
    view("a", 60, "north"),
    view("b", 60, "south"),
    view("c", 60.004),
    view("d", 60.005),
  ];
  const rows = await pickRows(file, views);
  expect(getIds(rows)).toEqual(["a", "d"]);
});

it("with a smaller distance keeps two views of one spot that look different ways, side by side", async () => {
  const views = [view("a", 60, "north"), view("b", 60, "north"), view("c", 60, "south")];
  const rows = await pickRows(file, [...views, view("d", 60, "west")], [], 0.1);
  expect(getIds(rows)).toEqual(["a", "c"]);
  const [first, second] = rows.map(([, , , latitude, longitude]) => ({ latitude, longitude }));
  const { km } = findNearest(toPoints([first]), second);
  expect(km).toBeGreaterThan(0.1);
  expect(km).toBeLessThan(0.13);
});

it("keeps each camera of the list of today, also one that the source has no more", async () => {
  await fs.writeFile(file, JSON.stringify([view("old", 60).row, view("gone", 61).row]));
  const rows = await pickRows(file, [view("new", 60), view("old", 60)]);
  expect(getIds(rows)).toEqual(["old", "gone"]);
});

it("counts the first of two cameras with the same picture", async () => {
  const rows = await pickRows(file, [view("a", 60), view("a", 62), view("b", 61)]);
  expect(rows.map(([id, , , latitude]) => [id, latitude])).toEqual([
    ["a", 60],
    ["b", 61],
  ]);
});

it("leaves out a camera beside one that the app has already", async () => {
  const inTheApp = [{ latitude: 60, longitude: 5 }];
  expect(await pickRows(file, [view("a", 60, "north")], inTheApp)).toEqual([]);
});
