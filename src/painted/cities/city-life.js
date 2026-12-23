// What the views of any city share: the lights of its homes, offices and halls by the hour, its lamps, the glow of the city in
// the sky, and how wet its stones are.

import { DAY_SECONDS, clamp, getNoise } from "../engine/math.js";

// The lamps of the streets and quays: warm white, the same in the lamp, on the ground and in the water.
export const STREET_LIGHT = [1, 0.8, 0.52];
// How many windows have a light on, by the hour. People go to bed from 22 on, and get up early.
const HOMES = [
  [0, 0.26],
  [1, 0.09],
  [3, 0.04],
  [5, 0.07],
  [6, 0.2],
  [7, 0.48],
  [8.5, 0.34],
  [15, 0.34],
  [16, 0.48],
  [17.5, 0.62],
  [20, 0.68],
  [22, 0.6],
  [23, 0.4],
  [24, 0.26],
];
// Most offices are dark after 20, and on a floor here and there somebody cleans or works late.
const OFFICES = [
  [0, 0.05],
  [5, 0.05],
  [6.5, 0.24],
  [8, 0.72],
  [16, 0.75],
  [17, 0.58],
  [18.5, 0.4],
  [20, 0.26],
  [22, 0.16],
  [24, 0.05],
];
// The big halls, like the one of the Opera: full until midnight, then only some of the lamps.
const HALLS = [
  [0, 1],
  [0.5, 0.8],
  [1, 0.3],
  [6, 0.3],
  [7.5, 1],
  [24, 1],
];

function follow(line, clock) {
  const next = line.findIndex(([hour]) => hour > clock);
  const [[from, few], [to, many]] = [line[next - 1], line[next]];
  return few + ((many - few) * (clock - from)) / (to - from);
}

// The lights of each sort of house now, for uLitSorts: [homes, offices, halls]. time: in seconds, for the day of the week.
export function getLights(clock, time) {
  const weekday = (Math.floor(time / DAY_SECONDS) + 4) % 7;
  const isWeekend = weekday === 0 || weekday === 6;
  return [
    follow(HOMES, clock),
    follow(OFFICES, clock) * (isWeekend ? 0.15 : 1),
    follow(HALLS, clock),
  ];
}

// How strong the marble and the towers are lit from below.
export const getFloodLight = (clock) => follow(HALLS, clock);

// The light of a big city lies low in the clear sky over it. Clouds have a light of their own (cityGlow in a view).
const GLOW = [0.95, 0.68, 0.46];
export function drawCityGlow(stage, { columns, y, radius }, { hour, weather }) {
  const strength = hour.night * hour.lamp * 0.09 * (1 - weather.cover) * (1 - weather.fog);
  if (strength <= 0) {
    return;
  }
  for (const x of columns) {
    stage.addGlow({ x, y, radius, color: GLOW, far: 0.99, alpha: strength, star: 0 });
  }
}

// The lamps of a view at night. lamps: [{ x, y, far, radius }]. fog and rain: how much each one spreads the light.
export function drawLamps(stage, lamps, look, { hour, weather }) {
  if (hour.lamp <= 0) {
    return;
  }
  const { color = STREET_LIGHT, alpha, star, fog, rain } = look;
  const spread = 1 + fog * weather.fog + rain * weather.rain;
  for (const { x, y, far, radius } of lamps) {
    stage.addGlow({ x, y, far, color, star, radius: radius * spread, alpha: alpha * hour.lamp });
  }
}

// The light of a lamp on the water is never quite still. i: the number of the lamp.
export const getFlicker = (time, i) => 0.94 + 0.06 * getNoise(time * 0.7, i);

// How wet stone and planks are: rain, dew at night, and a few damp places by day.
export function getWet({ hour, weather }) {
  const dew = 0.06 + 0.36 * hour.night + 0.12 * weather.cover;
  return clamp(Math.max(weather.rain * 1.4, dew, 0.55 * weather.fog, 0.6 * weather.snow));
}
