// The people and the animals of a view that is one whole painting: it puts each puppet together on the sheet of the frame,
// and gives it to the stage with its shadow and its mirror image.

import { getFloorDepth } from "../whole/floor.js";
import { MODE } from "../whole/kinds.js";
import { makeCast } from "./cast.js";

// art.puppetList: puppets.json. horizon: the row of the horizon. eye: how high we stand over the floor, in meters. Gives
// null when none of them shows: then the list is not loaded (see whole/art.js).
export function makePuppets({ stage, art, screen, horizon, eye }) {
  if (art.puppetList === undefined) {
    return null;
  }
  const cast = makeCast(art.puppetList);
  screen.setPuppetColors(cast.wardrobe.bytes, cast.wardrobe.width);
  const { meter, animals } = art.puppetList;

  const getFar = (foot) => getFloorDepth(foot, horizon);
  // How many units a meter is at a row.
  const getMeter = (foot) => (foot - horizon) / eye;

  // Lays a puppet on the stage. puppet: see cast.js. actor: { x, foot, side, wide, up (how many units over the ground), nearer
  // (a bit of depth), size, act }. ground: { shadow, lean, mirror, wade, swim } of the floor there: how much of the puppet the
  // grass or the water hides, from 0 to 1. who: its name, for the tests. Gives what draw of the puppet gives.
  function put(puppet, actor, who, ground = {}) {
    const { x, foot, side = 1, wide = 1, nearer = 0, up = 0, size = 1, act } = actor;
    const unit = puppet.meter / getMeter(foot) / size;
    let spots;
    const made = stage.makePuppet((list) => (spots = puppet.draw(list)), unit);
    if (made === null) {
      return spots;
    }
    const piece = { ...made, who, act };
    const { shadow = 0, lean = 0, mirror = 0, wade = 0, swim = 0 } = ground;
    const far = getFar(foot) - nearer;
    const under = piece.below / unit;
    const tall = piece.height / unit;
    const look = { piece, x, side, wide };
    const lying = (reach) => ({ far: getFar(foot + reach) - nearer, order: far });
    if (mirror > 0) {
      const image = { foot: foot - under, mode: MODE.mirror, alpha: mirror, stretch: -1 };
      stage.add({ ...look, ...lying(tall), ...image });
    }
    if (shadow > 0 && up === 0) {
      const flat = { mode: MODE.shadow, alpha: shadow, stretch: -0.22, lean };
      stage.add({ ...look, ...lying(tall * 0.22), foot: foot - 0.22 * under, ...flat });
    }
    // Grass and water hide the feet: water has a level line.
    const hidden = wade + swim > 0 ? wade + swim + under / tall : 0;
    const blades = hidden > 0 ? { mode: MODE.wade, snow: swim > 0 ? 1 + hidden : hidden } : {};
    stage.add({ ...look, ...blades, far, foot: foot + under - up });
    return spots;
  }

  // actor: see cast.js, with its place in the picture.
  const drawPerson = (actor, ground, wind) =>
    put(cast.getPerson(actor, wind), actor, actor.name, ground);

  const drawAnimal = (actor, ground, wind) =>
    put(cast.getAnimal(actor, wind), { ...actor, size: actor.tall }, actor.kind, ground);

  // Something that lies, stands or flies by itself, like a ball.
  const drawThing = (name, place, ground) => put(cast.getThing(name, place), place, name, ground);

  // A place next to the feet of a puppet, like a hand, in units of the picture.
  const toPicture = ([x, y], { x: at, foot, side = 1, wide = 1, up = 0, kind }) => {
    const share = getMeter(foot) / (animals[kind]?.meter ?? meter);
    return { x: at + x * share * side * wide, y: foot - up + y * share };
  };

  return { drawPerson, drawAnimal, drawThing, toPicture, getMeter, getFar };
}
