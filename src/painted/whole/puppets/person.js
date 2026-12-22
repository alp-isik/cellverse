// The body of a person from the side: from where the feet are and what the arms, the back and the head do, it bends the
// painted parts. All places are in pixels of the parts, next to the point on the ground under the body: x to the front, y
// down. The angles are in radians: 0 is straight down, more turns the lower end to the front.

import { clamp } from "../../engine/math.js";
import { mixOf, reach } from "./bones.js";
import { getTurn, go, makeSkin } from "./skin.js";
import { getFoot } from "./steps.js";

// How dark the far arm and leg are, and the thin shade that a part throws on what is behind it.
const FAR_SHADE = 0.66;
const EDGE = { color: [0, 0, 0], alpha: 0.3, grow: 1.6 };
const WHITE = [1, 1, 1];

// The foot over its time on the ground, in radians: first the heel, then flat, then up to the toes. More than 0: toes up.
function getPitch(share, isRunning) {
  if (share < 0.13) {
    return (isRunning ? 0.1 : 0.32) * (1 - share / 0.13);
  }
  return share < 0.55 ? 0 : -0.8 * ((share - 0.55) / 0.45) ** 1.5;
}

export function makePerson({ tall, parts }) {
  const skins = {
    body: makeSkin(parts.body, { bones: 2 }),
    arm: makeSkin(parts.arm),
    leg: makeSkin(parts.leg),
    head: makeSkin(parts.head, { shape: getHairShape(parts.head) }),
    headNear: makeSkin(parts.headNear, { shape: getHairShape(parts.head) }),
    headAway: makeSkin(parts.headAway, { shape: getHairShape(parts.head) }),
    skirt: parts.skirt && makeSkin(parts.skirt),
  };
  const { leg, arm, body } = skins;
  const [, , neck, shoulder] = parts.body.chain;
  const [, , ankle, toe] = parts.leg.chain;
  const ankleHigh = parts.leg.height - 1 - ankle[1];
  const ball = (toe[0] - ankle[0]) * 1.06;
  const [thigh, shin] = leg.lengths;
  const stand = thigh + shin + ankleHigh - 0.004 * tall;
  // The shoulder on the bone of the chest: along it and beside it.
  const chest = [parts.body.chain[1], neck];
  const chestTurn = getTurn(neck[0] - chest[0][0], neck[1] - chest[0][1]);

  // The ankle and the turn of a foot that stands with its flat ankle at x.
  function onGround(x, pitch) {
    if (pitch >= 0) {
      return { x, y: -ankleHigh - Math.sin(pitch) * ankleHigh * 0.5, pitch };
    }
    // It rolls over the ball of the foot, which stays on its spot.
    const [c, s] = [Math.cos(-pitch), Math.sin(-pitch)];
    return { x: x + ball - ball * c + ankleHigh * s, y: -(ankleHigh * c + ball * s), pitch };
  }

  function placeFoot(state, stepLong, isRunning) {
    if (state.isDown) {
      return onGround(state.at * stepLong, getPitch(state.share, isRunning));
    }
    const { share, wasFlat, willBeFlat } = state;
    const from = onGround(state.from * stepLong, wasFlat ? 0 : getPitch(1));
    const to = onGround(state.to * stepLong, willBeFlat ? 0 : getPitch(0, isRunning));
    const t = share * share * (3 - 2 * share);
    const lift = Math.sin(Math.PI * Math.min(1, share * 1.08)) * tall;
    const high = isRunning
      ? 0.13 * lift * (1 - 0.6 * share)
      : 0.018 * lift + (wasFlat ? 0.02 * lift : 0);
    // The heel goes up first, then the foot swings through with its toes up.
    const early = Math.sin(Math.PI * clamp(share * 2.2)) * (wasFlat ? 0.45 : 0.2);
    return {
      x: mixOf(from.x, to.x, 0.25 * share + 0.75 * t),
      y: mixOf(from.y, to.y, clamp(t * 1.15)) - high,
      pitch: mixOf(from.pitch, to.pitch, clamp(share * 1.25)) - early,
    };
  }

  // The pose of somebody who has gone some steps of a way. walk: { done, all, long (a step, in meters), isRunning }. Standing is
  // the end of a way.
  function getWalk({ done, all, long, isRunning = false }, meter) {
    const stepLong = long * meter;
    // At both ends the steps get small, and so do the bob of the body and the swing of the arms.
    const power = clamp(Math.min(done, all - done) * 1.2 + (done >= all || done <= 0 ? 0 : 0.12));
    const feet = [0, 1].map((foot) =>
      getFoot(done, all, { foot, rest: foot === 0 ? 0.13 : -0.1, isRunning }),
    );
    const [near, far] = feet.map((state) => placeFoot(state, stepLong, isRunning));
    const beat = (done % 1) * 2 * Math.PI;
    const drop = isRunning
      ? 0.055 * tall * power - 0.022 * tall * power * Math.cos(beat - 0.3)
      : 0.012 * tall * power * (1 + Math.cos(beat - 0.62 * 2 * Math.PI));
    const getSwing = (state) => {
      const at = state.isDown ? state.at : mixOf(state.from, state.to, state.share);
      return clamp(0.5 - at / 1.3) * 2 - 1;
    };
    const reachOut = isRunning ? 0.75 : 0.36;
    const makeArm = (state) => {
      const swing = getSwing(state) * power;
      return {
        up: 0.04 + swing * reachOut,
        bend: isRunning ? 1.45 + 0.25 * swing : 0.16 + 0.34 * power * Math.max(0, swing + 0.25),
      };
    };
    return {
      near,
      far,
      hip: [0, -stand + drop],
      lean: (isRunning ? 0.16 : 0.035) * power + 0.012,
      bend: 0.02 * power * Math.sin(beat),
      armNear: makeArm(feet[0]),
      armFar: makeArm(feet[1]),
      head: { look: 0, down: 0 },
      sway: power,
      wide: 1,
    };
  }

  // Bends the parts of a pose and adds them to the list. row: its colors. wind: how far the hair goes, in pixels. things:
  // what it wears and holds, by place (see dress.js).
  function draw(list, pose, { row, wind, things }) {
    const { near, far, hip: at, lean, bend, head } = pose;
    const back = [Math.PI - lean, Math.PI - lean - bend];
    // The hip lies on the front of the first bone of the back.
    const neckAt = go(go(at, back[0], body.lengths[0]), back[1], body.lengths[1]);
    const waist = go(at, back[0], body.lengths[0]);
    const turned = back[1] - chestTurn;
    const [sx, sy] = [shoulder[0] - chest[0][0], shoulder[1] - chest[0][1]];
    const [c, s] = [Math.cos(turned), Math.sin(turned)];
    const shoulderAt = [waist[0] + sx * c + sy * s, waist[1] - sx * s + sy * c];

    const add = (skin, look, shade, isEdged = true) => {
      if (isEdged) {
        list.add(skin, {
          ...look,
          start: [look.start[0] + EDGE.grow, look.start[1] + EDGE.grow],
          row: -2,
          color: EDGE.color,
          alpha: EDGE.alpha,
        });
      }
      list.add(skin, {
        ...look,
        row,
        color: shade === 1 ? WHITE : [shade * 1.06, shade * 0.98, shade],
      });
    };
    const getLegTurns = (foot, start) => {
      const [one, two] = reach(start, [foot.x, foot.y], thigh, shin, 1);
      const own = leg.turns[2];
      return [one, two, own + foot.pitch];
    };
    const farHip = [at[0] + 0.006 * tall, at[1]];
    const legTurns = [getLegTurns(near, at), getLegTurns(far, farHip)];
    const getArmTurns = ({ up, bend: elbow, hand = 0 }) => [up, up + elbow, up + elbow + hand];
    // Hands that lie on the knees.
    const { hug: hugs = 0, hugNear = 1 } = pose;
    const toKnee = (arms, start, legTurn, hip, hug) => {
      if (hug === 0) {
        return arms;
      }
      const knee = go(hip, legTurn, thigh * 0.94);
      const goal = [knee[0], knee[1] - 0.02 * tall];
      const own = reach(start, goal, arm.lengths[0], arm.lengths[1] + arm.lengths[2] * 0.4, -1);
      return [
        mixOf(arms[0], own[0], hug),
        mixOf(arms[1], own[1], hug),
        mixOf(arms[2], own[1], hug),
      ];
    };
    const farShoulder = [shoulderAt[0] + 0.022 * tall, shoulderAt[1] + 0.002 * tall];
    const armTurns = [
      toKnee(getArmTurns(pose.armNear), shoulderAt, legTurns[0][0], at, hugs * hugNear),
      toKnee(getArmTurns(pose.armFar), farShoulder, legTurns[1][0], farHip, hugs),
    ];
    const getHand = (start, turns) =>
      go(
        go(go(start, turns[0], arm.lengths[0]), turns[1], arm.lengths[1]),
        turns[2],
        arm.lengths[2] * 0.62,
      );
    const hands = {
      near: getHand(shoulderAt, armTurns[0]),
      far: getHand(farShoulder, armTurns[1]),
      turnNear: armTurns[0][2],
      turnFar: armTurns[1][2],
    };
    const spots = { hands, neck: neckAt, back: turned, shoulder: shoulderAt, hip: at, headTurn: 0 };

    add(arm, { start: farShoulder, turns: armTurns[1] }, FAR_SHADE, false);
    things?.farHand?.(list, spots);
    add(leg, { start: farHip, turns: legTurns[1] }, FAR_SHADE, false);
    add(leg, { start: at, turns: legTurns[0] }, 1);
    if (skins.skirt) {
      drawSkirt(list, add, at, legTurns, back[0], wind);
    }
    const face = head.look > 0.5 ? skins.headNear : head.look < -0.5 ? skins.headAway : skins.head;
    const headTurn = Math.PI - 0.45 * (lean + bend) - head.down;
    spots.headTurn = Math.PI - headTurn;
    const hasLongHair = parts.head.hair !== undefined;
    const drawHead = () =>
      add(
        face,
        {
          start: neckAt,
          turns: [headTurn],
          loose: hasLongHair ? [-wind, -0.25 * wind] : undefined,
        },
        1,
        false,
      );
    if (!hasLongHair) {
      drawHead();
    }
    add(body, { start: at, turns: back }, 1, false);
    if (hasLongHair) {
      drawHead();
    }
    things?.head?.(list, spots, face);
    things?.back?.(list, spots);
    things?.nearHand?.(list, spots);
    add(arm, { start: shoulderAt, turns: armTurns[0] }, 1);
    things?.overHand?.(list, spots);
    return spots;
  }

  // The cloth falls from the waist and goes with both legs: where they are far apart it gets wide.
  function drawSkirt(list, add, at, legTurns, back, wind) {
    const { skirt } = skins;
    const top = go(at, back, 0.055 * tall);
    const [near, far] = legTurns.map(([one]) => one);
    const middle = (near + far) / 2;
    // Over the knees of somebody who sits it lies close.
    const apart = Math.abs(near - far) * clamp(1.6 - Math.abs(middle));
    const turn = Math.min(1.85, middle * (0.8 + 0.2 * clamp(middle - 0.6)));
    add(skirt, { start: top, turns: [turn], loose: [-0.5 * wind, 0], flare: 1 + 0.55 * apart }, 1);
  }

  return { draw, getWalk, tall, stand, parts, arm, leg };
}

function getHairShape({ hair }) {
  if (hair === undefined) {
    return null;
  }
  const [left, top, long] = hair;
  return (x, y) =>
    clamp((left - x) / 12 + 0.4) * clamp((y - top) / long + 0.1) * (x < left + 6 ? 1 : 0);
}
