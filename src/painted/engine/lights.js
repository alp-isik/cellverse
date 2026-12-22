// The lights of a frame for the screen: the lamps, and what shines on the water.

import { clamp } from "./math.js";

const QUIET = [0, 0, 0, 0];

// view.lamps as lists for shaders.js. The far ones go with the far shore, the near ones with the ground at their foot.
export function getLamps(lamps, shifts, unit) {
  const move = ([x, y, width, height], isFar) => [
    x + (isFar ? shifts.farShore : shifts.getRow(y)) / unit,
    y,
    width,
    height,
  ];
  return {
    uHalo: lamps.map(({ halo, isFar }) => move(halo, isFar)),
    uPool: lamps.map(({ pool, isFar }) => move(pool, isFar)),
    uLampPower: lamps.map(({ power, isFar }) => [...power, isFar ? 1 : 0]),
  };
}

// The light on the water: of the sun or the moon, and of the lamps.
export function getPaths(view, sky, hour, shifts, unit) {
  const paths = [];
  const looks = [];
  if (hour.lightStrength > 0.05) {
    const size = 0.5 + 0.5 * hour.lightStrength;
    paths.push([sky.light.x, 0, (7 + 7 * hour.lowSun) * size, (40 + 26 * hour.lowSun) * size]);
    looks.push([0.95 * Math.min(1, hour.lightStrength * 1.6), 1]);
  }
  if (hour.lamp > 0.05) {
    for (const { x, top, far, near, fill, isFar } of view.lampPaths) {
      paths.push([
        x + (isFar ? shifts.farShore : shifts.getRow(view.water.top + top)) / unit,
        top,
        far,
        near,
      ]);
      looks.push([fill, 0]);
    }
  }
  while (paths.length < 4) {
    paths.push(QUIET);
    looks.push([0, 0]);
  }
  return { uPath: paths, uPathLook: looks };
}

// How much mist lies over the land: most of it in the morning, and less in the wind.
export function getMistAmount({ sky, weather }, hour) {
  const isMorning = sky.hour < sky.sunTimes.solarNoon;
  const morning = isMorning ? clamp(1.25 - Math.abs(sky.sunHeight - 6) / 16) : 0;
  const calm = 1 - 0.6 * Math.min(1, weather.wind * 0.5);
  return (0.05 + 1.05 * morning + 0.4 * hour.night + 0.22 * hour.lowSun) * calm;
}
