// The wind blows loose snow over the ground in long low streaks.

import { WIDTH } from "../engine/grid.js";
import { clamp, getRandom, step } from "../engine/math.js";
import { MODE } from "./kinds.js";

const STREAKS = 40;
// In meters for each second of a normal wind.
const STREAK_SPEED = 6.2;

// top and bottom: the rows of the ground where it blows. floor: see standing.js.
export function drawBlowingSnow(stage, floor, { top, bottom }, now) {
  const { time, windTravel, windSide, weather, season, getWind, hour } = now;
  const power = step(season.snow, 0.2, 0.6) * step(weather.wind, 0.7, 1.7);
  if (power === 0) {
    return;
  }
  for (let i = 0; i < STREAKS; i++) {
    const foot = top + (bottom - top) * getRandom(i, 111) ** 1.6;
    const meter = floor.getMeter(foot);
    const way = 900;
    // It goes as far as the wind went: a new wind only changes the speed from now on.
    const along = ((getRandom(i, 112) * way + windTravel * STREAK_SPEED * meter) % way) - 130;
    const x = windSide < 0 ? WIDTH - along : along;
    stage.add({
      piece: i % 3 === 0 ? "streakLong" : "streakMiddle",
      x,
      foot: foot + 1.5 * Math.sin(time * 1.7 + i),
      far: floor.getFar(foot),
      mode: MODE.cloud,
      size: 0.05 + 0.017 * meter,
      stretch: 0.7,
      alpha: 0.5 * power * clamp(0.2 + getWind(x)) * (1 - 0.5 * hour.night),
    });
  }
}
