// What moves at Holmenkollen: the flag on the ski jump by day, the lights of the jump and of the city by night, and a few leaves in
// autumn. Nobody is there but us. It follows from the clock alone.

import { STREET_LIGHT, drawCityGlow, getFloodLight, getLights } from "../../cities/oslo/oslo.js";
import { drawFlag } from "../../whole/flag.js";
import { getDepth } from "../../whole/floor.js";
import { makeGulls } from "../../whole/gulls.js";
import { drawLeaves } from "../../whole/leaves.js";
import { FLAG, FLOODLIT, HORIZON, MASTS, PERCHES, WOOD } from "./places.js";

export { RIVER as WATER } from "../../whole/shaders/river.js";

// The sky glows over the middle of the city.
const CITY_GLOW = { columns: [330, 500, 620], y: 122, radius: 240 };
const WHITE = [0.92, 0.96, 1];
const BRICK_LIGHT = [1.02, 0.86, 0.6];
// The masts light the stadium and the bowl while people ski there.
const areMastsOn = (clock) => clock > 6.5 && clock < 22.5;
const LIGHT_POOLS = [
  ...FLOODLIT.map(({ x, y, radius, away }) => [x, y, radius, getDepth(away)]),
  [0, 0, 0, 0],
];

export function makeLife({ stage, art }) {
  const drawGulls = makeGulls(
    { stage, art, horizon: HORIZON },
    {
      count: 2,
      perches: PERCHES.map(({ x, y, away }) => ({
        x,
        y,
        far: getDepth(away) - 0.006,
        size: 0.12,
      })),
      sky: { left: 300, right: 600, top: 40, bottom: 160, far: getDepth(1.4), size: 0.5 },
    },
  );

  function drawPoleFlag(now) {
    // A flag comes down at sunset.
    if (now.hour.lamp >= 0.5) {
      return;
    }
    const place = { piece: "flag", x: FLAG.x + 0.5 * now.windSide, y: FLAG.y };
    drawFlag(stage, { ...place, far: getDepth(FLAG.away) - 0.004, size: 0.9 }, now);
  }

  function drawMasts({ hour, weather, clock }) {
    if (hour.lamp <= 0 || !areMastsOn(clock)) {
      return;
    }
    // Fog spreads the light.
    const spread = 1 + 0.9 * weather.fog + 0.3 * weather.rain;
    for (const { x, y, away, size } of MASTS) {
      const light = { x, y, color: WHITE, far: getDepth(away) - 0.01, star: 0.6 };
      stage.addGlow({ ...light, radius: 21 * size * spread, alpha: 0.62 * hour.lamp });
    }
  }

  function draw(now) {
    const { time, clock, season } = now;
    const masts = areMastsOn(clock) ? 1 : 0;
    const [homes, offices] = getLights(clock, time);
    drawCityGlow(stage, CITY_GLOW, now);
    drawPoleFlag(now);
    drawGulls(now);
    drawMasts(now);
    if (season.leavesFall) {
      drawLeaves(stage, { count: 7, area: WOOD, far: [getDepth(1.2), getDepth(2)] }, now);
    }
    return {
      values: {
        uLitSorts: [homes, offices, masts],
        uFloodLight: getFloodLight(clock),
        uFloodColor: WHITE,
        uFloodSoft: BRICK_LIGHT,
        uStreetLamps: LIGHT_POOLS,
        uStreetColor: WHITE.map((value) => value * masts),
        uStreakColor: STREET_LIGHT.map((value) => 0.92 * value),
        uFogMirror: 1,
        uCalm: 1,
      },
      sounds: { isSilentNight: true, leaves: 0.5 },
    };
  }

  return { draw };
}
