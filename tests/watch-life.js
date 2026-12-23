// Shared by the tests of the painted views: lets the life of a view run for some minutes with no graphics card, and tells
// who was there.

import { DAY_SECONDS } from "../src/painted/engine/math.js";
import { getSeason } from "../src/painted/engine/season.js";
import walkerList from "../src/painted/shared/large/walkers.json";
import birdList from "../src/painted/shared/puppets/birds.json";
import puppetList from "../src/painted/shared/puppets/puppets.json";
import { MODE } from "../src/painted/whole/kinds.js";
import { makeStage } from "../src/painted/whole/stage.js";

const START = 20000 * DAY_SECONDS;
const CLEAR = { rain: 0, snow: 0, fog: 0, cover: 0, clouds: 0, wind: 0.5, isStormy: false };

// view: { makeLife, list (its sprites), art (other lists than the real ones, like { puppetList: undefined }) }. From an hour (clock) on, on one or more days, every step seconds. dusk: the hour
// when the night begins, or night: 0 or 1 for all of it. season: the time of the year, see getSeason. weather: what is not
// clear and calm. now: all else that the view asks for, like the place.
// Gives { moments (the sprites of each one, without shadows and mirror images), glows, lines }, and what the last draw gave. The
// piece of a puppet is its name, like "village woman", "sheep" or "table", and act says what it does.
export function watchLife(
  { makeLife, list, art },
  { clock, minutes, step, day = 0, days = 1, dusk = 20, night, season, weather, ...now },
) {
  let drawn = [];
  const count = { glows: 0, lines: 0 };
  const life = makeLife({
    stage: {
      ...makeStage(list.pieces),
      add: (sprite) => {
        const { piece, mode } = sprite;
        if (mode === MODE.shadow || mode === MODE.mirror) {
          return;
        }
        drawn.push(
          piece.isPuppet ? { ...sprite, piece: piece.who, act: piece.act } : { ...sprite },
        );
      },
      // The joints of a puppet are worked out, but not its skin.
      makePuppet: (draw) => {
        draw({ add: () => {}, addNet: () => {}, addLine: () => {} });
        return { width: 1, height: 1, unit: 1, middle: 0.5, below: 0, isPuppet: true };
      },
      addFigure: () => drawn.push({ piece: "walker" }),
      addLine: () => (count.lines += 1),
      addGlow: () => (count.glows += 1),
    },
    art: { walkerList, puppetList, birdList, ...art },
    screen: { setPalettes: () => {}, setPuppetColors: () => {} },
  });
  const moments = [];
  let info;
  for (let today = day; today < day + days; today++) {
    for (let seconds = 0; seconds < minutes * 60; seconds += step) {
      drawn = [];
      const hour = clock + seconds / 3600;
      const dark = night ?? (hour < 5 || hour > dusk ? 1 : 0);
      info = life.draw({
        time: START + today * DAY_SECONDS + hour * 3600,
        clock: hour % 24,
        hour: {
          night: dark,
          lamp: dark,
          beams: 1 - dark,
          lowSun: 0,
          shadow: 0.6,
          mist: [200, 220, 240],
        },
        season: getSeason(season),
        weather: { ...CLEAR, ...weather },
        sun: { x: 320, y: 40, isSun: dark === 0, height: dark === 0 ? 40 : -10 },
        // A normal wind.
        windTravel: hour * 3600,
        windSide: 1,
        cloudTravel: 0,
        getWind: () => 0.4,
        getCarry: (x, since) => 0.4 * (START + today * DAY_SECONDS + hour * 3600 - since),
        shows: () => true,
        ...now,
      });
      moments.push(drawn);
    }
  }
  return { moments, ...count, ...info };
}

// What a person or an animal did in all these moments, like "sit" or "graze".
export function getActs({ moments }, name) {
  const mine = moments.flat().filter(({ piece }) => piece === name);
  return new Set(mine.map(({ act }) => act).filter(Boolean));
}

// The names of all sprites that showed.
export function getNames({ moments }) {
  return new Set(moments.flat().map(({ piece }) => piece));
}
