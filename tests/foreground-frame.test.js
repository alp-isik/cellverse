// The dark foreground frame: the kind of plants each scene gets, and which scene a corner shows when
// the camera stands in a join (see foreground-frame.js).

import { afterEach, describe, expect, it } from "vitest";
import {
  getFrameKindName,
  getSceneAtScreenX,
} from "../src/background/foreground/foreground-frame.js";
import { FRAME_KINDS, TALLEST_PLANT } from "../src/background/foreground/foreground-plants.js";
import { SCENES } from "../src/background/world/scenes.js";
import { SEASON_ORDER, setSceneRing } from "../src/background/world/layout.js";

describe("getFrameKindName", () => {
  it("gives every scene a kind of frame", () => {
    for (const sceneName of Object.keys(SCENES)) {
      expect(FRAME_KINDS[getFrameKindName(sceneName)]).toBeDefined();
    }
  });

  it("gives plants to the forests and parks, grass to the beach and little to the paved quay", () => {
    expect(getFrameKindName("autumn")).toBe("autumnHills");
    expect(getFrameKindName("winter")).toBe("snowyForest");
    expect(getFrameKindName("mildWinter")).toBe("winterPark");
    expect(getFrameKindName("summer")).toBe("beach");
    expect(getFrameKindName("harbour")).toBe("paved");
  });

  it("leaves the open beach sky and most of the paved quay clear", () => {
    const beach = FRAME_KINDS.beach;
    expect(beach.topLeft).toBe(null);
    expect(beach.topRight).toBe(null);
    const paved = FRAME_KINDS.paved;
    expect([paved.topLeft, paved.topRight, paved.bottomRight]).toEqual([null, null, null]);
  });
});

describe("TALLEST_PLANT", () => {
  // An adult on the walk path is 15 steps tall (docs/sizes.md). The frame plants are closer to the
  // camera, so they may look bigger, up to about 1.5 times a person (Alp's limit).
  it("is at most about 1.5 times a person", () => {
    expect(TALLEST_PLANT).toBeLessThanOrEqual(15 * 1.5 + 0.5);
  });
});

// With all 4 seasons, summer is at x 0 to 320 in the world, the join to autumn at 320 to 480, and
// autumn at 480 to 800 (see layout.js). The middle of that join is at x 400. A camera position of 1
// shows autumn.
describe("getSceneAtScreenX", () => {
  afterEach(() => {
    setSceneRing(SEASON_ORDER);
  });

  it("shows the scene the camera rests on, at both screen edges", () => {
    setSceneRing(SEASON_ORDER);
    expect(getSceneAtScreenX(1, 0)).toEqual({ sceneName: "autumn", sink: 0 });
    expect(getSceneAtScreenX(1, 320)).toEqual({ sceneName: "autumn", sink: 0 });
  });

  it("shows the season under each edge in the middle of a join", () => {
    setSceneRing(SEASON_ORDER);
    // The camera's left edge is at x 240 (summer), its right edge at x 560 (autumn).
    expect(getSceneAtScreenX(0.5, 0)).toEqual({ sceneName: "summer", sink: 0 });
    expect(getSceneAtScreenX(0.5, 320)).toEqual({ sceneName: "autumn", sink: 0 });
  });

  it("sinks the corner out near the middle of a join, and brings the new one back", () => {
    setSceneRing(SEASON_ORDER);
    // Left edge at x 376: 24 steps before the middle, half of the 48 steps of the sink.
    expect(getSceneAtScreenX(376 / 480, 0)).toEqual({ sceneName: "summer", sink: 0.5 });
    expect(getSceneAtScreenX(400 / 480, 0)).toEqual({ sceneName: "autumn", sink: 1 });
    expect(getSceneAtScreenX(424 / 480, 0)).toEqual({ sceneName: "autumn", sink: 0.5 });
  });

  it("goes around the world: left of summer is spring", () => {
    setSceneRing(SEASON_ORDER);
    expect(getSceneAtScreenX(-0.5, 0)).toEqual({ sceneName: "spring", sink: 0 });
  });

  it("sinks nothing where both sides have the same kind of frame", () => {
    setSceneRing(["winter", "winter"]);
    expect(getSceneAtScreenX(400 / 480, 0)).toEqual({ sceneName: "winter", sink: 0 });
  });
});
