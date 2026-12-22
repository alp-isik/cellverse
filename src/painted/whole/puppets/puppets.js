// The people and the animals of a view: puppets that bend, walk and do things. This file dresses them, puts each one
// together on the sheet of the frame, and gives it to the stage with its shadow and its mirror image.

import { getDepth, getFloorAway } from "../floor.js";
import { MODE } from "../kinds.js";
import { applyAnimalAct, live } from "./animal-acts.js";
import { makeAnimal } from "./animal.js";
import { applyAct, stand } from "./acts.js";
import { makeDress } from "./dress.js";
import { makeWardrobe } from "./looks.js";
import { makePerson } from "./person.js";

// From this speed on, an animal trots, in meters per second.
const TROT_FROM = 1.8;
// What the painted parts of an animal do not say.
const SHAPES = { sheep: { tailTurn: 3 } };
// The coat of an animal: its paint times this color.
const COATS = { kangal: [1, 0.93, 0.82], sheep: [1, 0.99, 0.94] };

// art.puppetList: puppets.json. horizon: the row of the horizon. eye: how high we stand over the floor, in meters.
export function makePuppets({ stage, art, screen, horizon, eye }) {
  const { meter, tones, people, animals: animalList, things } = art.puppetList;
  const persons = Object.fromEntries(
    Object.entries(people).map(([name, person]) => [name, makePerson(person)]),
  );
  const animals = Object.fromEntries(
    Object.entries(animalList).map(([name, animal]) => [name, makeAnimal(animal, SHAPES[name])]),
  );
  const wardrobe = makeWardrobe(tones);
  screen.setPuppetColors(wardrobe.bytes, wardrobe.width);
  const dress = makeDress(things, meter);

  const getFar = (foot) => getDepth(getFloorAway(foot, horizon));
  // How many units a meter is at a row.
  const getMeter = (foot) => (foot - horizon) / eye;

  // Lays a puppet on the stage. draw(list): adds its parts. place: { x, foot, side, wide }. ground: { shadow, lean, mirror,
  // wade, swim } of the floor there: how much of it the grass or the water hides, from 0 to 1.
  function put(
    draw,
    { x, foot, side = 1, wide = 1, nearer = 0, up = 0, size = 1, fine = meter, who, act },
    ground = {},
  ) {
    const unit = fine / getMeter(foot) / size;
    const made = stage.makePuppet(draw, unit);
    if (made === null) {
      return;
    }
    // For the tests: who this is, and what it does.
    const piece = { ...made, who, act };
    const { shadow = 0, lean = 0, mirror = 0, wade = 0, swim = 0 } = ground;
    const far = getFar(foot) - nearer;
    const under = piece.below / unit;
    const tall = piece.height / unit;
    const look = { piece, x, side, wide };
    const lying = (reach) => ({ far: getFar(foot + reach) - nearer, order: far });
    if (mirror > 0) {
      stage.add({
        ...look,
        ...lying(tall),
        foot: foot - under,
        mode: MODE.mirror,
        alpha: mirror,
        stretch: -1,
      });
    }
    if (shadow > 0 && up === 0) {
      const flat = { mode: MODE.shadow, alpha: shadow, stretch: -0.22, lean };
      stage.add({ ...look, ...lying(tall * 0.22), foot: foot - 0.22 * under, ...flat });
    }
    // Grass and water hide the feet: water has a level line.
    const hidden = wade + swim > 0 ? wade + swim + under / tall : 0;
    const blades = hidden > 0 ? { mode: MODE.wade, snow: swim > 0 ? 1 + hidden : hidden } : {};
    stage.add({ ...look, ...blades, far, foot: foot + under - up });
  }

  // actor: { name (see looks.js), clothes, isCold, isBarefoot, walk (see getWalk in person.js), act, seconds, left, time, seed,
  // holds, toUs, x, foot, side, wide }.
  function drawPerson(actor, ground, wind = 0) {
    const { who, row, wears } = wardrobe.getDress(actor);
    const person = persons[who];
    const { walk, act, time, seed = 1 } = actor;
    const pose = person.getWalk(walk, meter);
    const now = { ...actor, seed, tall: person.tall };
    const { aside = 1, wide = 1, isAway } = actor;
    if (aside < 1) {
      // The steps of somebody who comes or goes at a slant are short in the picture, and we see more of the face, or less.
      const share = aside / wide;
      pose.near.x *= share;
      pose.far.x *= share;
      pose.armNear.up *= share;
      pose.armFar.up *= share;
      pose.head.look = aside < 0.5 ? (isAway ? -1 : 1) : 0;
    }
    stand(pose, now, 1 - 0.85 * pose.sway);
    let holds = { ...actor.holds };
    if (wears.stick) {
      holds.stick = 0.1;
      pose.armNear.up = 0.32 + 0.5 * (pose.armNear.up - 0.04);
      pose.armNear.bend = 0.75;
    }
    if (holds.umbrella !== undefined) {
      Object.assign(pose.armNear, { up: 0.36, bend: 2.0 });
    }
    if (act) {
      holds = { ...holds, ...applyAct(act, pose, now) };
    }
    const hair =
      (0.6 + wind) * 3 * (0.55 + 0.45 * Math.sin(time * 2.3 + seed)) +
      2 * wind * Math.sin(time * 6.1 + seed);
    const parts = person.parts;
    const own = dress.getThings({ wears, tall: person.tall, head: parts.head }, holds);
    let spots;
    put(
      (list) =>
        (spots = person.draw(list, pose, { row, wind: hair * (actor.side ?? 1), things: own })),
      { ...actor, who: actor.name },
      ground,
    );
    return spots;
  }

  // actor: { kind, walk (see getWalk in animal.js), act, seconds, left, time, seed, wags, color, x, foot, side, wide, tall }.
  // tall: 1 as big as painted.
  function drawAnimal(actor, ground, wind = 0) {
    const animal = animals[actor.kind];
    const { meter: fine } = animalList[actor.kind];
    const { act, time, seed = 1, color = COATS[actor.kind], tall = 1 } = actor;
    const long = (actor.walk.long / tall) * ((actor.aside ?? 1) / (actor.wide ?? 1));
    const gait = actor.walk.gait ?? (actor.speed > TROT_FROM ? "trot" : "walk");
    const pose = animal.getWalk({ ...actor.walk, gait, long }, fine);
    const now = { ...actor, seed };
    live(pose, now);
    if (act) {
      applyAnimalAct(act, pose, now);
    }
    let spots;
    const drawParts = (list) =>
      (spots = animal.draw(list, pose, { color, wind: wind * Math.sin(time * 4 + seed) }));
    put(drawParts, { ...actor, size: tall, fine, who: actor.kind }, ground);
    return spots;
  }

  // Something that lies, stands or flies by itself, like a ball.
  function drawThing(name, { turn = 0, color, ...place }, ground) {
    put((list) => dress.add(list, name, [0, 0], turn, color), { ...place, who: name }, ground);
  }

  // A place next to the feet of a puppet, like a hand, in units of the picture.
  const toPicture = ([x, y], { x: at, foot, side = 1, wide = 1, up = 0, kind }) => {
    const share = getMeter(foot) / (animalList[kind]?.meter ?? meter);
    return { x: at + x * share * side * wide, y: foot - up + y * share };
  };

  return {
    drawPerson,
    drawAnimal,
    drawThing,
    put,
    toPicture,
    getMeter,
    getFar,
  };
}
