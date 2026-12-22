// A shower that hangs far away over the land, under its own dark cloud, and moves with the wind.

import { getNoise, step } from "../engine/math.js";
import { MODE } from "./kinds.js";

const COLOR = [0.42, 0.5, 0.6];
// Many thin curtains lie over each other, so it has no edge.
const CURTAINS = 40;

// top and foot: the rows where the rain leaves its cloud and where it reaches the land, at the horizon. amount: how much of
// it there is, from 0 to 1.
export function drawShower(stage, { top, foot, amount }, { cloudTravel, weather, hour }) {
  const strength = amount * step(weather.clouds, 0.2, 0.5);
  if (strength === 0 || weather.fog > 0.3) {
    return;
  }
  const x = ((((330 + cloudTravel * 0.3) % 760) + 760) % 760) - 60;
  const alpha = strength * (1 - 0.5 * hour.night);
  for (let i = 0; i < CURTAINS; i++) {
    const at = x + (i - 19.5) * 2;
    const thick = 0.5 + 0.5 * getNoise(cloudTravel * 0.2 + i * 0.3, 71);
    stage.addLine(
      { x: at, y: top },
      { x: at - 9, y: foot },
      {
        width: 11,
        color: COLOR,
        far: 1,
        alpha: 0.075 * alpha * thick * (1 - Math.abs(i - 19.5) / 21),
      },
    );
  }
  const cloud = { piece: "cloudLow", x: x + 2, foot: top + 8, size: 0.72 };
  stage.add({ ...cloud, far: 1, mode: MODE.cloud, alpha });
}
