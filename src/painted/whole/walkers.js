// The people and the dog of a whole painting, as big as the view needs them. A pixel of a figure says which material it
// is and how light. A row of the palettes gives each material its color, so one figure can be many people.

import { mix, scale, toRgb } from "../engine/math.js";
import { CLOTHES, LOOKS, SLOTS } from "../lake-engine/life/figures.js";
import { getFloorDepth } from "./floor.js";
import { MODE } from "./kinds.js";

// The figures are this many units tall in their sheet, an adult.
const ADULT = 41;
const HIKERS = { hikerMan: "man", hikerWoman: "woman" };
const RUCKSACK = "#d8782e";
// People who a view also shows painted, in the same clothes, and people of the rice fields: { name of the look: [figure,
// colors] }.
const TWINS = {
  beachMan: [
    "hikerMan",
    { top: "#f4f2ec", bottom: "#b48a48", accent: "#7a6e3c", shoes: "#c98f63" },
  ],
  beachWoman: ["woman", { top: "#f6f4f4", bottom: "#f0eef4", hair: "#5a3420", shoes: "#e0aa80" }],
  fieldMan: ["man", { face: "#a06a42", top: "#5f8f6a", bottom: "#4a4a54", shoes: "#3a3230" }],
  fieldWoman: [
    "woman",
    { face: "#b07a50", hair: "#1e1614", top: "#e8a83a", bottom: "#3a4460", shoes: "#5a4634" },
  ],
  fieldBoy: ["olderBoy", { face: "#b07a50", hair: "#1e1614", top: "#f2efe6", bottom: "#33456a" }],
  // The girl who flies her kite on the steppe, in the clothes of her painted picture.
  steppeGirl: ["girl", { top: "#b5302c", bottom: "#3c5c8c", hair: "#2c1c14", shoes: "#c9c2ba" }],
  kiteGirl: ["girl", { top: "#f6cc58", bottom: "#f0c04a", hair: "#5a3420", shoes: "#e8b088" }],
};
const LEASH = [0.72, 0.23, 0.2];
// A frame of a walk is this many units of the way of an adult.
const UNITS_PER_FRAME = 2;
const UNITS_PER_METER = 23.4;

const getLook = (name) =>
  name in HIKERS ? { ...LOOKS[HIKERS[name]], accent: RUCKSACK } : LOOKS[name];

// The colors of one look: tones from dark to light for each slot, and nothing at 0.
function getColors(look, isCold, tones) {
  const worn = { arm: look.face, leg: look.face, ...look, ...(isCold ? look.cold : {}) };
  if (isCold && look.cold?.top) {
    Object.assign(worn, { arm: worn.top, leg: worn.bottom });
  }
  const colors = [[0, 0, 0]];
  for (const slot of SLOTS) {
    const base = toRgb(worn[slot] ?? "#806040");
    for (let tone = 0; tone < tones; tone++) {
      const t = tone / (tones - 1);
      // Dark tones lean to blue, light ones to yellow, like paint.
      colors.push(
        t < 0.62
          ? mix(scale(base, 0.36, 0.34, 0.46), base, t / 0.62)
          : mix(base, mix(base, [255, 246, 226], 0.5), (t - 0.62) / 0.38),
      );
    }
  }
  return colors;
}

// art.walkerList: { unit, tones, figures }. Its art, shared/large/walkers.*, has no tool in this repo. Gives draw and getHand, or null when
// none of them shows: then the list is not loaded (see art.js).
// horizon: the row of the horizon.
export function makeWalkers({ stage, art, screen, horizon }) {
  if (art.walkerList === undefined) {
    return null;
  }
  const { unit, tones, figures } = art.walkerList;
  const rows = new Map();
  const bytes = [];

  function addRow(key, colors) {
    rows.set(key, rows.size);
    colors.forEach((color) => bytes.push(...color.map(Math.round), 255));
  }

  for (const name of Object.keys(figures)) {
    const look = getLook(name);
    const sets = [[look.top, look.bottom], ...(CLOTHES[HIKERS[name] ?? name] ?? [])];
    sets.forEach(([top, bottom], i) =>
      addRow(`${name} ${i}`, getColors({ ...look, top, bottom }, false, tones)),
    );
    addRow(`${name} cold`, getColors(look, true, tones));
  }
  for (const [name, [figure, own]] of Object.entries(TWINS)) {
    addRow(`${name} 0`, getColors({ ...getLook(figure), ...own }, false, tones));
    addRow(`${name} cold`, getColors({ ...getLook(figure), ...own }, true, tones));
  }
  screen.setPalettes(Uint8Array.from(bytes), SLOTS.length * tones + 1);

  // actor: { name, pose, meters (how far it has walked), side, x, foot, adult (how tall an adult is here), far, clothes,
  // isCold }.
  function getPicture({ name, pose, meters = 0, adult }) {
    const own = figures[TWINS[name]?.[0] ?? name];
    const frames = own[pose] ?? own.walk;
    const size = adult / ADULT;
    const frame = Math.floor((meters * UNITS_PER_METER) / UNITS_PER_FRAME);
    return { box: frames[((frame % frames.length) + frames.length) % frames.length], size };
  }

  // Where the hand is, in units: for a leash or a kite string.
  function getHand(actor) {
    const { box, size } = getPicture(actor);
    return {
      x: actor.x + (box.hand[0] / unit) * size * actor.side,
      y: actor.foot + (box.hand[1] / unit) * size,
    };
  }

  // mirror: how strong its mirror image in wet ground is. shadow: how strong the shadow is, and lean where it falls.
  function draw(actor, { mirror = 0, shadow = 0, lean = 0 } = {}) {
    const { x, foot, side, far, name, clothes = 0, isCold = false, alpha = 1 } = actor;
    const { box, size } = getPicture(actor);
    const sets = (CLOTHES[HIKERS[name] ?? name]?.length ?? 0) + 1;
    const width = (box.width / unit) * size;
    const height = (box.height / unit) * size;
    const figure = {
      box,
      x: x + ((box.left + box.width / 2) / unit) * size * side,
      foot,
      width,
      height,
      far,
      side,
      palette: rows.get(isCold ? `${name} cold` : `${name} ${clothes % sets}`),
    };
    // What lies on the ground in front of the feet is as near as the ground there.
    const getLying = (reach) => ({
      far: getFloorDepth(foot + reach, horizon),
      order: far,
    });
    if (mirror > 0) {
      stage.addFigure({
        ...figure,
        ...getLying(height),
        height: -height,
        mode: MODE.mirror,
        alpha: mirror * alpha,
      });
    }
    if (shadow > 0) {
      const shape = { height: -height * 0.24, lean, mode: MODE.shadow, alpha: shadow * alpha };
      stage.addFigure({ ...figure, ...getLying(height * 0.24), ...shape });
    }
    stage.addFigure({ ...figure, mode: MODE.plain, alpha });
  }

  // The leash hangs in a bow from the hand to the collar.
  function drawLeash(owner, dog) {
    const from = getHand(owner);
    const to = getHand(dog);
    const steps = 9;
    const at = (i) => {
      const t = i / steps;
      const hang = 0.5 * owner.adult * t * (1 - t) ** 3;
      return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t + hang };
    };
    for (let i = 0; i < steps; i++) {
      stage.addLine(at(i), at(i + 1), { width: 0.6, color: LEASH, far: owner.far });
    }
  }

  // Everybody of a stroll, with the leash of a dog. getGround gives the mirror image and the shadow of each one.
  function drawAll(actors, getGround = () => ({})) {
    for (const actor of actors) {
      draw(actor, getGround(actor));
      if (actor.owner) {
        drawLeash(actor.owner, actor);
      }
    }
  }

  return { draw, drawAll, getHand, drawLeash };
}
