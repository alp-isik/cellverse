// The clouds, in a picture of their own behind the land. The screen paints the rest of the sky: its colors, the sun,
// the moon and the stars (shaders.js). It gets the clouds again only when one of them moved by a pixel.

import { CLOUD_TONES, LAYER, LAYER_SIZE } from "./numbers.js";
import { WIDTH } from "./grid.js";
import { wrap } from "../../core/math.js";
import { getDither } from "./math.js";

// Where the clouds are, in units: x, the row of their flat bottom, and how far they drift each second. when: "always",
// "low" for the streaks of a low sun, "more" for a partly cloudy sky, or "grey" for a covered one. The high ones are fast, the
// far ones low and slow: they stand behind the mountains.
const PLACES = [
  { name: "streakLong", x: 60, bottom: 26, speed: 0.95, when: "always", isThin: true },
  { name: "streakMiddle", x: 420, bottom: 18, speed: 1.1, when: "always", isThin: true },
  { name: "cloudTower", x: 322, bottom: 128, speed: 0.22, when: "always" },
  { name: "cloudRagged", x: 20, bottom: 72, speed: 0.6, when: "always" },
  { name: "cloudSoft", x: 500, bottom: 52, speed: 0.8, when: "always" },
  { name: "cloudTiny", x: 262, bottom: 34, speed: 0.7, when: "always" },
  { name: "cloudLow", x: 690, bottom: 100, speed: 0.36, when: "always" },
  { name: "streakLong", x: 120, bottom: 96, speed: 0.3, when: "low" },
  { name: "streakMiddle", x: 430, bottom: 78, speed: 0.4, when: "low" },
  { name: "streakShort", x: 330, bottom: 112, speed: 0.25, when: "low" },
  { name: "streakLong", x: 560, bottom: 38, speed: 0.5, when: "low" },
  { name: "cloudTower", x: 60, bottom: 84, speed: 0.5, when: "more" },
  { name: "cloudRagged", x: 210, bottom: 44, speed: 0.75, when: "grey" },
  { name: "cloudTower", x: 420, bottom: 62, speed: 0.6, when: "grey" },
  { name: "cloudSoft", x: 640, bottom: 88, speed: 0.55, when: "more" },
  { name: "cloudRagged", x: 760, bottom: 58, speed: 0.7, when: "grey" },
];

export function makeClouds(pieces, grid, bottomRow) {
  const { unit, stride, margin, getIndex } = grid;
  const height = bottomRow * unit;
  const field = new Uint16Array(stride * height);
  const pictures = new Map();
  const clouds = PLACES.map((place) => ({ ...place, ...getCloud(place.name, place.isThin) }));
  let last = "";

  function getCloud(name, isThin = false) {
    const key = name + isThin;
    if (!pictures.has(key)) {
      pictures.set(key, makeCloud(pieces[name], isThin));
    }
    return pictures.get(key);
  }

  // Which zone each pixel of a cloud is in: 3 is its lower edge, 0 its top. A low sun lights it from below. The high,
  // thin clouds have a zone of their own (4): the sky shows through them.
  function makeCloud({ width, height: rows, colors }, isThin) {
    const numbers = new Uint16Array(colors.length);
    for (let x = 0; x < width; x++) {
      let below = 0;
      for (let y = rows - 1; y >= 0; y--) {
        const tone = colors[y * width + x];
        below = tone > 0 ? below + 1 : 0;
        if (tone === 0) {
          continue;
        }
        const share = below / rows + 0.1 * (getDither(x, y) - 0.5);
        const zone = isThin
          ? 4
          : below <= unit || share < 0.07
            ? 3
            : share < 0.22
              ? 2
              : share < 0.5
                ? 1
                : 0;
        numbers[y * width + x] = LAYER.clouds * LAYER_SIZE + zone * CLOUD_TONES + tone;
      }
    }
    // The runs of pixels of each row, so a cloud is copied and not walked through.
    const runs = [];
    for (let y = 0; y < rows; y++) {
      let from = -1;
      for (let x = 0; x <= width; x++) {
        const isCloud = x < width && numbers[y * width + x] > 0;
        if (isCloud && from < 0) {
          from = x;
        }
        if (isCloud || from < 0) {
          continue;
        }
        runs.push({ x: from, y, numbers: numbers.subarray(y * width + from, y * width + x) });
        from = -1;
      }
    }
    return { runs, width: width / unit, height: rows / unit };
  }

  // Draws the clouds. travel: how far the wind has carried them, in seconds of a normal wind. amount: how much of the
  // sky they cover, from 0 to 1. Gives true when the picture is another one than before.
  function draw(travel, { lowSun, amount }, { clouds: shift }) {
    const isShown = {
      always: true,
      low: lowSun > 0.35 && amount < 0.6,
      more: amount > 0.3,
      grey: amount > 0.7,
    };
    const shown = clouds.filter(({ when }) => isShown[when]);
    const places = shown.map((cloud) => {
      // Each cloud goes round: out on the right, and in again on the left.
      const edge = cloud.width + margin / unit;
      const loop = WIDTH + edge + margin / unit;
      const x = wrap(cloud.x + edge + travel * cloud.speed, loop) - edge;
      return Math.floor(x * unit) + shift;
    });
    const now = places.join(" ") + shown.length;
    if (now === last) {
      return false;
    }
    last = now;
    field.fill(0);
    shown.forEach((cloud, i) => {
      const top = Math.round((cloud.bottom - cloud.height) * unit);
      for (const { x, y, numbers } of cloud.runs) {
        const from = places[i] + x;
        if (
          top + y < 0 ||
          top + y >= height ||
          from >= grid.width + margin ||
          from + numbers.length <= -margin
        ) {
          continue;
        }
        const cut = Math.max(0, -margin - from);
        const end = Math.min(numbers.length, grid.width + margin - from);
        field.set(numbers.subarray(cut, end), getIndex(from + cut, top + y));
      }
    });
    return true;
  }

  return { field, height, draw };
}
