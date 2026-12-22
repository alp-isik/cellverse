// What floats and swims in the bay of the tundra: the far coast with its mirror image, icebergs that drift by, whales that
// come up to breathe, and a small motor boat.

import { DAY_SECONDS, clamp, getRandom, step } from "../../engine/math.js";
import { getDepth, getFloorAway, toFloor } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { BERG_FOOT, BOAT_WAY, HORIZON, WHALES } from "./places.js";
import { LAMP_LIGHT } from "../../whole/stage.js";

// From this much ice on, the bay holds what floats in it.
const FIRM_ICE = 0.7;
// The icebergs lie at these rows, in units from the first one, and start at these places. All of them are farther away than
// the headland, which hides them.
const BERG_ROWS = [0, 2, 4, 1];
const BERG_STARTS = [560, 180, 330, 20];
// How far an iceberg drifts in a day, in units, and the way from edge to edge with room for the biggest one.
const DRIFT_PER_DAY = 52;
const DRIFT_WAY = 900;
const SPARE = 130;

export function makeWaterLife(stage, floor) {
  // Something that floats, with its mirror image. Ice on the water has none.
  function drawAfloat({ foot, bob = 0, stretch = 1, ...look }, { season, weather }) {
    const open = clamp(1 - 1.7 * season.ice) * (1 - weather.fog);
    if (open > 0) {
      const mirror = { mode: MODE.mirror, stretch: -0.8 * stretch, alpha: 0.36 * open };
      stage.add({ ...look, foot: foot + bob, order: look.far, ...mirror, far: 0.1 });
    }
    stage.add({ ...look, foot: foot + bob, stretch });
  }

  function drawCoast(now, coast) {
    if (coast !== null) {
      const place = { x: 320, foot: HORIZON + 0.9, far: getDepth(56) };
      drawAfloat({ piece: coast, ...place, stretch: 0.9 }, now);
    }
  }

  // The low far shore of a lake, green or white.
  function drawFarShore({ season }) {
    const color = [0.3, 0.36, 0.28].map(
      (c, i) => c + ([0.86, 0.91, 0.97][i] - c) * clamp(1.6 * season.snow),
    );
    const row = HORIZON - 0.2;
    stage.addLine({ x: 150, y: row }, { x: 640, y: row }, { width: 2.4, color, far: getDepth(36) });
  }

  // They drift so slowly that nobody sees it: one comes over the edge and is gone some days later. The sea ice holds them
  // for the winter.
  function drawBergs(now, bergs) {
    const { time, season } = now;
    const isHeld = season.ice > FIRM_ICE;
    const day = isHeld ? Math.floor(time / DAY_SECONDS / 90) * 90 : time / DAY_SECONDS;
    bergs.forEach((piece, i) => {
      const isBig = piece === "bergArch" || piece === "bergTable";
      const way = day * (DRIFT_PER_DAY + 9 * i) + BERG_STARTS[i];
      const round = Math.floor(way / DRIFT_WAY);
      const foot = BERG_FOOT + BERG_ROWS[i];
      const berg = {
        piece,
        x: way - round * DRIFT_WAY - SPARE,
        foot,
        far: getDepth(getFloorAway(foot, HORIZON)),
        size: isBig ? 0.86 : 0.55 + 0.4 * getRandom(i, 11),
        side: getRandom(round, i + 12) > 0.6 ? -1 : 1,
      };
      drawAfloat({ ...berg, bob: isHeld ? 0 : 0.35 * Math.sin(time * 0.5 + i * 2) }, now);
    });
  }

  // Something big that comes up and sinks again. out: how much of it is over the water.
  function drawSurfaced(piece, { x, foot, side, out }) {
    if (out > 0.04) {
      const size = floor.getSize(foot);
      const under = (1 - out) * stage.pieces[piece].units * size;
      // The number of a thing in water is 1 more than the share that the water hides, see shaders/sprites.js.
      const look = { mode: MODE.wade, snow: 2 - out };
      stage.add({ piece, x, foot: foot + under, far: floor.getFar(foot), size, side, ...look });
    }
  }

  function drawBelugas({ seconds, side, start, foot }) {
    const meter = floor.getMeter(foot);
    for (let i = 0; i < 5; i++) {
      const own = seconds - i * 1.3;
      const breath = (own % 7) / 2.6;
      if (own > 0 && own < 60 && breath < 1) {
        const x = start - side * i * 3.4 * meter + side * own * 1.1 * meter;
        const out = 0.8 * Math.sin(Math.PI * breath);
        drawSurfaced("beluga", { x, foot: foot + 5 * (i % 2), side, out });
      }
    }
  }

  // It breathes 3 times, then it shows its tail and goes down for long.
  function drawHumpback({ seconds, side, start, foot }, now) {
    const meter = floor.getMeter(foot);
    const x = start + side * Math.min(seconds, 31) * 0.9 * meter;
    const own = seconds % 10;
    if (seconds < 30 && own < 4.4) {
      drawSurfaced("humpback", { x, foot, side, out: 0.95 * Math.sin((Math.PI * own) / 4.4) });
      // Its breath stands over it like a small bush, and the wind takes it.
      for (let i = 0; i < 4; i++) {
        const blow = clamp(own / 2.6 - 0.1 * i);
        stage.add({
          piece: "cloudTiny",
          x: x + side * 2 * meter + 7 * now.getWind(x) * blow + 1.5 * (i % 2),
          foot: foot - 6 - (4 + 4 * i) * Math.sqrt(blow),
          far: floor.getFar(foot) - 0.004,
          mode: MODE.cloud,
          size: 0.05 + (0.05 + 0.03 * i) * blow,
          alpha: 0.7 * (1 - blow) * step(blow, 0, 0.1),
        });
      }
    }
    const dive = (seconds - 32) / 5;
    if (dive > 0 && dive < 1) {
      drawSurfaced("fluke", { x, foot, side, out: Math.sin(Math.PI * dive) });
    }
  }

  function drawWhale({ seconds, seed }, now, whale) {
    const swim = {
      seconds,
      side: getRandom(seed, 101) > 0.5 ? 1 : -1,
      start: WHALES.x + 90 * (getRandom(seed, 102) - 0.5),
      foot: WHALES.foot + 8 * (getRandom(seed, 103) - 0.5),
    };
    if (whale === "beluga") {
      drawBelugas(swim);
    } else {
      drawHumpback(swim, now);
    }
  }

  function drawOrcas({ seconds, seed }) {
    const side = getRandom(seed, 111) > 0.5 ? 1 : -1;
    const foot = WHALES.foot - 8;
    const meter = floor.getMeter(foot);
    for (let i = 0; i < 4; i++) {
      const way = (seconds * 2.6 - i * 6.5) * meter;
      const x = side > 0 ? 250 + way : 690 - way;
      const breath = ((seconds + i * 1.1) % 6) / 3.4;
      if (way > 0 && x > 262 && x < 700 && breath < 1) {
        const out = 0.95 * Math.sin(Math.PI * breath);
        drawSurfaced("orca", { x, foot: foot + 4 * (i % 2), side, out });
      }
    }
  }

  // It comes from the open sea and is gone behind the headland, or the other way. Gives its wake for the water, or null.
  function drawBoat({ seconds, seed }, now) {
    const { foot, left, right } = BOAT_WAY;
    const side = getRandom(seed, 121) > 0.5 ? 1 : -1;
    const way = seconds * 7 * floor.getMeter(foot);
    if (way > right - left) {
      return null;
    }
    const x = side > 0 ? left + way : right - way;
    const far = floor.getFar(foot);
    const turn = -0.03 * side + 0.02 * Math.sin(seconds * 3);
    const size = floor.getSize(foot);
    stage.add({ piece: "motorBoat", x, foot: foot + 0.4, far, size, side, turn });
    if (now.hour.lamp > 0) {
      const light = { color: LAMP_LIGHT, far: far - 0.004, alpha: 0.8 * now.hour.lamp };
      stage.addGlow({ x: x + 5 * side, y: foot - 6, radius: 7, ...light, star: 2 });
    }
    const { across, away } = toFloor(x, foot, HORIZON);
    return { boat: [across, away, (side * Math.PI) / 2, 1], length: Math.min(9, way / 24) };
  }

  return { drawCoast, drawFarShore, drawBergs, drawWhale, drawOrcas, drawBoat };
}
