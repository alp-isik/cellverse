// The animals of the water: ducks that swim across the lake and sleep at night, and a fish that jumps
// out of a lake now and then.

import { FINE_PIXEL, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { pseudoRandom } from "../drawing/math.js";
import { drawColorPicture, mirrorPicture } from "../drawing/shapes.js";
import { isTooStormyToBeOut } from "../weather/wind.js";
import { isNight } from "../sky/sky-colors.js";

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
// prettier-ignore
const DUCK = [
  ".gg...",
  "ogg...",
  ".rbbbb",
  ".bbddb",
  "w....w",
];

// A duckling is small and brown all over.
// prettier-ignore
const DUCKLING = [
  ".b..",
  "obbb",
  "w..w",
];

// The mother duck and her 2 ducklings swim in a row, with this much room between them.
const DUCK_ROW = [
  { picture: DUCK, gap: 0 },
  { picture: DUCKLING, gap: 4.5 },
  { picture: DUCKLING, gap: 7.5 },
];

const DUCK_SPEED = 1.2;

// The row swims across the lake and comes back after this much room off the screen.
const DUCK_LOOP_ROOM = 60;

// The ducks swim to the right across the lake, at waterY (the bottom of their bodies), and bob a
// little. The row starts off the left edge and comes back after it leaves on the right.
// At night they sleep in the reeds, and in a storm they hide.
export function drawDucks(time, sky, waterY) {
  if (isNight(sky) || isTooStormyToBeOut()) {
    return;
  }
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

// A fish jumps out of a lake every FISH_JUMP_SECONDS, at a new place each time, in an arc. Then a ring
// spreads on the water where it went back in. The lake is drawn first and the land after, so the shore
// covers a jump near it.
const FISH_JUMP_SECONDS = 9;

const FISH_AIR_SECONDS = 0.7;

const FISH_RING_SECONDS = 1.6;

const FISH_JUMP_WIDTH = 4;

const FISH_COLOR = "#c8d2dc";

// topY and bottomY are the part of the lake the fish jumps in. shineColor is the lake's light color.
export function drawJumpingFish(time, sky, shineColor, topY, bottomY) {
  const jump = Math.floor(time / FISH_JUMP_SECONDS);
  const secondsIntoJump = time % FISH_JUMP_SECONDS;
  const startX = 40 + pseudoRandom(jump, 95) * (WIDTH - 80);
  const waterY = toFinePixel(topY + pseudoRandom(jump, 96) * (bottomY - topY));

  if (secondsIntoJump < FISH_AIR_SECONDS) {
    const share = secondsIntoJump / FISH_AIR_SECONDS;
    const x = toFinePixel(startX + share * FISH_JUMP_WIDTH);
    const y = toFinePixel(waterY - Math.sin(share * Math.PI) * 3);
    const colors = tintColors({ fish: FISH_COLOR }, sky.colors.tint, sky.colors.tintAmount);
    ctx.fillStyle = colors.fish;
    // The fish tilts: its nose is up on the way up, and down on the way down.
    let noseY = y - FINE_PIXEL;
    if (share >= 0.5) {
      noseY = y + FINE_PIXEL;
    }
    ctx.fillRect(x, y, 1, FINE_PIXEL);
    ctx.fillRect(x + 1, noseY, FINE_PIXEL, FINE_PIXEL);
    return;
  }

  const ringSeconds = secondsIntoJump - FISH_AIR_SECONDS;
  if (ringSeconds < FISH_RING_SECONDS) {
    // A flat ring that grows and fades, where the fish went back into the water.
    const share = ringSeconds / FISH_RING_SECONDS;
    const halfWidth = toFinePixel(1 + share * 4);
    const ringX = toFinePixel(startX + FISH_JUMP_WIDTH);
    ctx.fillStyle = shineColor;
    ctx.globalAlpha = 1 - share;
    ctx.fillRect(ringX - halfWidth, waterY, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(ringX + halfWidth, waterY, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(
      ringX - halfWidth + FINE_PIXEL,
      waterY - FINE_PIXEL,
      2 * halfWidth - FINE_PIXEL,
      FINE_PIXEL,
    );
    ctx.fillRect(
      ringX - halfWidth + FINE_PIXEL,
      waterY + FINE_PIXEL,
      2 * halfWidth - FINE_PIXEL,
      FINE_PIXEL,
    );
    ctx.globalAlpha = 1;
  }
}
