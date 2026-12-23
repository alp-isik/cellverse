// The lights of a frame for the screen: the lamps, and what shines on the water.

import { WIDTH } from "./grid.js";
import { clamp, mix, scale, step } from "./math.js";
import { getWindLine } from "./wind.js";

const QUIET = [0, 0, 0, 0];
const NO_BOLT = [0, 0, 0];

// A color from 0 to 1, as the shaders have it.
export const toLight = (color) => color.map((value) => value / 255);

// The sky and the weather of a frame, by their names in the shaders of both engines. state: see draw in lake-engine/scene.js.
export function getSkyValues(state, hour) {
  const { sky, weather, strike, time, aurora, carried } = state;
  return {
    uWind: getWindLine(time, weather.wind, weather.side),
    uWindSide: weather.side,
    uSlant: weather.slant,
    uBlown: carried.blown,
    uBands: hour.bands.map(toLight),
    uGlow: toLight(hour.glow),
    uSun: toLight(mix(hour.sun, [255, 226, 130], hour.lowSun * 0.4)),
    // The glow of the sun stays over the horizon for a while when it is down.
    uPower:
      (sky.isSun ? step(sky.sunHeight, -6, 0) : 0.42 * hour.lightStrength) *
      (1 - Math.min(1, weather.cover * 1.1)),
    uIsSun: sky.isSun,
    uLowSun: hour.lowSun,
    uBeams: hour.beams,
    uNight: hour.night,
    uCover: weather.cover,
    uDark: sky.isSun
      ? 0
      : step(hour.night, 0.25, 1) * (1 - Math.sqrt(sky.colors.lightStrength)) * (1 - weather.cover),
    ...getMoonLook(sky.moon),
    uAurora: aurora,
    // A shape under 0: no bolt, only light in the clouds.
    uBolt: strike === null ? NO_BOLT : [strike.x, strike.isInside ? -1 : strike.seed, strike.fade],
    uFlash: strike === null ? 0 : strike.flash,
    uMist: toLight(hour.mist),
    uFog: Math.max(weather.fog, weather.veil),
    // Fog rises from the ground. Rain and snow are in all of the air.
    uFogRise: Math.max(weather.fog, step(weather.veil, 0, 0.05)),
    uRain: weather.rain,
    uSnow: weather.snow,
    uHail: weather.hail,
    uLamp: hour.lamp,
    uPathColor: toLight(hour.light),
    ...getDeck(weather, carried, hour),
    ...getCloudColors(hour),
  };
}

// The moon near the horizon is yellow and red, like a low sun: from this height on it has its own color.
const PALE_HEIGHT = 16;
// The place of a disc that is not in the picture.
const NOWHERE = [WIDTH / 2, -2000, 1];

// The turn of its disc, as the cosine and sine for moonAt in shader-sky.js, and how red it is. The shader lights a growing moon on
// its right side and a shrinking one on its left, with its north up.
function getMoonLook({ phase, tilt, height }) {
  const turn = ((tilt - (phase < 0.5 ? 90 : 270)) * Math.PI) / 180;
  const low = 1 - step(height, -2, PALE_HEIGHT);
  return { uMoonPhase: phase, uMoonLook: [Math.cos(turn), Math.sin(turn), low] };
}

// A disc sinks behind the horizon in the last degrees, and does not go out over it.
const SINK_FROM = 4;
const SINK_AT = -0.83;

// The discs of the sun and the moon in a picture, for the shaders: { uDisc: the one that lights the land, uMoonDisc }, each
// as [x, y, radius]. getPlace: from { x, y, height, azimuth } to the middle of the disc over the horizon, [x, y].
export function getDiscs({ isSun, sun, moon }, getPlace, { sunRadius, moonRadius }) {
  const getDisc = (body, radius) => {
    const [x, y] = getPlace(body);
    const sunk = clamp((SINK_FROM - body.height) / (SINK_FROM - SINK_AT));
    return [x, y + sunk * (radius + 4), radius];
  };
  const uMoonDisc = moon.isUp ? getDisc(moon, moonRadius) : NOWHERE;
  return { uDisc: isSun ? getDisc(sun, sunRadius) : uMoonDisc, uMoonDisc };
}

// The deck of clouds closes the last holes between single clouds. A few white clouds in a blue sky have none.
const DECK_FROM = 0.42;
const DECK_FULL = 0.93;

// How much of the sky the deck closes, from 0 to 1.
export function getDeckShare(cover) {
  return clamp((cover - DECK_FROM) / (DECK_FULL - DECK_FROM));
}

function getDeck({ cover, rain, lumps, paleness }, { across }, { bands, night, cloud }) {
  const light = scale(mix(mix(bands[6], bands[7], 0.5), cloud.light, 0.5 * (1 - night)), 1.07);
  const dark = scale(mix(bands[1], cloud.shade, 0.35), 0.66, 0.71, 0.79);
  // The more it rains, the thicker the clouds.
  const thick = 1 - 0.26 * rain;
  return {
    // Its drift starts again after a long way, where nobody sees the seam in a day.
    uDeck: [getDeckShare(cover), across % 20000],
    uDeckLook: [lumps, -paleness],
    uDeckLight: toLight(scale(light, thick)),
    uDeckDark: toLight(scale(dark, thick)),
  };
}

// The colors of single clouds.
const GOLD = [255, 178, 104];
const ROSE = [255, 138, 118];

function getCloudColors({ cloud, sun, lowSun }) {
  return {
    uCloudDark: toLight(cloud.shade),
    uCloudMiddle: toLight(cloud.middle),
    uCloudLight: toLight(cloud.light),
    // The lower the sun, the redder its light on them.
    uCloudWarm: toLight(mix(mix(GOLD, sun, 0.25), ROSE, 0.7 * step(lowSun, 0.75, 1))),
  };
}

// So far a cloud goes in a second of a normal wind, in kilometers, and so fast it grows and melts.
const KILOMETERS = 0.012;
const AGE = 0.0006;
// Single clouds melt into the deck of a covered sky.
const HEAPS_GONE = 0.97;

// The sun of the painted land stands high at our left behind us by day, so clouds are lit on the side that we see. A low sun
// and the moon stand before us, where they are in the picture.
function getToLight([x], { isSun, sunHeight }, lowSun) {
  const front = !isSun ? 0.7 : sunHeight < 0 ? 1 : lowSun;
  const way = [
    ((x - WIDTH / 2) / 320) * (0.55 + 0.6 * front) - 0.55 * (1 - front),
    0.62 - 0.57 * front,
    0.95 * front - 0.3 * (1 - front),
  ];
  const long = Math.hypot(...way);
  return way.map((value) => value / long);
}

// The values of the clouds for cloud-maker.js. disc: the sun or the moon in the picture. lens: how long the lens is, in units.
export function getCloudValues({ sky, weather, time, carried }, hour, disc, { row, lens, middle }) {
  const isClosed = getDeckShare(weather.cover) >= HEAPS_GONE;
  const amount = isClosed ? 0 : step(weather.clouds, 0.04, 0.95);
  const { across, away } = carried;
  return {
    uEye: [middle, row, lens],
    uCarried: [across * KILOMETERS, away * KILOMETERS, (time * AGE) % 1000],
    // The more of them, the higher they grow.
    uHeaps: [amount, 0.75 + 1.35 * step(weather.clouds, 0.15, 0.7)],
    uHigh: isClosed ? [0, 0] : [weather.highClouds, 0.7 * step(weather.highClouds, 0.45, 0.9)],
    uHighWay: [0.94, 0.34],
    uToLight: getToLight(disc, sky, hour.lowSun),
  };
}

// How many of the windows of a city are lit, from 0 to 1, as [hour, share]: most in the evening, few in the dead of the night.
const LIT_WINDOWS = [
  [0, 0.34],
  [2, 0.14],
  [4.5, 0.1],
  [6.5, 0.36],
  [9, 0.2],
  [16, 0.3],
  [19, 0.72],
  [21.5, 0.78],
  [24, 0.34],
];

export function getLitWindows(clock) {
  const next = LIT_WINDOWS.findIndex(([hour]) => hour > clock);
  const [[from, few], [to, many]] = [LIT_WINDOWS[next - 1], LIT_WINDOWS[next]];
  return few + ((many - few) * (clock - from)) / (to - from);
}

// The light of a city on the clouds over it, for uCityGlow. place: { left, width }, where it stands. clock: the hour of the day.
export function getCityGlow({ left, width }, hour, clock) {
  const strength = hour.night * hour.lamp * (0.4 + 0.6 * getLitWindows(clock % 24));
  return [left + width / 2, width * 0.8, strength];
}

// view.lamps as lists for the shaders.
export function getLamps(lamps) {
  return {
    uHalo: lamps.map(({ halo }) => halo),
    uPool: lamps.map(({ pool }) => pool),
    uLampPower: lamps.map(({ power, isFar }) => [...power, isFar ? 1 : 0]),
  };
}

// The light on the water: of the sun or the moon, and of the lamps.
export function getPaths(view, disc, hour) {
  const paths = [];
  const looks = [];
  if (hour.lightStrength > 0.05) {
    const size = 0.5 + 0.5 * hour.lightStrength;
    paths.push([disc[0], 0, (7 + 7 * hour.lowSun) * size, (40 + 26 * hour.lowSun) * size]);
    looks.push([0.95 * Math.min(1, hour.lightStrength * 1.6), 1]);
  }
  if (hour.lamp > 0.05) {
    for (const { x, top, far, near, fill } of view.lampPaths) {
      paths.push([x, top, far, near]);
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
