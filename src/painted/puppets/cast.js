// The cast: every painted person, animal and thing as a puppet, dressed and in the pose of the moment. The two engines take
// the parts from here: whole/ draws them on the graphics card (puppets.js), the lake with the processor (flat.js).

import { applyAnimalAct, live } from "./animal-acts.js";
import { makeAnimal } from "./animal.js";
import { applyAct, stand } from "./acts.js";
import { makeDress } from "./dress.js";
import { makeWardrobe } from "./looks.js";
import { makePersonBack } from "./person-back.js";
import { makePerson } from "./person.js";
import { applyBackAct, isBackAct } from "./back-acts.js";

// From this speed on, an animal trots, in meters per second.
const TROT_FROM = 1.8;
// What the painted parts of an animal do not say.
const SHAPES = { sheep: { tailTurn: 3 } };
// The coat of an animal: its paint times this color.
export const COATS = { kangal: [1, 0.93, 0.82], sheep: [1, 0.99, 0.94] };

// puppetList: puppets.json. groups: the looks that a view needs (see LOOKS in looks.js), by default all. mostSets: how many
// sets of clothes each one has.
export function makeCast(
  { meter, tones, people, animals: animalList, things },
  { groups, mostSets } = {},
) {
  const persons = Object.fromEntries(
    Object.entries(people).map(([name, person]) => [name, makePerson(person)]),
  );
  const backs = Object.fromEntries(
    Object.entries(people).map(([name, person]) => [name, makePersonBack(person)]),
  );
  const animals = Object.fromEntries(
    Object.entries(animalList).map(([name, animal]) => [name, makeAnimal(animal, SHAPES[name])]),
  );
  const wardrobe = makeWardrobe(tones, groups, mostSets);
  const dress = makeDress(things, meter);

  // actor: { name (see looks.js), clothes, isCold, isBarefoot, walk (see getWalk in person.js), act, detail, seconds, left,
  // time, seed, holds, side, wide, aside, isAway }. Gives { draw(list), meter }: draw adds the bent parts, around the point on
  // the ground under the body, and gives the places of its hands, head and back.
  function getPerson(actor, wind = 0) {
    const { who, row, wears } = wardrobe.getDress(actor);
    const person = persons[who];
    const { walk, act, time, seed = 1, aside = 1, wide = 1, isAway, side = 1 } = actor;
    const pose = person.getWalk(walk, meter);
    const now = { ...actor, seed, tall: person.tall };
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
    // From behind: who walks away from us, with nothing on the back, and who looks out over the water.
    const isFromBehind =
      isBackAct(act) ||
      (isAway && aside < 0.4 && !wears.rucksack && !wears.scarf && !wears.woolHat);
    if (isFromBehind) {
      const back = backs[who];
      const own = back.fromSide(pose, now);
      applyBackAct(act, own, now);
      return { draw: (list) => back.draw(list, own, { row }), meter };
    }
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
    const own = dress.getThings({ wears, tall: person.tall, head: person.parts.head }, holds);
    const look = { row, wind: hair * side, things: own };
    return { draw: (list) => person.draw(list, pose, look), meter };
  }

  // actor: { kind, walk (see getWalk in animal.js), act, seconds, left, time, seed, wags, color, wide, aside, tall }. tall: 1 as
  // big as painted.
  function getAnimal(actor, wind = 0) {
    const animal = animals[actor.kind];
    const { meter: fine } = animalList[actor.kind];
    const { walk, act, time, seed = 1, color = COATS[actor.kind], tall = 1 } = actor;
    const long = (walk.long / tall) * ((actor.aside ?? 1) / (actor.wide ?? 1));
    const gait = walk.gait ?? (actor.speed > TROT_FROM ? "trot" : "walk");
    const pose = animal.getWalk({ ...walk, gait, long }, fine);
    const now = { ...actor, seed };
    live(pose, now);
    if (act) {
      applyAnimalAct(act, pose, now);
    }
    const look = { color, wind: wind * Math.sin(time * 4 + seed) };
    return { draw: (list) => animal.draw(list, pose, look), meter: fine };
  }

  const getThing = (name, { turn = 0, color } = {}) => ({
    draw: (list) => dress.add(list, name, [0, 0], turn, color),
    meter,
  });

  return { getPerson, getAnimal, getThing, wardrobe };
}
