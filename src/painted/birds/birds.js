// Puts the birds of a view together: each one is drawn on the sheet of the puppets, and the stage takes it from there.

import { MODE } from "../whole/kinds.js";
import { mixOf } from "../puppets/bones.js";
import { step } from "../engine/math.js";
import { makeBody } from "./body.js";
import { toPicture } from "./flight.js";
import { BIRD_KINDS } from "./kinds.js";
import {
  CROUCHES,
  SETTLES,
  getCrouching,
  getFlying,
  getSettling,
  getStanding,
  mixPose,
} from "./poses.js";

// So many pixels of the sheet are a unit of the picture.
const DENSITY = 4;

// list: birds.json. horizon: the row of our eyes.
export function makeBirds({ stage, list, horizon }) {
  const kinds = Object.fromEntries(
    Object.entries(list).map(([name, bird]) => {
      const kind = BIRD_KINDS[name];
      const body = makeBody(bird, kind);
      // Its feet stand a bit before its hips.
      const footing = body.hip[0] + 0.22 * body.legLong;
      return [name, { ...kind, body, footing, standing: getStanding(body.trunk) }];
    }),
  );

  // Where the shoulders are when it stands at a place in space.
  function getStand(name, [right, away, up], yaw) {
    const { footing, body } = kinds[name];
    return [right - Math.cos(yaw) * footing, away - Math.sin(yaw) * footing, up + body.stands];
  }

  // place: its shoulders in space. feet: see draw in body.js. ground: { shadow, mirror } when it stands on one, with foot, its row. act: for the tests.
  function put(name, { place, pose, feet, far, alpha = 1, act, ground = null }) {
    const { x, y, meter } = toPicture(place, horizon);
    const view = { across: place[0] / place[1], up: place[2] / place[1] };
    const { body } = kinds[name];
    const made = stage.makePuppet(
      (skins) => body.draw(skins, pose, view, meter * DENSITY, feet),
      DENSITY,
    );
    if (made === null) {
      return;
    }
    const piece = { ...made, who: name, act };
    const under = made.below / DENSITY;
    if (ground !== null) {
      const tall = made.height / DENSITY;
      const { row, shadow = 0, mirror = 0, lean = 0 } = ground;
      // How far its lowest pixel is over the ground.
      const over = row - y - under;
      const lying = { piece, x, order: far, far: far + 0.002 };
      if (mirror > 0) {
        const image = { foot: row + over, mode: MODE.mirror, alpha: mirror, stretch: -1 };
        stage.add({ ...lying, ...image });
      }
      if (shadow > 0) {
        const flat = { mode: MODE.shadow, stretch: -0.22, lean: lean * tall };
        stage.add({ ...lying, ...flat, foot: row, alpha: shadow * (1 - step(over, 2, 30)) });
      }
    }
    stage.add({ piece, x, foot: y + under, far, alpha });
  }

  // On its feet, at a place in space. crouch: how deep it bends its knees, as a share of its legs; under 0 it stretches them.
  function drawStanding(name, { place, yaw, pose, crouch = 0, spread = 1, ...look }) {
    const { body, footing } = kinds[name];
    const [right, away, up] = getStand(name, place, yaw);
    const drop = crouch * body.legLong;
    const aside = 0.16 * body.legLong * spread;
    const height = -(body.stands - drop);
    const feet = [
      [footing, -aside, height],
      [footing + 0.12 * body.legLong, aside, height],
    ];
    const shoulders = [right, away, up - drop];
    put(name, { ...look, place: shoulders, pose: { ...pose, yaw }, feet });
  }

  // In the air. flight: see flight.js. seconds: since it left.
  function drawFlying(name, { flight, seconds, seed, isStart = true, isEnd = true, ...look }) {
    const kind = kinds[name];
    const { body, tempo, footing } = kind;
    const now = flight.at(seconds);
    // What only crosses the picture was in the air long before.
    const age = isStart ? seconds : seconds + 60;
    const left = isEnd ? flight.long - seconds : 60;
    const { pose, rise, legs, push } = getFlying(kind, { ...now, age, left, seed });
    // The first beat comes out of the crouch.
    const start = getCrouching(kind, kind.standing, 0).pose;
    const own = mixPose(
      { ...start, yaw: now.yaw },
      { ...pose, yaw: now.yaw },
      step(age, 0, 0.16 * tempo),
    );
    const free = step(age, 0, 0.5) * step(left, 0, 0.6 * tempo);
    const place = [...now.place];
    place[2] += rise * body.span * free;
    const feet = getFeet({
      body,
      footing,
      pose: own,
      legs,
      push,
      trails: kind.trails,
      left,
      tempo,
    });
    put(name, { ...look, place, pose: own, feet, act: "fly" });
  }

  // The legs lie in the feathers or behind the bird, come forward before it lands, and find the ground at the end.
  function getFeet({ body, footing, pose, legs, push, trails = false, left, tempo }) {
    if (legs === 0 && push === 0 && !trails) {
      return null;
    }
    const { pitch } = pose;
    const [hipX, hipY] = [
      body.hip[0] * Math.cos(pitch - body.trunk) - body.hip[1] * Math.sin(pitch - body.trunk),
      body.hip[0] * Math.sin(pitch - body.trunk) + body.hip[1] * Math.cos(pitch - body.trunk),
    ];
    // The angle of the leg: 0 points to the front, a quarter turn straight down, and half a turn back.
    const behind = Math.PI - pitch - 0.12;
    const forward = mixOf(behind, 0.95, legs);
    const angle = mixOf(forward, 2.2, push);
    const long = body.legLong * mixOf(trails ? 0.97 : 0.3, 0.92, Math.max(legs, push));
    const down = step(left, 0.3 * tempo, 0);
    return [-1, 1].map((side) => [
      mixOf(hipX + Math.cos(angle) * long, footing, down) + (side > 0 ? 0.12 * body.legLong : 0),
      side * 0.16 * body.legLong,
      mixOf(hipY - Math.sin(angle) * long, -body.stands, down),
      (1 - down) * mixOf(1.3, 0.2, legs),
    ]);
  }

  // Its feet touched the ground some seconds ago. Gives false when it is all done.
  function drawSettling(name, { flight, seed, seconds, time, ...look }) {
    const kind = kinds[name];
    const w = seconds / kind.tempo;
    if (w > SETTLES) {
      return false;
    }
    const now = flight.at(flight.long);
    const last = getFlying(kind, { ...now, age: flight.long, left: 0, seed }).pose;
    const { pose, crouch } = getSettling(kind, kind.standing, last, w, time);
    drawStanding(name, { ...look, pose, crouch, act: "settle" });
    return true;
  }

  // seconds: until it jumps. Gives false when it is too early.
  function drawCrouching(name, { seconds, ...look }) {
    const kind = kinds[name];
    const w = -seconds / kind.tempo;
    if (w < -CROUCHES) {
      return false;
    }
    drawStanding(name, { ...look, ...getCrouching(kind, kind.standing, w), act: "crouch" });
    return true;
  }

  return { kinds, getStand, put, drawStanding, drawFlying, drawSettling, drawCrouching };
}
