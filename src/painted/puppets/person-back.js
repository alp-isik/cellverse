// The body of a person from behind: somebody who walks away from us, looks out over the water, or sits on a bench. It takes the
// same steps and acts as the one from the side (person.js), seen from another place: a step to the front is a foot that goes
// up a bit, and the weight goes from one side to the other.

import { clamp } from "../engine/math.js";
import { go, makeSkin } from "./skin.js";

const WHITE = [1, 1, 1];
const EDGE = { row: -2, alpha: 0.26, grow: 1.2 };

export function makePersonBack({ tall, parts }) {
  const skins = {
    head: makeSkin(parts.backHead),
    headAway: makeSkin(parts.headAway),
    body: makeSkin(parts.backBody, { bones: 1 }),
    arm: makeSkin(parts.backArm),
    leg: makeSkin(parts.backLeg),
  };
  const [hip, neck, shoulder] = parts.backBody.chain;
  const wide = hip[0] - shoulder[0];
  const shoulderHigh = hip[1] - shoulder[1];
  const legLong = parts.backLeg.height - 1 - parts.backLeg.chain[0][1];
  const hipWide = 0.052 * tall;
  const bodyLong = hip[1] - neck[1];

  // pose: { hip: how high the hip is, lean: to the right, shift: to the right, feet: 2 of { up }, arms: 2 of { out, bend, high },
  // head: { look (-1 to the left, 1 to the right), tilt }, isSitting }. The arms and the feet: the left one first.
  function draw(list, pose, { row }) {
    const { lean, shift, feet, arms, head } = pose;
    const at = [shift, -pose.hip];
    const back = Math.PI - lean;
    const neckAt = go(at, back, bodyLong);
    const add = (skin, look, edge = null) => list.add(skin, { ...look, row, color: WHITE, edge });
    if (!pose.isSitting) {
      feet.forEach(({ up }, i) => {
        const side = i === 0 ? -1 : 1;
        // The hip is as high as the leg lets it be; a foot in the air makes the leg look shorter.
        const long = parts.backLeg.height > 0.4 * tall ? (pose.hip - up) / legLong : 1;
        const top = [at[0] + side * hipWide, -up - legLong * long];
        const turns = skins.leg.turns.map((own) => own + side * 0.02);
        add(skins.leg, { start: top, turns, longer: long, isTurned: i === 0 });
      });
    }
    const place = (side) => [
      at[0] + Math.sin(lean) * shoulderHigh + side * wide * Math.cos(lean) * 0.94,
      at[1] - Math.cos(lean) * shoulderHigh + side * wide * Math.sin(lean),
    ];
    const addArm = ({ out, bend, long = 1 }, i) => {
      const side = i === 0 ? -1 : 1;
      const turns = [side * out, side * (out + bend), side * (out + bend)];
      add(skins.arm, { start: place(side), turns, longer: long, isTurned: i === 0 }, EDGE);
    };
    // The arms of somebody who sits lie in the lap, before the body.
    if (pose.isSitting) {
      arms.forEach(addArm);
    }
    add(skins.body, { start: at, turns: [back] });
    if (!pose.isSitting) {
      arms.forEach(addArm);
    }
    const isTurned = Math.abs(head.look) > 0.5;
    const skin = isTurned ? skins.headAway : skins.head;
    add(skin, { start: neckAt, turns: [Math.PI - head.tilt], isTurned: head.look < -0.5 });
    return { hands: { near: go(place(1), arms[1].out, tall * 0.4) }, neck: neckAt };
  }

  // From the pose of the side: near is the right foot.
  function fromSide({ near, far, hip: from, sway, armNear, armFar }, { time, seed }) {
    const up = (foot) => Math.max(0, -foot.y - 0.05 * tall) * 0.8;
    const [left, right] = [up(far), up(near)];
    const weight = clamp(0.5 + (left - right) / (0.06 * tall)) * 2 - 1;
    const rests = (1 - sway) * Math.sin(time * 0.55 + seed);
    return {
      hip: -from[1],
      shift: 0.014 * tall * (weight * sway + rests),
      lean: 0.022 * weight * sway - 0.018 * rests,
      feet: [{ up: left }, { up: right }],
      arms: [armFar, armNear].map(({ up: swing }) => ({
        out: 0.07 + 0.012 * Math.sin(time * 1.7 + seed),
        bend: -0.05,
        long: 1 - 0.1 * Math.abs(swing),
      })),
      head: { look: 0, tilt: 0.02 * weight * sway },
    };
  }

  return { draw, fromSide, tall };
}
