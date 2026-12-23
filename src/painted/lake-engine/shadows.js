// The shadows on the ground. The sun and the moon stand in our view, behind the land, so every shadow comes toward us,
// and away from the light. On the screen the lines are simple: a shadow lies on the line from the spot right under the
// sun on the horizon through the foot, and ends where the light over the head hits the ground.

import { FAMILY, withFamily } from "./numbers.js";
import { getWideDither, step } from "../engine/math.js";

// In units. How far apart the rows of the sky are for one degree of sun: the higher, the shorter the shadows at noon.
const VIEW_DISTANCE = 470;
// A high sun is higher than our view shows, so it stands this much higher still.
const HIGH_SUN = 1.7;
// A very low sun would give shadows without an end.
const LOWEST_LIGHT = 44;

// A night with no moon has no shadows (see the moon in getHour), so any place does for its light.
const NO_LIGHT = { x: 320, height: 32 };

// The light that throws shadows: { x, height, horizon }, in pixels. horizon: its row, in units.
export function getShadowLight(sky, unit, horizon) {
  const { x, height: degrees } = sky.light ?? NO_LIGHT;
  const rise = VIEW_DISTANCE * Math.tan((Math.max(0, degrees) * Math.PI) / 180);
  const height = Math.max(LOWEST_LIGHT, rise * (1 + HIGH_SUN * step(degrees, 10, 34)));
  return { x: x * unit, height: height * unit, horizon: horizon * unit };
}

// Calls mark(x, y) for each pixel of the ground, from fromRow to toRow, that lies in the shadow of a figure.
// box: { left, width, height, foot }. isSolid(column, line) tells if the figure has a pixel there.
export function castShadow(light, box, isSolid, fromRow, toRow, mark) {
  const { left, width, height, foot } = box;
  for (let y = Math.max(fromRow, foot + 1); y < toRow; y++) {
    const away = (y - light.horizon) / (foot - light.horizon);
    const line = height - 1 - Math.floor(light.height * (1 - 1 / away));
    if (line < 0) {
      return;
    }
    const fromX = Math.floor(light.x + (left - light.x) * away);
    const toX = Math.ceil(light.x + (left + width - light.x) * away);
    for (let x = fromX; x <= toX; x++) {
      const column = Math.floor(light.x + (x + 0.5 - light.x) / away - left);
      if (isSolid(column, line)) {
        mark(x, y);
      }
    }
  }
}

// The dark spot right under a thing, at any hour: it makes it stand on the ground. Its edge is loose pixels, like the
// grass around it.
export function castContact(centerX, foot, radius, mark) {
  const flat = Math.max(1.2, radius * 0.24);
  for (let y = Math.floor(foot - flat); y <= foot + flat; y++) {
    const half = radius * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - foot) / flat) ** 2));
    for (let x = Math.round(centerX - half); x < centerX + half; x++) {
      const far = Math.hypot((x + 0.5 - centerX) / radius, (y + 0.5 - foot) / flat);
      if (far < 0.55 + 0.5 * getWideDither(x, y)) {
        mark(x, y);
      }
    }
  }
}

// Under the middle of what touches the ground: { x, radius } from the left edge of a thing.
function getContact({ numbers, width, height }, unit) {
  const row = numbers.subarray((height - 2 * unit) * width, (height - 2 * unit + 1) * width);
  const left = row.findIndex((number) => number > 0);
  const right = row.findLastIndex((number) => number > 0);
  return { x: (left + right + 1) / 2, radius: (right - left) * 0.7 + 3 * unit };
}

// The shadows of all things that stand still, laid into the numbers of the ground: { shown, isShaded(x, y) }.
export function makeGroundShadows(ground, unit) {
  const shown = new Uint16Array(ground.numbers.length);
  // Where a tree throws its shadow: who walks there is in the shade too.
  const shade = new Uint8Array(ground.numbers.length);

  function getPlace(x, y) {
    const column = x + ground.spare;
    const row = y - ground.top;
    if (column < 0 || column >= ground.width || row < 0 || row >= ground.height) {
      return -1;
    }
    return row * ground.width + column;
  }

  function update(light, things) {
    shown.set(ground.numbers);
    shade.fill(0);
    const mark = (family, isTree) => (x, y) => {
      const i = getPlace(x, y);
      if (i < 0 || ground.numbers[i] === 0) {
        return;
      }
      shown[i] = withFamily(ground.numbers[i], family);
      if (isTree) {
        shade[i] = 1;
      }
    };
    for (const thing of things) {
      const box = {
        left: thing.left,
        width: thing.width,
        height: thing.height,
        foot: thing.foot * unit,
      };
      castShadow(
        light,
        box,
        thing.isSolid,
        ground.top,
        ground.top + ground.height,
        mark(FAMILY.shadow, thing.height > 70 * unit),
      );
    }
    for (const thing of things) {
      const contact = getContact(thing, unit);
      castContact(
        thing.left + contact.x,
        thing.foot * unit,
        contact.radius,
        mark(FAMILY.contact, false),
      );
    }
  }

  function isShaded(x, y) {
    const i = getPlace(x, y);
    return i >= 0 && shade[i] === 1;
  }

  return { shown, update, isShaded };
}
