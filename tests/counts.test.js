// The number on the screen stands in a file, because the lists come later. When this fails, a list has changed: run
// "node tools/count-lists.js".
import { expect, test } from "vitest";
import counts from "../src/cameras/counts.json";
import { countLists } from "../tools/lists.js";

test("the number on the screen counts all cameras and live videos", async () => {
  expect(counts).toEqual(await countLists());
});
