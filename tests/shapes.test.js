import { describe, expect, it } from "vitest";
import { mirrorPicture, turnPictureLeft } from "../src/background/drawing/shapes.js";

describe("turning a picture", () => {
  it("puts the right edge on top, for an animal that climbs up", () => {
    // A head (h) on the right and a tail (t) on the left: turned, the head is on top.
    expect(turnPictureLeft(["t.h", "lll"])).toEqual(["hl", ".l", "tl"]);
  });

  it("puts the head at the bottom for a mirrored picture, for an animal that climbs down", () => {
    expect(turnPictureLeft(mirrorPicture(["t.h", "lll"]))).toEqual(["tl", ".l", "hl"]);
  });
});
