// The body of an animal with 4 legs, from the side: from where its feet are and what its neck, its back and its tail do, it
// bends the painted parts. Places are in pixels of the parts, next to the point on the ground under the middle of the body: x
// to the front, y down.

import { clamp } from "../../engine/math.js";
import { followKeys, mixOf, reach } from "./bones.js";
import { GAITS, getHoof } from "./hooves.js";
import { getTurn, go, makeSkin } from "./skin.js";

const FAR_SHADE = [0.7, 0.66, 0.68];
const WHITE = [1, 1, 1];
const EDGE = { row: -3, color: [0, 0, 0], alpha: 0.26 };
// How the lowest bone of a leg turns, away from how it is painted: over its time on the ground, and in the air.
const HIND = {
  down: [
    [0, 0.2],
    [0.4, 0],
    [0.75, -0.22],
    [1, -0.6],
  ],
  up: [
    [0, -0.6],
    [0.3, -1],
    [0.7, 0.1],
    [1, 0.2],
  ],
};
const FRONT = {
  down: [
    [0, 0],
    [0.7, 0],
    [1, -0.18],
  ],
  up: [
    [0, -0.18],
    [0.35, -1.25],
    [0.75, -0.25],
    [1, 0],
  ],
};
const TOES = {
  down: [
    [0, 0.12],
    [0.15, 0],
    [0.7, 0],
    [1, -0.5],
  ],
  up: [
    [0, -0.5],
    [0.35, -0.7],
    [0.8, 0.1],
    [1, 0.12],
  ],
};

// tailTurn: how far the tail hangs, away from how it is painted.
export function makeAnimal({ tall, parts }, { tailTurn = 0 } = {}) {
  const skins = {
    body: makeSkin({ ...parts.body, chain: parts.body.chain.slice(0, 2) }),
    head: makeSkin(parts.head, { shape: getEarShape(parts.head.ear) }),
    front: makeSkin(parts.front),
    hind: makeSkin(parts.hind),
    tail: makeSkin(parts.tail),
  };
  const [hipPart, shoulderPart, neckPart, tailPart] = parts.body.chain;
  const back = skins.body.lengths[0];
  const backTurn = skins.body.turns[0];
  // How high each joint is over the ground when all legs stand as painted.
  const getHigh = ({ height, chain }) => height - 1 - chain[0][1];
  const high = { hind: getHigh(parts.hind), front: getHigh(parts.front) };
  const middle = back / 2;
  const legs = {
    hind: { skin: skins.hind, side: 1, turns: HIND, foot: getFootPlace(parts.hind) },
    front: { skin: skins.front, side: -1, turns: FRONT, foot: getFootPlace(parts.front) },
  };

  // The foot next to the joint at the top, as painted.
  function getFootPlace({ height, chain }) {
    return { x: chain[3][0] - chain[0][0], up: height - 1 - chain[3][1] };
  }

  // walk: { done, all, long (a stride, in meters), gait }.
  function getWalk({ done, all, long, gait = "walk" }, meter) {
    const stride = long * meter;
    const power = clamp(Math.min(done, all - done) * 3);
    const feet = [0, 1, 2, 3].map((foot) => {
      const state = getHoof(done, all, foot, GAITS[gait]);
      const { isDown, share } = state;
      if (isDown) {
        return { x: state.at * stride, up: 0, isDown, share };
      }
      const t = share * share * (3 - 2 * share);
      const lift = (gait === "walk" ? 0.075 : 0.15) * (state.isShort ? 0.6 : 1);
      const x = mixOf(state.from, state.to, 0.2 * share + 0.8 * t) * stride;
      return { x, up: lift * tall * Math.sin(Math.PI * share) ** 0.8, isDown, share };
    });
    const round = done * 2 * Math.PI;
    const bounce = gait === "trot" ? 0.03 : 0.012;
    if (gait === "gallop") {
      // The body rocks: the front is high when the back is low.
      const rock = 0.07 * tall * power * Math.cos(round - 0.6);
      return {
        ...makeRest(feet, power),
        frontDown: 0.02 * tall * power + rock,
        hindDown: 0.02 * tall * power - rock,
        neck: (0.16 + 0.14 * Math.cos(round - 1.4)) * power,
        nose: -0.1 * power,
        tail: -0.75 * power + 0.12 * Math.sin(round) * power,
      };
    }
    return {
      ...makeRest(feet, power),
      // The front goes down when a front foot comes down, the back a quarter of a stride later.
      frontDown: bounce * tall * power * (1 + Math.cos(2 * round - 1.1)),
      hindDown: bounce * tall * power * (1 + Math.cos(2 * round + (gait === "trot" ? -1.1 : 2))),
      neck: 0.05 * power * Math.sin(2 * round - 0.6),
      nose: -0.04 * power * Math.sin(2 * round - 0.6),
      tail: 0.12 * power * Math.sin(round),
    };
  }

  function getLegTurns(kind, joint, foot, pose) {
    const { skin, side, turns, foot: rest } = legs[kind];
    const own = skin.turns;
    const keys = foot.isDown ? "down" : "up";
    const lies = Math.max(pose.lies, kind === "hind" ? pose.sits : 0);
    const low = own[2] + followKeys(turns[keys], foot.share) * pose.power;
    const toes =
      own[3] +
      (foot.isDown || pose.power > 0 ? followKeys(TOES[keys], foot.share) * pose.power : 0);
    const place = [foot.home + rest.x + foot.x, -rest.up - foot.up];
    // Folded under a body that lies: the front foot back under the chest, the hind one flat to the front.
    const lowNow =
      mixOf(low, kind === "hind" ? 1.45 : -1.75, lies) -
      (kind === "front" ? 1.1 * pose.rears + (foot.isNear ? 1.3 * pose.paw : 0) : 0);
    const toesNow = mixOf(toes, kind === "hind" ? 1.6 : -1.5, lies);
    if (kind === "front") {
      // In the air the front legs hang down from the chest, and a paw goes up to the face.
      const { rears } = pose;
      const up = foot.isNear ? pose.paw : 0;
      place[0] = mixOf(place[0], joint[0] + (foot.isNear ? 0.2 : 0.3) * tall, rears);
      place[1] = mixOf(place[1], joint[1] + 0.4 * tall, rears);
      place[0] += 0.16 * tall * up;
      place[1] -= 0.62 * tall * up;
    }
    const goal = [
      mixOf(place[0], kind === "hind" ? joint[0] + 0.3 * tall : joint[0] - 0.02 * tall, lies),
      mixOf(place[1], -0.05 * tall, lies),
    ];
    const heel = go(goal, lowNow, -skin.lengths[2]);
    // A real leg reaches farther, because the shoulder and the hip turn. In this flat picture it gets a bit longer.
    const far = Math.hypot(heel[0] - joint[0], heel[1] - joint[1]);
    const longer = Math.min(1.16, Math.max(1, far / ((skin.lengths[0] + skin.lengths[1]) * 0.985)));
    const [one, two] = reach(joint, heel, skin.lengths[0] * longer, skin.lengths[1] * longer, side);
    return { turns: [one, two, lowNow, toesNow], longer };
  }

  // wool: how far the ears and the coat go in the wind, in pixels.
  function draw(list, pose, { color = WHITE, wind = 0 } = {}) {
    const { lies, sits, rears } = pose;
    const down = Math.max(lies, sits);
    // To lie down it goes on its knees first, then the back follows.
    const frontLow =
      mixOf(high.front - pose.frontDown, 0.24 * tall, clamp(lies * 1.7)) +
      0.62 * tall * rears * (1 + 0.02 * Math.sin(pose.neck * 9));
    const hindLow = mixOf(
      high.hind - pose.hindDown,
      0.26 * tall,
      clamp(down * 1.7 - 0.7 * (lies > 0 ? 1 : 0)),
    );
    const hip = [-middle + 0.1 * tall * sits, -hindLow];
    const shoulder = [
      hip[0] + Math.sqrt(Math.max(1, back * back - (hindLow - frontLow) ** 2)),
      -frontLow,
    ];
    const turn = getTurn(shoulder[0] - hip[0], shoulder[1] - hip[1]);
    const turned = turn - backTurn;
    const onBody = ([x, y]) => {
      const [dx, dy] = [x - hipPart[0], y - hipPart[1]];
      const [c, s] = [Math.cos(turned), Math.sin(turned)];
      return [hip[0] + dx * c + dy * s, hip[1] - dx * s + dy * c];
    };
    const joints = { hind: onBody(hipPart), front: onBody(shoulderPart) };
    const add = (skin, look, shade, isEdged = true) => {
      if (isEdged) {
        list.add(skin, { ...look, ...EDGE, start: [look.start[0] + 1.3, look.start[1] + 1.3] });
      }
      list.add(skin, { ...look, row: -1, color: shade.map((value, i) => value * color[i]) });
    };
    const addLeg = (kind, foot, shade, aside, isEdged) => {
      const joint = [joints[kind][0] + aside, joints[kind][1] + 0.01 * tall * (aside > 0 ? 1 : 0)];
      const home = kind === "hind" ? -middle : middle;
      const { turns, longer } = getLegTurns(kind, joint, { ...foot, home: home + aside }, pose);
      add(skins[kind], { start: joint, turns, longer }, shade, isEdged);
    };
    const [nearHind, nearFront, farHind, farFront] = pose.feet;
    const aside = 0.05 * tall;
    if (lies < 0.8) {
      addLeg("hind", farHind, FAR_SHADE, aside, false);
      addLeg("front", farFront, FAR_SHADE, aside, false);
    }
    const tailTurns = skins.tail.turns.map(
      (own, i) => own + tailTurn + pose.tail * (1 + 0.5 * i) - turned * 0.4,
    );
    add(skins.tail, { start: onBody(tailPart), turns: tailTurns }, WHITE, false);
    // The neck goes behind the wool of the chest when it hangs down.
    const neckTurns = [
      skins.head.turns[0] - pose.neck + turned * 0.5,
      skins.head.turns[1] - pose.nose + turned * 0.3,
    ];
    // Its root sinks between the shoulders when the head goes down to the grass.
    const sinks = clamp(pose.neck / 1.6);
    const neckAt = onBody([neckPart[0] - 0.02 * tall * sinks, neckPart[1] + 0.15 * tall * sinks]);
    const drawHead = () =>
      add(
        skins.head,
        { start: neckAt, turns: neckTurns, loose: [-1.2 * wind + 3 * pose.ear, -3.5 * pose.ear] },
        WHITE,
        false,
      );
    const isLow = pose.neck > 0.9;
    if (isLow) {
      drawHead();
    }
    add(skins.body, { start: hip, turns: [turn] }, WHITE, false);
    if (!isLow) {
      drawHead();
    }
    addLeg("hind", nearHind, WHITE, 0, false);
    addLeg("front", { ...nearFront, isNear: true }, WHITE, 0, false);
    const poll = go(neckAt, neckTurns[0], skins.head.lengths[0]);
    return {
      // The middle of the back, for a rider.
      back: onBody([(hipPart[0] + shoulderPart[0]) / 2, neckPart[1] - 0.12 * tall]),
      nose: go(poll, neckTurns[1], skins.head.lengths[1]),
      neck: go(neckAt, neckTurns[0], skins.head.lengths[0] * 0.45),
    };
  }

  return { getWalk, draw, tall, high };
}

// An animal that does nothing yet. paw: how far the near front paw goes up to the face.
const makeRest = (feet, power) => ({ feet, power, ear: 0, lies: 0, sits: 0, rears: 0, paw: 0 });

function getEarShape([x, y, wide]) {
  return (atX, atY) => clamp(1.3 - Math.hypot(atX - x, atY - y) / wide);
}
