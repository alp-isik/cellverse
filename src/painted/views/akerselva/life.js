// What moves at the falls of the Akerselva: the water, its spray, the wind in the trees, and leaves in autumn. Nobody is there but us.

import { getLights } from "../../cities/oslo/oslo.js";
import { getNoise, getRandom, step } from "../../engine/math.js";
import { MODE } from "../../whole/kinds.js";
import { drawLeaves } from "../../whole/leaves.js";

export { FALLS as WATER } from "./water.js";

// Where the falls come down: the middle of each one, how wide it is, and how many clouds of drops it throws up.
const FEET = [
  { x: 160, wide: 50, puffs: 3 },
  { x: 325, wide: 120, puffs: 7 },
  { x: 434, wide: 30, puffs: 2 },
];
const FOOT = 289;
const FAR = 0.3;

// Much water when the snow melts in spring and after rain, less in a dry summer and in the frost. 1 is a summer day.
export function getFlow({ season, weather }) {
  const melt = 1 - step(season.at, 0.3, 1.1);
  return Math.min(1.5, 1 + 0.4 * melt + 0.3 * weather.rain - 0.15 * season.ice);
}

export function makeLife({ stage }) {
  // Clouds of fine drops rise at the foot and drift with the wind.
  function drawSpray({ time, season, getCarry }, flow) {
    FEET.forEach(({ x, wide, puffs }, number) => {
      for (let i = 0; i < puffs; i++) {
        const id = number * 20 + i;
        const long = 2.6 + 2 * getRandom(id, 1);
        const turn = time / long + getRandom(id, 2);
        const share = turn - Math.floor(turn);
        const seed = (Math.floor(turn) % 9973) * 13 + id;
        const carry = (16 * getCarry(x, time - share * long)) / long;
        stage.add({
          piece: i % 2 === 0 ? "cloudSoft" : "cloudRagged",
          x: x + wide * (getRandom(seed, 3) - 0.5) + carry,
          foot: FOOT + 4 - (5 + 12 * getRandom(seed, 4)) * share,
          far: FAR,
          mode: MODE.smoke,
          size: (0.12 + 0.3 * share) * (0.8 + 0.4 * getRandom(seed, 5)),
          alpha: 0.3 * flow * Math.min(1, share * 5) * (1 - share) * (1 - 0.6 * season.ice),
        });
      }
    });
  }

  function draw(now) {
    const { time, clock, season } = now;
    const flow = getFlow(now);
    drawSpray(now, flow);
    if (season.leavesFall) {
      drawLeaves(
        stage,
        { count: 14, area: { left: 20, right: 560, top: 50, bottom: 320 }, far: [0.1, 0.28] },
        now,
      );
    }
    // The falls never stop, and they are loud.
    const roar = getNoise(time * 1.7, 4);
    return {
      values: {
        uFlow: flow,
        uCalm: 0.6,
        uFogMirror: 0.9,
        uLitSorts: getLights(clock, time),
      },
      sounds: {
        water: { volume: (0.12 + 0.05 * roar) * flow, hertz: 620 + 380 * roar, deep: 0.12 },
        leaves: 0.4,
      },
    };
  }

  return { draw };
}
