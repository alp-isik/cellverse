// The boats of the Oslofjord, for the views of Oslo with water.

import { getMoments, isRoughWeather } from "../../engine/moments.js";
import { getFloorDepth } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { drawWake } from "../../whole/wake.js";
import { STREET_LIGHT } from "../city-life.js";

// Small boats are on the water from May to September, by day, when it does not blow or rain hard.
const isSailing = ({ clock, isRough, isWarm }) => isWarm && !isRough && clock > 9 && clock < 21;
const SAIL_FOG = 0.2;
// The boats that can cross a view, for getMoments: one at a time, so no 2 of them ever meet. The next one can come
// 18 seconds before the slots of the last one are over (see moments.js), so all of them are across before that.
export const BOAT_MOMENTS = [
  { id: "sail", slots: 5, weight: (now) => (isSailing(now) && now.fog < SAIL_FOG ? 1.7 : 0) },
  { id: "oldSail", slots: 5, weight: (now) => (isSailing(now) && now.fog < SAIL_FOG ? 0.6 : 0) },
  { id: "motorboat", slots: 5, weight: (now) => (isSailing(now) ? 1.2 : 0) },
  // The boat to the islands goes all year.
  { id: "islandBoat", slots: 5, weight: ({ clock }) => (clock > 6.5 && clock < 22.5 ? 1 : 0) },
];
// How fast the small ones go, in meters a second, and which way each one is painted: 1 is to the left.
const SMALL_BOATS = {
  sail: { speed: 3.9, painted: 1 },
  oldSail: { speed: 3.8, painted: -1 },
  motorboat: { speed: 4, painted: 1 },
};

// At size 1 a sprite is 5 units for a meter.
const SPRITE_METER = 5;

function getHalf(stage, piece) {
  const { width, unit } = stage.pieces[piece];
  return width / unit / 2;
}

// A boat with its mirror image in the calm water. foot: the row of its water line. meter: how many units a meter is there. isLeft: it
// goes to the left. painted: the way it goes in the painting, 1 is to the left. glass: how far down its windows go. lights:
// what shines at night, in meters from its middle and over the water. speed: in units a second, 0 for no wake.
function drawBoat(stage, boat, { time, hour }) {
  const { piece, x, foot, meter, far, isLeft, painted = 1, glass = 0, lights = [] } = boat;
  const { speed = 0, way = null, turn = 0, seed = 0, alpha = 1 } = boat;
  const size = meter / SPRITE_METER;
  const side = isLeft ? painted : -painted;
  const rocks = foot + 0.05 * meter * Math.sin(time * 1.2 + seed);
  const look = { piece, x, foot: rocks, size, side, turn, mode: MODE.lit, snow: glass, alpha };
  // Calm water shows it nearly as clear as it is, but shorter.
  const image = { far: far + 0.002, mode: MODE.mirror, alpha: 0.55 * alpha, stretch: -0.86 };
  stage.add({ ...look, turn: -turn, ...image });
  stage.add({ ...look, far });
  if (speed > 0) {
    const half = getHalf(stage, piece) * size;
    const wake = { x, foot: rocks, far, side: isLeft ? 1 : -1, half, speed, way };
    drawWake(stage, wake, time);
  }
  if (hour.lamp <= 0) {
    return;
  }
  for (const { along, up, color = STREET_LIGHT, radius } of lights) {
    const place = { x: x - (isLeft ? 1 : -1) * along * meter, y: rocks - up * meter };
    const light = { color, far: far - 0.01, alpha: 0.75 * hour.lamp * alpha, star: 1.3 };
    stage.addGlow({ ...place, radius: radius * meter, ...light });
  }
}

const ISLAND_BOAT = { speed: 4.4, lamp: { along: 9, up: 5, radius: 7 } };
// Near us the glow of its lamp is no wider than so many units.
const WIDEST_LAMP = 9;

// The boat to the islands, over one of the ways of a view (see drawSmallBoat).
function drawIslandBoat(stage, { seconds, seed }, { ways, getMeter, horizon }, now) {
  const { from, to } = ways[seed % ways.length];
  const { speed, lamp } = ISLAND_BOAT;
  const meter = getMeter(from.row);
  const lights = [{ ...lamp, radius: Math.min(lamp.radius, WIDEST_LAMP / meter) }];
  const pace = speed * meter;
  const way = seconds * pace;
  if (way > to.x - from.x) {
    return;
  }
  const isLeft = seed % 2 === 0;
  const x = isLeft ? to.x - way : from.x + way;
  const far = getFloorDepth(from.row, horizon);
  const boat = { x, foot: from.row, meter, far, isLeft, speed: pace, way };
  const piece = isLeft ? "islandBoatLeft" : "islandBoatRight";
  drawBoat(stage, { ...boat, piece, painted: isLeft ? 1 : -1, glass: 0.7, lights }, now);
}

// A small boat that crosses a view. event: see getMoments. ways: [{ from: { x, row }, to: { x, row } }]: each boat takes one of
// them, there or back. getMeter(row): how many units a meter is on that row. horizon: the row of our eyes.
function drawSmallBoat(stage, { id, seconds, seed }, { ways, getMeter, horizon }, now) {
  const { speed, painted } = SMALL_BOATS[id];
  const way = ways[seed % ways.length];
  const [from, to] = seed % 7 < 4 ? [way.from, way.to] : [way.to, way.from];
  // As fast as the middle of its way asks for, so it never speeds up.
  const pace = speed * getMeter((from.row + to.row) / 2);
  const share = (seconds * pace) / Math.abs(to.x - from.x);
  if (share > 1) {
    return;
  }
  const x = from.x + (to.x - from.x) * share;
  const row = from.row + (to.row - from.row) * share;
  // The wind leans the sail to the other side.
  const lean = (now.windSide ?? 1) * (0.03 + 0.05 * now.getWind(x));
  const rocks = 0.012 * Math.sin(now.time);
  drawBoat(
    stage,
    {
      piece: id,
      painted,
      isLeft: to.x < from.x,
      x,
      foot: row,
      meter: getMeter(row),
      far: getFloorDepth(row, horizon),
      speed: pace,
      way: seconds * pace,
      turn: (id === "motorboat" ? 0 : lean) + rocks,
      seed,
    },
    now,
  );
}

// Draws the boat that crosses a view now, if there is one. moments: the ones of BOAT_MOMENTS that fit the view. place: { ways,
// getMeter, horizon }, see drawSmallBoat.
export function drawBoats(stage, moments, place, now) {
  const { time, clock, season, weather } = now;
  const isRough = isRoughWeather(weather);
  const outside = { clock, isWarm: season.isWarm, isRough, fog: weather.fog };
  for (const event of getMoments(moments, time, outside)) {
    if (event.id === "islandBoat") {
      drawIslandBoat(stage, event, place, now);
    } else {
      drawSmallBoat(stage, event, place, now);
    }
  }
}
