// The train that crosses the steppe: a locomotive, coaches and a dining car, with lit windows at night.

import { getNoise, getRandom } from "../../engine/math.js";
import { drawTrail } from "../../whole/dust.js";

const RAILS = 268.4;
const SPEED = 21;
const CARS = ["locomotive", "coach", "coach", "dining", "coach", "coach", "coach"];
const GAP = 0.6;
// How many windows a car has, and where they are: from its middle, as shares of its width, and its height.
const LIT = {
  coach: { count: 10, reach: 0.34, high: 0.62 },
  dining: { count: 4, reach: 0.25, high: 0.62 },
};
const WARM = [1, 0.82, 0.5];
const HEAD = [1, 0.95, 0.8];

// floor: see standing.js. Gives how loud the train is, from 0 to 1.
export function drawTrain(stage, floor, { seconds, seed }, now) {
  const side = getRandom(seed, 141) > 0.5 ? 1 : -1;
  const meter = floor.getMeter(RAILS);
  const size = floor.getSize(RAILS);
  const far = floor.getFar(RAILS);
  const getWidth = (piece) => (stage.pieces[piece].width / stage.pieces[piece].unit) * size;
  const isWhite = now.season.snow > 0.3;
  const dry = isWhite ? 1 : now.season.dry * (1 - now.weather.rain);
  const ground = { amount: 1.2, dry, brown: isWhite ? 0 : 1 };
  let behind = 0;
  let near = 0;
  for (const piece of CARS) {
    const width = getWidth(piece);
    const way = seconds * SPEED * meter - behind - width / 2;
    const x = side > 0 ? way - 20 : 660 - way;
    behind += width + GAP * meter;
    if (x < -width || x > 640 + width) {
      continue;
    }
    near = Math.max(near, 1 - Math.min(1, Math.abs(x - 320) / 420));
    // Each car rocks a little on its own springs, and stirs up what lies between the rails.
    const rock = getNoise(seconds * 3.1 + behind, seed) - 0.5;
    const sink = Math.abs(getNoise(seconds * 5.3 + behind, seed + 1) - 0.5);
    stage.add({ piece, x, foot: RAILS + 0.7 * sink, far, size, side, turn: 0.012 * rock });
    const trail = { x: x - side * 0.4 * width, foot: RAILS, side, seconds: seconds + behind };
    drawTrail(stage, floor, { ...trail, ...ground }, now);
    if (now.hour.lamp === 0) {
      continue;
    }
    const tall = stage.pieces[piece].units * size;
    const light = { far: far - 0.004, alpha: 0.8 * now.hour.lamp };
    if (piece === "locomotive") {
      const lamp = { x: x + side * width * 0.48, y: RAILS - 0.36 * tall, radius: 12 };
      stage.addGlow({ ...lamp, ...light, color: HEAD, star: 2 });
      continue;
    }
    const { count, reach, high } = LIT[piece];
    for (let i = 0; i < count; i++) {
      const at = x + width * reach * ((2 * i) / (count - 1) - 1);
      stage.addGlow({
        x: at,
        y: RAILS - high * tall,
        radius: 6.5,
        ...light,
        color: WARM,
        star: 0.3,
      });
    }
  }
  return near;
}
