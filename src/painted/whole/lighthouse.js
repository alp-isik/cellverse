// The light of a lighthouse at night: 2 beams that turn around it. Each one is a cone in the air, a spot that runs over
// the sea and the walls, and a flash when it looks at us.

import { HEIGHT, WIDTH } from "../engine/grid.js";
import { getDepth, toPicture } from "./floor.js";

// A beam is this long, in bottoms (see floor.js), and gets this much wider on its way.
const LENGTH = 5;
const SPREAD = 0.045;
// The camera cannot see what is nearer than this.
const NEAREST_AWAY = 0.32;
const COLOR = [1, 0.9, 0.62];

// view.lighthouse: x and y of the lantern, away: how far it stands, seconds: the time of one turn.
export function getLighthouse({ horizon, lighthouse }, stage, { time, hour, weather }) {
  if (hour.lamp <= 0) {
    return null;
  }
  const { x, y, away, seconds, far } = lighthouse;
  const across = ((x - WIDTH / 2) / (HEIGHT - horizon)) * away;
  // How far the lantern lies under the camera, when the camera is 1 over the sea.
  const under = ((y - horizon) * away) / (HEIGHT - horizon);
  const angle = ((time / seconds) % 1) * 2 * Math.PI;
  const power = hour.lamp * Math.max(0.12, hour.night);
  const beams = [angle, angle + Math.PI].map((way) => {
    let length = LENGTH;
    if (Math.cos(way) < 0) {
      length = Math.min(length, (away - NEAREST_AWAY) / -Math.cos(way));
    }
    const end = { across: across + length * Math.sin(way), away: away + length * Math.cos(way) };
    const place = toPicture(end, horizon);
    const scale = (HEIGHT - horizon) / end.away;
    return {
      line: [x, y, place.x, horizon + under * scale],
      look: [
        1.6,
        1.6 + SPREAD * length * scale,
        power * (0.3 + 0.5 * weather.fog + 0.2 * weather.rain),
      ],
      // 1 when it looks straight at us.
      flash: Math.max(0, Math.cos(way - Math.atan2(-across, -away))) ** 90,
    };
  });
  const flash = Math.max(...beams.map((beam) => beam.flash));
  stage.addGlow({ x, y, radius: 13, color: COLOR, far, alpha: 0.75 * hour.lamp, star: 1 });
  stage.addGlow({
    x,
    y,
    radius: 60,
    color: COLOR,
    far: getDepth(0.2),
    alpha: flash * power,
    star: 2,
  });
  return {
    floor: [across, away, angle, power],
    lines: beams.map(({ line }) => line),
    looks: beams.map(({ look }) => look),
  };
}
