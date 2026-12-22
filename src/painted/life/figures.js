// The painted people and the dog. A pixel of a figure says which material it is and how light. A look gives each
// material its color, so one figure can be many people. In the cold the bare arms and legs get the color of the cloth.

import { FAMILY, LAYER, MOST_RAMPS, RAMP_TONES, getNumber } from "../engine/numbers.js";
import { castContact, castShadow } from "../engine/shadows.js";

// The slots of a figure, in the order of puppet.py.
export const SLOTS = ["face", "hair", "top", "bottom", "accent", "shoes", "arm", "leg"];
// accent: a cap, a bag or a rucksack. cold: what changes when it is cold.
export const LOOKS = {
  man: {
    face: "#a8734c",
    hair: "#2a1e18",
    top: "#f2efe6",
    bottom: "#b89f76",
    accent: "#c8a26a",
    shoes: "#4a4450",
    umbrella: "#2f5a8a",
    cold: { top: "#4a6a52", bottom: "#4a4a58" },
  },
  woman: {
    face: "#e0aa80",
    hair: "#6a4028",
    top: "#efe3d0",
    bottom: "#3f8a72",
    accent: "#e8c040",
    shoes: "#8a5a3a",
    umbrella: "#c8423a",
    cold: { top: "#a8483e", bottom: "#4a3a52" },
  },
  dad: {
    face: "#f0c09a",
    hair: "#4a3626",
    top: "#3f7fc4",
    bottom: "#5a5a62",
    accent: "#c8a26a",
    shoes: "#3a2a22",
    umbrella: "#3a3a46",
    cold: { top: "#33506e", bottom: "#46464e" },
  },
  boy: {
    face: "#f0c09a",
    hair: "#c8923a",
    top: "#e8b832",
    bottom: "#3f5a80",
    accent: "#c8a26a",
    shoes: "#d8d4d0",
    umbrella: "#e8c23a",
    cold: { top: "#c8642a" },
  },
  girl: {
    face: "#f0c09a",
    hair: "#4a3020",
    top: "#f4e4e0",
    bottom: "#d8607e",
    accent: "#c8a26a",
    shoes: "#b84a5a",
    umbrella: "#e06a8a",
    cold: { top: "#8a5aa8", bottom: "#4a4068" },
  },
  olderBoy: {
    face: "#c98f63",
    hair: "#241a16",
    top: "#e07038",
    bottom: "#4a5468",
    accent: "#3f8fa8",
    shoes: "#3a3a44",
    umbrella: "#3f7fc4",
    cold: { top: "#3a6a8a" },
  },
  olderMan: {
    face: "#ecb890",
    hair: "#d8d4cc",
    top: "#9ab0c4",
    bottom: "#8a7a5e",
    accent: "#8a7f6a",
    shoes: "#5a4030",
    umbrella: "#2a2a32",
    cold: { top: "#5a5a4a" },
  },
  olderWoman: {
    face: "#e8b490",
    hair: "#d4d0d0",
    top: "#b88aa8",
    bottom: "#50587a",
    accent: "#d8b87c",
    shoes: "#4a3a3a",
    umbrella: "#6a3a5a",
    cold: { top: "#7a3a4e", bottom: "#40465e" },
  },
  dog: {
    face: "#a8784a",
    hair: "#b98a58",
    top: "#b98a58",
    bottom: "#b98a58",
    accent: "#c8423a",
    shoes: "#2a2422",
    umbrella: "#2a2422",
    cold: {},
  },
};
// Other clothes for another day: [top, bottom] by name. The first set is the one in LOOKS.
export const CLOTHES = {
  man: [
    ["#d8643a", "#4a5468"],
    ["#5f8f6a", "#c8b896"],
    ["#2f4a6a", "#8a8478"],
  ],
  woman: [
    ["#e8c23a", "#3a5a86"],
    ["#f0a8a0", "#5a4a6a"],
    ["#8fc0c8", "#c85a4a"],
  ],
  dad: [
    ["#c8553a", "#4a4238"],
    ["#7a9a5a", "#3f4a5e"],
    ["#e8dcc0", "#6a5a48"],
  ],
  boy: [
    ["#5aa0c8", "#6a5a48"],
    ["#d8483a", "#3a3f4e"],
    ["#7ab85a", "#5a6a86"],
  ],
  girl: [
    ["#f2d25a", "#5a8ac8"],
    ["#b8d8e8", "#8a5aa8"],
    ["#f0a080", "#3f8a72"],
  ],
  olderBoy: [
    ["#4f9a5a", "#c8b896"],
    ["#f2efe6", "#3f5a80"],
    ["#8a5aa8", "#4a4a54"],
  ],
  olderMan: [
    ["#c8b088", "#5a5a62"],
    ["#6a8a6a", "#4a4438"],
    ["#e0d8c8", "#7a6248"],
  ],
  olderWoman: [
    ["#e8e0d0", "#8a4a58"],
    ["#6a9ab0", "#5a4a3e"],
    ["#d8a070", "#3f5a5a"],
  ],
};
const LEASH = "#b83a34";
// The umbrella over the head, in units.
const UMBRELLA = { width: 25, height: 8, handle: 15 };

// An adult is 41 units tall between the 2 rows of the path of the view. Farther away, people are smaller.
export function makeFigures(figures, unit, { horizon, path }) {
  const pathRow = (path.right + path.left) / 2;
  const ramps = [];
  const looks = {};
  for (const [name, look] of Object.entries(LOOKS)) {
    const sets = [[look.top, look.bottom], ...(CLOTHES[name] ?? [])].map(([top, bottom]) => ({
      ...look,
      top,
      bottom,
    }));
    looks[name] = {
      warm: sets.map((set) => getNumbers(set, false)),
      cold: getNumbers(look, true),
      umbrella: getRamp(look.umbrella),
    };
  }
  const leash = getRamp(LEASH) + 4;
  const handle = getRamp("#6a5a4a") + 3;
  const drawn = new Map();

  function getRamp(color) {
    if (!ramps.includes(color)) {
      ramps.push(color);
    }
    if (ramps.length > MOST_RAMPS) {
      throw new Error("Too many colors for people: " + ramps.length);
    }
    return getNumber(LAYER.people, ramps.indexOf(color) * RAMP_TONES);
  }

  // The number for each value of a figure in this look.
  function getNumbers(look, isCold) {
    const worn = { arm: look.face, leg: look.face, ...look, ...(isCold ? look.cold : {}) };
    if (isCold && look.cold.top) {
      Object.assign(worn, { arm: worn.top, leg: worn.bottom });
    }
    return Uint16Array.from({ length: SLOTS.length * RAMP_TONES + 1 }, (_, value) =>
      value === 0 ? 0 : getRamp(worn[SLOTS[(value - 1) >> 3]]) + ((value - 1) % RAMP_TONES),
    );
  }

  // One frame of a pose, facing right (side 1) or left (-1): its pixels as { x, y, value, family } in one flat list.
  function getFrame(name, pose, index, side) {
    const key = `${name} ${pose} ${index} ${side}`;
    if (!drawn.has(key)) {
      drawn.set(key, prepare(figures[name][pose][index], side));
    }
    return drawn.get(key);
  }

  function prepare(frame, side) {
    const { width, height, colors, left, hand } = frame;
    const read = (x, y) =>
      x >= 0 && x < width && y >= 0 && y < height
        ? colors[y * width + (side > 0 ? x : width - 1 - x)]
        : 0;
    const pixels = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const value = read(x, y);
        if (value === 0) {
          continue;
        }
        const family =
          read(x + 1, y) === 0
            ? FAMILY.rimRight
            : read(x - 1, y) === 0
              ? FAMILY.rimLeft
              : FAMILY.plain;
        pixels.push(x, y, value, getNumber(0, 0, family));
      }
    }
    return {
      pixels: Int32Array.from(pixels),
      width,
      height,
      left: side > 0 ? left : -left - width,
      hand: hand && { x: hand[0] * side, y: hand[1] },
      isSolid: (x, y) => read(x, y) > 0,
    };
  }

  // The painted sizes of a figure: "man", "man@0.7" ... The one that fits the row of the feet.
  function getSizeName(name, foot) {
    const wanted = (foot - horizon) / (pathRow - horizon);
    let best = name;
    let least = Math.abs(1 - wanted);
    for (const other of Object.keys(figures)) {
      const [base, size] = other.split("@");
      if (base !== name || size === undefined || Math.abs(Number(size) - wanted) >= least) {
        continue;
      }
      least = Math.abs(Number(size) - wanted);
      best = other;
    }
    return best;
  }

  // Gets the frame for an actor: { name, pose, walked (units), side, foot }. The feet stay on their spot: each frame
  // of a walk is one unit further.
  function getPicture({ name, pose, walked = 0, seconds = 0, side, foot }) {
    const size = getSizeName(name, foot);
    const frames = figures[size][pose];
    let index = 0;
    if (pose === "walk" || pose === "hold") {
      index = Math.floor(walked) % frames.length;
    }
    if (pose === "throw") {
      index = getThrowFrame(seconds, frames.length);
    }
    return getFrame(size, pose, index, side);
  }

  // A throw takes a second. Then the hand rests at the bag for some seconds.
  function getThrowFrame(seconds, count) {
    const round = seconds % 4.2;
    return round < 1.1 ? Math.min(count - 1, Math.floor((round / 1.1) * count)) : 0;
  }

  // Gives the place of the hand, or null. actor: { name, pose, x, foot, side, walked, lift, isCold, hasUmbrella, leashTo }, in units.
  function draw(field, actor, { isShaded, shift }) {
    const picture = getPicture(actor);
    const x = Math.round(actor.x * unit) + shift;
    const foot = Math.round(actor.foot * unit);
    const lift = (actor.lift ?? 0) * unit;
    const left = x + picture.left;
    const top = foot - lift - picture.height;
    if (
      !field.mark(
        left - 14 * unit,
        top - 10 * unit,
        picture.width + 28 * unit,
        picture.height + 12 * unit,
      )
    ) {
      return null;
    }
    const look = looks[actor.look ?? actor.name];
    const numbers = actor.isCold ? look.cold : look.warm[(actor.clothes ?? 0) % look.warm.length];
    const shades = Array.from({ length: picture.width }, (_, column) =>
      isShaded(left + column - shift, foot),
    );
    const { pixels } = picture;
    for (let i = 0; i < pixels.length; i += 4) {
      const family = shades[pixels[i]] ? getNumber(0, 0, FAMILY.shadow) : pixels[i + 3];
      field.put(left + pixels[i], top + pixels[i + 1], numbers[pixels[i + 2]] | family, actor.foot);
    }
    const hand = picture.hand ? { x: x + picture.hand.x, y: foot - lift + picture.hand.y } : null;
    if (actor.hasUmbrella) {
      drawUmbrella(field, looks[actor.look ?? actor.name].umbrella, hand, top, actor);
    }
    return hand;
  }

  function drawShadow(field, actor, { light, shift }) {
    const picture = getPicture(actor);
    const x = Math.round(actor.x * unit);
    const foot = Math.round(actor.foot * unit);
    const lift = (actor.lift ?? 0) * unit;
    const box = {
      left: x + picture.left,
      width: picture.width,
      height: picture.height + lift,
      foot,
    };
    const bottom = field.still.length;
    if (light !== null) {
      const reach = 60 * unit;
      field.mark(box.left + shift - reach, foot, box.width + 2 * reach, 60 * unit);
      castShadow(light, box, picture.isSolid, foot, Math.min(foot + 60 * unit, bottom), (px, py) =>
        field.shade(px + shift, py, FAMILY.shadow),
      );
    }
    if (lift > 0) {
      return;
    }
    const radius = picture.width * 0.3;
    field.mark(x + shift - radius - 2, foot - 4 * unit, 2 * radius + 4, 8 * unit);
    castContact(x, foot, radius, (px, py) => field.shade(px + shift, py, FAMILY.contact));
  }

  // A dome of 6 panels over the head, on a thin handle down to the hand.
  function drawUmbrella(field, ramp, hand, headTop, { foot, side }) {
    const size = (foot - horizon) / (pathRow - horizon);
    const half = Math.round((UMBRELLA.width * unit * size) / 2);
    const height = Math.round(UMBRELLA.height * unit * size);
    const rim = headTop - 1 * unit;
    const middle = hand.x - side * unit;
    for (let y = rim; y < hand.y; y++) {
      for (let x = 0; x < unit; x++) {
        field.put(middle + x, y, handle, foot);
      }
    }
    for (let line = 0; line <= height; line++) {
      const share = 1 - line / height;
      const wide = Math.round(half * Math.sqrt(Math.max(0, 1 - share * share)));
      for (let x = -wide; x <= wide; x++) {
        const across = x / half;
        // The cloth hangs between the ribs in a bow.
        const rib = Math.abs((((across + 1) * 2.5) % 1) - 0.5) * 2;
        if (line === height && rib < 0.35) {
          continue;
        }
        const tone =
          6 -
          Math.round(3.4 * (line / height) * (0.6 + 0.4 * Math.abs(across))) -
          (rib > 0.86 ? 1 : 0) +
          (across * side < -0.3 ? -1 : 0);
        field.put(middle + x, rim - height + line, ramp + Math.max(1, Math.min(7, tone)), foot);
      }
    }
  }

  // The leash hangs in a bow from the hand to the collar.
  function drawLeash(field, from, to, foot) {
    const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1);
    if (steps > 90 * unit) {
      return;
    }
    field.mark(
      Math.min(from.x, to.x),
      Math.min(from.y, to.y) - 1,
      Math.abs(to.x - from.x) + 1,
      Math.abs(to.y - from.y) + 8 * unit,
    );
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = from.y + (to.y - from.y) * t + 22 * unit * t * (1 - t) ** 3;
      field.put(Math.round(from.x + (to.x - from.x) * t), Math.round(y), leash, foot);
    }
  }

  return { ramps, draw, drawShadow, drawLeash };
}
