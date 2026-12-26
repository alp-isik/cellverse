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

it("keeps cameras more than 100 m apart, and one of those that stand nearer", async () => {
  const rows = await pickRows(file, [view("a", 60), view("b", 60.0005), view("c", 60.0011)]);
  expect(getIds(rows)).toEqual(["a", "c"]);
});

it("keeps two views of one spot that look different ways, side by side", async () => {
  const views = [view("a", 60, "north"), view("b", 60, "north"), view("c", 60, "south")];
  const rows = await pickRows(file, [...views, view("d", 60, "west")]);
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

it("leaves out a camera beside one that the app has already", async () => {
  const inTheApp = [{ latitude: 60, longitude: 5 }];
  expect(await pickRows(file, [view("a", 60, "north")], inTheApp)).toEqual([]);
});
