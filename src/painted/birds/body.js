// The body of a bird: painted parts on a small 3D shape, so it can turn, bank and tip up. The side view of the body stands out to
// both sides like a cushion. A wing is a net that bends at the shoulder and at the wrist.
//
// Lengths are in meters. The axes of the world: right, away from us, and up. The axes of a bird: forward, to its right, and
// over its back.

import { clamp, step } from "../engine/math.js";
import { mixOf, reach } from "../puppets/bones.js";
import { go, makeSkin } from "../puppets/skin.js";

// The rows of colors, see PUPPETS in puppets/sheet.js: a painted part of a bird, and one flat color.
const PAINTED = -5;
const FLAT = -6;
// From this share of its way on, a wing that closes is the painted closed wing.
const CLOSED = 0.82;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// a times its share plus b times its share.
const sum = (a, one, b, two) => [
  a[0] * one + b[0] * two,
  a[1] * one + b[1] * two,
  a[2] * one + b[2] * two,
];

// yaw: 0 looks to the right, and a quarter turn away from us. pitch: its front goes up. bank: its right wing goes down.
export function getAxes({ yaw, pitch, bank }) {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const forward = [cy * cp, sy * cp, sp];
  const flatRight = [sy, -cy, 0];
  const flatUp = [-cy * sp, -sy * sp, cp];
  const right = sum(flatRight, Math.cos(bank), flatUp, -Math.sin(bank));
  const up = sum(flatUp, Math.cos(bank), flatRight, Math.sin(bank));
  return { forward, right, up };
}

// bird: from birds.json. kind: from kinds.js.
export function makeBody(bird, { leg: legColor, thick: legThick, straight = 0.86 }) {
  const { parts, scale, chain, wrist } = bird;
  const [shoulderX, shoulderY] = bird.shoulder;
  const skin = makeSkin({ ...parts.body, chain });
  const trunk = Math.atan2(chain[0][1] - chain[1][1], chain[1][0] - chain[0][0]);
  const [wingLong, wingWide] = [parts.top.width, parts.top.height];
  const wristAt = wrist * wingLong;
  // The corners of the net of a wing: how much of each one goes with the hand.
  const wing = makeNet(parts.top);
  const handShares = wing.map(([x]) =>
    step(x, wristAt - 0.1 * wingLong, wristAt + 0.14 * wingLong),
  );
  const tail = makeNet(parts.tail);
  const folded = makeNet(parts.folded);

  function makeNet({ columns, rows, width, height }) {
    return Array.from({ length: (columns + 1) * (rows + 1) }, (_, i) => [
      ((i % (columns + 1)) / columns) * width,
      (Math.floor(i / (columns + 1)) / rows) * height,
    ]);
  }

  // The side view with its neck and its head bent, in meters from the shoulders: [forward, up] for each corner.
  function bendBody({ neck, head, reachOut }) {
    const [first, second, third] = skin.turns;
    const turns = [first, second + neck, third + head];
    const bent = new Float32Array(skin.count * 2);
    let joint = chain[0];
    for (let bone = 0; bone < skin.bones; bone++) {
      const own = skin.turns[bone];
      const [c, s] = [Math.cos(turns[bone] - own), Math.sin(turns[bone] - own)];
      const [fromX, fromY] = chain[bone];
      for (let i = 0; i < skin.count; i++) {
        const share = skin.shares[i * skin.bones + bone];
        if (share > 0) {
          const [x, y] = [skin.places[i * 2] - fromX, skin.places[i * 2 + 1] - fromY];
          bent[i * 2] += share * (joint[0] + x * c + y * s);
          bent[i * 2 + 1] += share * (joint[1] - x * s + y * c);
        }
      }
      joint = go(joint, turns[bone], skin.lengths[bone] * (bone === 1 ? 1 + reachOut : 1));
    }
    return bent;
  }

  // pose: see poses.js. view: { across, up }, how far to the right and how high over our eyes it is, as a share of how far away it
  // is. meter: pixels of the sheet for a meter. feet: where the 2 feet are, as [forward, right, up] in meters from the shoulders
  // without the pitch, or null. Around [0, 0] are the shoulders.
  function draw(list, pose, view, meter, feet) {
    const axes = getAxes(pose);
    const eye = [-view.across, -1, -view.up];
    const seen = { right: dot(axes.right, eye), up: dot(axes.up, eye) };
    const toSheet = (at) => [
      (at[0] - at[1] * view.across) * meter,
      -(at[2] - at[1] * view.up) * meter,
    ];
    // The body of the painting lies a bit tilted.
    const level = getAxes({ ...pose, pitch: pose.pitch - trunk });
    const toWorld = (forward, right, up) => [
      level.forward[0] * forward + level.right[0] * right + level.up[0] * up,
      level.forward[1] * forward + level.right[1] * right + level.up[1] * up,
      level.forward[2] * forward + level.right[2] * right + level.up[2] * up,
    ];
    const near = seen.right >= 0 ? 1 : -1;
    const isFromBelow = seen.up < -0.42;
    const look = { axes, level, seen, toSheet, toWorld };

    if (!isFromBelow) {
      drawTail(list, pose, look);
    }
    drawWing(list, pose, look, -near);
    if (feet !== null) {
      drawLegs(list, pose, look, feet, near);
    }
    if (isFromBelow) {
      drawWing(list, pose, look, near);
      drawTail(list, pose, look);
    }
    drawSides(list, pose, look, near);
    if (!isFromBelow) {
      drawWing(list, pose, look, near);
    }
  }

  function drawSides(list, pose, { toSheet, toWorld, seen }, near) {
    const { neck, head, reachOut, turnHead } = pose;
    const bent = bendBody({ neck, head, reachOut });
    const { deep } = parts.body;
    const [c, s] = [Math.cos(turnHead), Math.sin(turnHead)];
    const headJoint = headPlace(pose);
    const getSide = (side) =>
      Array.from({ length: skin.count }, (_, i) => {
        let x = bent[i * 2];
        let across = side * deep[i];
        const share = skin.shares[i * skin.bones + 2];
        if (turnHead !== 0 && share > 0) {
          // Only the head looks to the side.
          const [ownX, ownAcross] = [x - headJoint[0], across];
          x += share * (ownX * (c - 1) - ownAcross * s);
          across += share * (ownX * s + ownAcross * (c - 1));
        }
        return toSheet(
          toWorld(
            (x - shoulderX) * scale.body,
            across * scale.body,
            (shoulderY - bent[i * 2 + 1]) * scale.body,
          ),
        );
      });
    const shade = (y) => 1.06 - 0.24 * step(y / parts.body.height, 0.45, 1);
    // Seen from the front or from behind, a bit of both sides shows.
    const sides = Math.abs(seen.right) > 0.8 && turnHead === 0 ? [near] : [-near, near];
    for (const side of sides) {
      list.addNet(parts.body, getSide(side), { row: PAINTED, shade, facing: side });
    }
  }

  // Where the head sits on the bent neck, in pixels of the painting.
  function headPlace({ neck, reachOut }) {
    const long = skin.lengths[1] * (1 + reachOut);
    return go(chain[1], skin.turns[1] + neck, long);
  }

  // side: 1 is its right wing. The arm goes from the shoulder to the wrist, and the hand from there to the tip.
  function drawWing(list, pose, { axes, seen, toSheet, toWorld }, side) {
    const { flap, tip, fold, sweep, twist, lift = 0 } = pose.wings;
    const isNear = side * seen.right >= 0;
    const closed = step(fold, CLOSED, 0.97);
    if (closed < 1) {
      const { forward, right, up } = axes;
      const out = sum(right, side, right, 0);
      const inward = 1 - 0.62 * fold;
      const getFrame = (turn, back) => {
        const along = sum(out, Math.cos(turn), up, Math.sin(turn));
        const over = sum(up, Math.cos(turn), out, -Math.sin(turn));
        const behind = sum(forward, -Math.cos(twist), over, -Math.sin(twist));
        return {
          along: sum(along, Math.cos(back), behind, Math.sin(back)),
          behind: sum(behind, Math.cos(back), along, -Math.sin(back)),
          over,
        };
      };
      // A wing that closes comes down along the body, and the hand swings back under the arm.
      const down = mixOf(flap, -1.25, step(fold, 0.35, 0.9));
      const arm = getFrame(down, sweep - 0.25 * fold);
      const hand = getFrame(mixOf(down + tip, -1.25, step(fold, 0.35, 0.9)), sweep + 1.62 * fold);
      const chord = 1 - 0.3 * fold;
      const root = toWorld(
        0,
        side * 0.5 * parts.body.deep[Math.floor(parts.body.deep.length / 2)] * scale.body,
        lift,
      );
      const place = (frame, from, x, y) =>
        sum(sum(from, 1, frame.along, x * scale.wing), 1, frame.behind, y * scale.wing * chord);
      const pivot = 0.16 * wingWide;
      const wristPlace = place(arm, root, wristAt * inward, 0.02 * wingWide);
      const points = wing.map(([x, y], i) => {
        const share = handShares[i];
        const one = place(arm, root, x * inward, y - pivot);
        const two = place(hand, wristPlace, (x - wristAt) * (1 - 0.18 * fold), y - pivot);
        return toSheet(sum(one, 1 - share, two, share));
      });
      const light = 0.92 + 0.14 * clamp(arm.over[2]);
      const alpha = 1 - closed;
      list.addNet(parts.top, points, { row: PAINTED, light, facing: side, alpha });
      list.addNet(parts.under, points, { row: PAINTED, light: 0.84, facing: -side, alpha });
    }
    if (closed > 0 && isNear) {
      drawFolded(list, { toSheet, toWorld }, side, closed);
    }
  }

  // The closed wing lies on the side of the body.
  function drawFolded(list, { toSheet, toWorld }, side, alpha) {
    const { at, turn } = bird.fold;
    const { width, height } = parts.folded;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const thick = Math.max(...parts.body.deep) * scale.body;
    const points = folded.map(([x, y]) => {
      const [ownX, ownY] = [(x - 0.95 * width) * scale.folded, (0.32 * height - y) * scale.folded];
      const forward = (at[0] - shoulderX) * scale.body + ownX * c - ownY * s;
      const up = (shoulderY - at[1]) * scale.body + ownX * s + ownY * c;
      // The tips of both wings meet over the tail.
      const across = thick * (0.98 - 0.7 * clamp(1 - x / width) ** 1.5);
      return toSheet(toWorld(forward, side * across, up));
    });
    list.addNet(parts.folded, points, { row: PAINTED, light: 1, facing: side, alpha });
  }

  function drawTail(list, { tail: { open, tilt, wag } }, { level, toSheet, toWorld }) {
    const { width, height } = parts.tail;
    const root = toWorld(
      (chain[0][0] - shoulderX) * scale.body + 0.12 * width * scale.tail,
      0,
      (shoulderY - chain[0][1]) * scale.body,
    );
    const back = sum(level.forward, -Math.cos(tilt), level.up, -Math.sin(tilt));
    const points = tail.map(([x, y]) => {
      const long = (width - x) * scale.tail;
      const wide = (y - height / 2) * scale.tail * mixOf(0.24, 1, open);
      // A closed tail is like a roof: both sides hang down.
      const drop = Math.abs(wide) * mixOf(0.95, 0.34, open);
      const away = sum(root, 1, back, long);
      const aside = sum(away, 1, level.right, wide + wag * long);
      return toSheet(sum(aside, 1, level.up, -drop));
    });
    list.addNet(parts.tail, points, { row: PAINTED, light: 0.96 });
  }

  // Both legs: from the hip over the heel, that bends to the back, to the foot.
  function drawLegs(list, pose, { axes, toSheet, toWorld }, feet, near) {
    const [upper, lower, toe] = bird.leg;
    const flat = getAxes({ yaw: pose.yaw, pitch: 0, bank: 0 });
    const [hipX, hipY] = [
      (bird.hip[0] - shoulderX) * scale.body,
      (shoulderY - bird.hip[1]) * scale.body,
    ];
    const meter = Math.hypot(...toSheet(flat.up));
    const thick = Math.max(1.1, legThick * meter);
    const heading = Math.sign(toSheet(flat.forward)[0]) || 1;
    for (const side of [-near, near]) {
      const foot = feet[side > 0 ? 1 : 0];
      const hip = toSheet(toWorld(hipX, side * 0.12 * (upper + lower), hipY));
      const world = [0, 1, 2].map(
        (k) => flat.forward[k] * foot[0] + flat.right[k] * foot[1] + flat.up[k] * foot[2],
      );
      const end = toSheet(world);
      const [one] = reach(hip, end, upper * meter, lower * meter, -heading);
      const heel = go(hip, one, upper * meter);
      const light = side === near ? 1 : 0.72;
      const color = legColor.map((value) => value * light);
      list.addLine(hip, heel, 1.25 * thick, { row: FLAT, color });
      list.addLine(heel, end, thick, { row: FLAT, color });
      // A foot in the air hangs, a foot on the ground lies flat.
      const hang = foot[3] ?? 0;
      const front = sum(world, 1, sum(flat.forward, Math.cos(hang), axes.up, -Math.sin(hang)), toe);
      list.addLine(end, toSheet(front), 1.15 * thick, { row: FLAT, color });
    }
  }

  // How high the shoulders are over the ground when it stands with nearly straight legs, and where the hip is.
  const hip = [(bird.hip[0] - shoulderX) * scale.body, (shoulderY - bird.hip[1]) * scale.body];
  const legLong = bird.leg[0] + bird.leg[1];
  const stands = straight * legLong - hip[1];
  return {
    draw,
    trunk,
    hip,
    legLong,
    stands,
    span: 2 * wingLong * scale.wing,
    long: parts.body.width * scale.body,
  };
}
