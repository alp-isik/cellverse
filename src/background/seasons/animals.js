// Little animals: ducks that swim across the autumn lake, and fireflies over the summer beach at night.

import { FINE_PIXEL, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { pseudoRandom } from "../drawing/math.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { getWeatherLook } from "../weather/weather.js";

// The ducks' colors by day. The night tint darkens them like the rest of the scene.
const DUCK_COLORS = {
  head: "#2f6b45",
  beak: "#e8a23a",
  ring: "#f2f0e6",
  body: "#8a6a4e",
  wing: "#5e4a3a",
  ripple: "#c9dcea",
};

// One character per fine pixel: g is the green head, o the beak, r the white neck ring, b the body,
// d the darker wing and w a ripple on the water. They face left, and are mirrored when they swim right.
const DUCK = [
  ".gg.....",
  "ogg.....",
  ".r.bbbb.",
  ".bbbddbb",
  "..bbbbb.",
  "w......w",
];
// A duckling is small and brown all over.
const DUCKLING = [
  ".bb..",
  "obbb.",
  ".bbbb",
  "w...w",
];

// The mother duck and her 2 ducklings swim in a row, with this much room between them.
const DUCK_ROW = [
  { picture: DUCK, gap: 0 },
  { picture: DUCKLING, gap: 7 },
  { picture: DUCKLING, gap: 12 },
];
const DUCK_SPEED = 1.2;
// The row swims across the lake and comes back after this much room off the screen.
const DUCK_LOOP_ROOM = 60;

function mirrorPicture(rows) {
  return rows.map((row) => row.split("").reverse().join(""));
}

// The ducks swim to the right across the lake, at waterY (the bottom of their bodies), and bob a
// little. The row starts off the left edge and comes back after it leaves on the right.
export function drawDucks(time, sky, waterY) {
  const colors = tintColors(DUCK_COLORS, sky.colors.tint, sky.colors.tintAmount);
  const palette = {
    g: colors.head,
    o: colors.beak,
    r: colors.ring,
    b: colors.body,
    d: colors.wing,
    w: colors.ripple,
  };
  const loopWidth = WIDTH + DUCK_LOOP_ROOM;
  const leaderX = ((time * DUCK_SPEED) % loopWidth) - DUCK_LOOP_ROOM / 2;
  DUCK_ROW.forEach((duck, i) => {
    const rows = mirrorPicture(duck.picture);
    const x = toFinePixel(leaderX - duck.gap);
    // Each duck bobs at its own moment.
    const bob = Math.round(Math.sin(time * 2 + i * 1.3)) * FINE_PIXEL;
    const y = toFinePixel(waterY - rows.length * FINE_PIXEL + bob);
    drawColorPicture(rows, palette, x, y, FINE_PIXEL);
  });
}

const FIREFLY_COUNT = 14;
const FIREFLY_COLOR = "#e9ff86";
// The fireflies float over the beach, between these heights.
const FIREFLY_TOP_Y = 146;
const FIREFLY_BOTTOM_Y = 172;

// On summer nights, fireflies float slowly over the beach and blink. darkness goes from 0 (day) to
// 1 (night). In the rain they stay hidden. pseudoRandom gives each one its own path and blink.
export function drawFireflies(time, darkness) {
  if (darkness <= 0 || getWeatherLook().rain > 0) {
    return;
  }
  ctx.fillStyle = FIREFLY_COLOR;
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const homeX = pseudoRandom(i, 61) * WIDTH;
    const homeY = FIREFLY_TOP_Y + pseudoRandom(i, 62) * (FIREFLY_BOTTOM_Y - FIREFLY_TOP_Y);
    const x = toFinePixel(homeX + Math.sin(time * 0.4 + i * 2.1) * 6);
    const y = toFinePixel(homeY + Math.sin(time * 0.7 + i * 1.7) * 3);
    // Each one glows for a while, then goes dark, at its own moment.
    const glow = Math.max(0, Math.sin(time * 1.3 + pseudoRandom(i, 63) * 6.3));
    if (glow <= 0) {
      continue;
    }
    // A faint halo, and the bright middle.
    ctx.globalAlpha = glow * darkness * 0.3;
    ctx.fillRect(x - FINE_PIXEL, y - FINE_PIXEL, 3 * FINE_PIXEL, 3 * FINE_PIXEL);
    ctx.globalAlpha = glow * darkness;
    ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
  }
  ctx.globalAlpha = 1;
}
