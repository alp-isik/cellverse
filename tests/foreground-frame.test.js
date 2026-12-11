// The dark foreground frame: the kind of plants each scene gets, and which scene a corner shows when
// the camera stands in a join (see foreground-frame.js).

import { afterEach, describe, expect, it } from "vitest";
import { FINE_PIXEL, HEIGHT, WIDTH, ctx } from "../src/background/drawing/canvas.js";
import {
  getFrameKindName,
  getSceneAtScreenX,
  getShownArea,
} from "../src/background/foreground/foreground-frame.js";
import { FRAME_KINDS } from "../src/background/foreground/foreground-plants.js";
import { TALLEST_PLANT } from "../src/background/foreground/frame-shapes.js";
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

  it("gives the desert and the dry hills dry grass, with the open sky above them", () => {
    for (const sceneName of ["desert", "desertWinter"]) {
      expect(getFrameKindName(sceneName)).toBe("desert");
    }
    expect(getFrameKindName("dryHills")).toBe("dryHills");
    for (const kindName of ["desert", "dryHills"]) {
      expect(FRAME_KINDS[kindName].topLeft).toBe(null);
      expect(FRAME_KINDS[kindName].topRight).toBe(null);
    }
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

// The bottom corners stand on the screen edge: under each clump the bottom row is dark plant, so no
// line of the ground or of snow shows under the frame (Alp: "blacks should go all the way down").
describe("the bottom corners of each kind", () => {
  // Draws a corner on the stand-in canvas and keeps each filled box with its color.
  function recordCorner(drawCorner, colors) {
    const boxes = [];
    ctx.fillRect = (x, y, width, height) => {
      boxes.push({ x, y, width, height, color: ctx.fillStyle });
    };
    drawCorner(colors);
    delete ctx.fillRect;
    return boxes;
  }

  // The color on top in the bottom fine row of the screen, for each fine column: the last box drawn
  // there, or null.
  function getBottomRow(boxes) {
    const row = [];
    const y = HEIGHT - FINE_PIXEL / 2;
    for (let x = FINE_PIXEL / 2; x < WIDTH; x += FINE_PIXEL) {
      const box = boxes.findLast(
        (b) => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height,
      );
      row.push(box === undefined ? null : box.color);
    }
    return row;
  }

  // The number of steps from the start of the row that are dark plant, without a gap.
  function getDarkRun(row, darkColors) {
    const firstGap = row.findIndex((color) => !darkColors.includes(color));
    return (firstGap === -1 ? row.length : firstGap) * FINE_PIXEL;
  }

  const sceneOfKind = new Map();
  for (const sceneName of Object.keys(SCENES)) {
    sceneOfKind.set(getFrameKindName(sceneName), sceneName);
  }

  for (const [kindName, sceneName] of sceneOfKind) {
    if (kindName === "paved") {
      continue;
    }
    it(`${kindName}: dark down to the screen edge from the edge in, with no light in the bottom row`, () => {
      const kind = FRAME_KINDS[kindName];
      const colors = kind.makeColors(SCENES[sceneName].colors);
      const darkColors = [colors.plant, colors.plantNear, colors.edgeLight];
      const left = getBottomRow(recordCorner(kind.bottomLeft, colors));
      const right = getBottomRow(recordCorner(kind.bottomRight, colors)).reverse();
      expect(getDarkRun(left, darkColors)).toBeGreaterThanOrEqual(20);
      expect(getDarkRun(right, darkColors)).toBeGreaterThanOrEqual(20);
      const lightColors = [colors.snow, colors.snowShade, colors.fluff, colors.blossom];
      for (const color of [...left, ...right]) {
        expect(lightColors).not.toContain(color);
      }
    });
  }
});

// The shown area of the canvas, in steps: the canvas covers the window and sits in the middle.
describe("getShownArea", () => {
  const realWidth = window.innerWidth;
  const realHeight = window.innerHeight;

  function setWindowSize(width, height) {
    Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: height, configurable: true });
  }

  afterEach(() => {
    setWindowSize(realWidth, realHeight);
  });

  it("reaches the bottom edge on a screen that is wider than 16:9", () => {
    // 2560 x 1310: 8 screen pixels per step, so 163.75 steps of the 180 show, from 8.125 to 171.875.
    setWindowSize(2560, 1310);
    const area = getShownArea();
    expect(area.top).toBeLessThanOrEqual(8.125);
    expect(area.top + area.height).toBeGreaterThanOrEqual(171.875);
    expect(area.top + area.height).toBeLessThanOrEqual(171.875 + FINE_PIXEL);
  });

  it("reaches the side edges on an upright phone", () => {
    // 390 x 844: 844 / 180 screen pixels per step, so 83.17 steps of the 320 show, from 118.41.
    setWindowSize(390, 844);
    const area = getShownArea();
    const shownWidth = (390 * 180) / 844;
    expect(area.left).toBeLessThanOrEqual((WIDTH - shownWidth) / 2);
    expect(area.left + area.width).toBeGreaterThanOrEqual((WIDTH + shownWidth) / 2);
    expect(area.top + area.height).toBe(HEIGHT);
  });
});
