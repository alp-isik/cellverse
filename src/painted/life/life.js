// Everything that lives and moves in a painted view, drawn into the field of the near land: smoke, birds, ducks, the
// boat, people, small animals, fireflies and falling leaves. What the view does not name does not come.

import { clamp, getRandom, step } from "../engine/math.js";
import { FALLING, FIREFLY_PHASES, LAYER, LIGHT, getNumber } from "../engine/numbers.js";
import { FROZEN } from "../engine/land.js";
import { getCarry, getWind } from "../engine/wind.js";
import { makeBirds } from "./birds.js";
import { drawBoat } from "./boat.js";
import { makeCritters } from "./critters.js";
import { getMoments, isRoughWeather } from "./moments.js";
import { getResident } from "./resident.js";
import { drawSmoke } from "./smoke.js";
import { makeVisits } from "./visits.js";
import { makeWaterLife } from "./water-life.js";

const FRONT_FOOT = 999;
// Somebody throws bread in a bow, once in this many seconds.
const THROW_SECONDS = 4.2;
const FIREFLIES = 18;

export function makeLife(view, { field, land, pieces, figures, layers, unit }) {
  const { boat, perched } = land;
  const birds = makeBirds(pieces, unit);
  const critters = makeCritters(unit);
  const waterLife = makeWaterLife(pieces, layers.animals, unit);
  const visits = makeVisits(view);

  // The events that can happen now, and how likely each is next to the others.
  const moments = [
    { id: "gulls", slots: 2, weight: getGullWeight },
    {
      id: "flock",
      slots: 3,
      weight: ({ night, isRough }) => (night > 0.3 || isRough || !perched ? 0 : 1.3),
    },
    {
      id: "fish",
      slots: 1,
      weight: ({ ice, lowSun, isWarm }) => (ice > 0 || !isWarm ? 0 : 0.8 + 1.6 * lowSun),
    },
    {
      id: "squirrel",
      slots: 1,
      weight: ({ night, isRough }) => (night > 0.2 || isRough || !view.squirrel ? 0 : 0.5),
    },
    { id: "frog", slots: 1, weight: ({ isWarm }) => (isWarm && view.frog ? 0.7 : 0) },
    {
      id: "bats",
      slots: 2,
      weight: ({ night, lowSun, isWarm, isRough }) =>
        isWarm && !isRough && (night > 0.2 || lowSun > 0.75) ? 1.6 : 0,
    },
  ];

  function getGullWeight({ night, isRough, isWarm }) {
    if (night > 0.4 || isRough) {
      return 0;
    }
    return isWarm ? 1.1 : 0.5;
  }

  // Draws the life of a moment, and gives the rings on the water: [x, y, age, strength].
  // now: { time (the world clock in seconds), clock (the hour of the day), hour (its light, see colors.js), season,
  // weather, light (what throws the shadows), shifts }.
  function draw(now) {
    const { time, clock, hour, season, weather, light, shifts } = now;
    const getShift = (row) => shifts.getRow(row);
    const isRough = isRoughWeather(weather);
    visits.plan(time, {
      clock,
      isCold: !season.isWarm,
      isFrozen: season.ice > 0.15,
      isWet: weather.rain > 0.4 || weather.isStormy,
    });
    const events = getMoments(
      moments,
      time,
      {
        night: hour.night,
        lowSun: hour.lowSun,
        ice: season.ice,
        isWarm: season.isWarm,
        isRough,
      },
      now.shows,
    );
    const rings = [];

    drawChimneySmoke(now);
    if (season.ice < 0.1 && now.shows("ducks")) {
      const feeding = now.shows("people") ? visits.getFeeding(time) : null;
      rings.push(...waterLife.drawDucks(field, view.ducks, time, { feeding, getShift }));
    }
    drawBoat(field, boat, {
      place: view.jetty,
      time,
      shift: getShift(boat.foot),
      wind: getWind(boat.left / unit + 80, time, weather.wind),
      isAfloat: season.ice < FROZEN,
      layer: layers.jetty,
      unit,
    });
    const actors = now.shows("people")
      ? visits.getActors(time, { isCold: !season.isWarm, rain: weather.rain })
      : [];
    if (view.resident) {
      actors.push(...getResident(view.resident, clock));
      actors.sort((a, b) => a.foot - b.foot);
    }
    rings.push(...drawActors(actors, hour.shadow > 0.05 ? light : null, getShift));
    for (const event of events) {
      rings.push(...drawEvent(event, shifts, getShift));
    }
    if (view.owl && hour.night > 0.6 && !isRough) {
      critters.drawOwl(field, view.owl, time, getShift(view.owl.foot));
    }
    if (season.isWarm && hour.night > 0.3 && !isRough) {
      drawFireflies(time, getShift);
    }
    if (season.leavesFall) {
      drawLeaves(time, getShift, weather.wind);
    }
    return { rings, events, actors };
  }

  // More smoke in the evening and in the cold, less in the rain, and none on a warm day.
  function drawChimneySmoke({ time, hour, season, weather, shifts }) {
    if (!view.chimney || (season.isWarm && hour.lamp === 0)) {
      return;
    }
    const cold = season.isWarm ? 0 : 0.6;
    const amount = clamp(0.25 + 0.75 * step(hour.lamp, 0, 0.6) + cold - 0.5 * weather.rain);
    const getWindAt = (at) => getWind(view.chimney.x, at, weather.wind);
    drawSmoke(field, view.chimney, amount, time, getWindAt, unit, shifts.farShore);
  }

  // Draws one event of moments.js. Gives its rings.
  function drawEvent(event, shifts, getShift) {
    if (event.id === "fish") {
      return waterLife.drawFish(field, event, { ...view.water, ...view.fishWater }, getShift);
    }
    if (event.id === "frog") {
      return critters.drawFrog(field, event, view.frog, getShift);
    }
    if (event.id === "gulls") {
      birds.drawGulls(field, event, shifts.clouds);
    } else if (event.id === "squirrel") {
      critters.drawSquirrel(field, event, view.squirrel, getShift);
    } else if (event.id === "flock") {
      birds.drawFlock(field, event, perched, getShift(perched.foot));
    } else if (event.id === "bats") {
      birds.drawBats(field, event, shifts.farShore);
    }
    return [];
  }

  // The people and the dog: first all shadows, then all figures, then the leashes. Gives the rings of the bread.
  function drawActors(actors, light, getShift) {
    const rings = [];
    for (const actor of actors) {
      figures.drawShadow(field, actor, { light, shift: getShift(actor.foot) });
    }
    const hands = new Map();
    for (const actor of actors) {
      const shift = getShift(actor.foot);
      hands.set(actor, figures.draw(field, actor, { isShaded: land.isShaded, shift }));
    }
    for (const actor of actors) {
      if (actor.owner && hands.get(actor) && hands.get(actor.owner)) {
        figures.drawLeash(field, hands.get(actor.owner), hands.get(actor), actor.foot);
      }
      if (actor.pose === "throw") {
        rings.push(...drawCrumbs(actor, getShift(280)));
      }
    }
    return rings;
  }

  // Bread that flies from a hand to the water, and the rings where it lands.
  function drawCrumbs({ x, foot, side, seconds }, shift) {
    const round = seconds % THROW_SECONDS;
    const flight = (round - 0.6) / 0.9;
    if (flight < 0 || round > 3.6) {
      return [];
    }
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const far = 24 + 11 * i + 6 * getRandom(Math.floor(seconds / THROW_SECONDS), i);
      const goal = { x: x + side * far, foot: 255 + 3 * i };
      if (flight > 1) {
        rings.push([goal.x, goal.foot, round - 1.5 - 0.1 * i, 0.45]);
        continue;
      }
      const from = { x: x + side * 12, y: foot - 21 };
      const px = Math.round((from.x + (goal.x - from.x) * flight) * unit) + shift;
      const bow = 14 * flight * (1 - flight);
      const py = Math.round((from.y + (goal.foot - from.y) * flight - bow) * unit);
      drawDot(px, py, getNumber(LAYER.falling, FALLING.crumb), foot);
    }
    return rings;
  }

  // One unit of the picture in one color.
  function drawDot(x, y, number, foot) {
    field.mark(x, y, unit, unit);
    for (let k = 0; k < unit * unit; k++) {
      field.put(x + (k % unit), y + Math.floor(k / unit), number, foot);
    }
  }

  // Fireflies drift over the meadow. Each blinks at its own moment (see cycle in colors.js).
  function drawFireflies(time, getShift) {
    for (let i = 0; i < FIREFLIES; i++) {
      const y = 290 + getRandom(i, 22) * 52 + 6 * Math.sin(time * 0.31 + i * 2);
      const own = getRandom(i, 21) * 640 + 14 * Math.sin(time * 0.19 + i);
      const x = Math.round(own * unit) + getShift(y);
      const row = Math.round(y * unit);
      field.mark(x, row, 1, 1);
      field.put(x, row, getNumber(LAYER.lights, LIGHT.firefly + (i % FIREFLY_PHASES)), FRONT_FOOT);
    }
  }

  // Leaves let go of a tree, swing down with the wind and lie on the grass for a moment.
  function drawLeaves(time, getShift, strength) {
    view.crowns.forEach((crown, tree) => {
      for (let i = 0; i < crown.count; i++) {
        const seed = tree * 100 + i;
        // How long a leaf falls and lies there. Then the next one lets go, at another place.
        const round = 7 + 3 * getRandom(seed, 41);
        const turn = Math.floor(time / round + getRandom(seed, 42));
        const born = (turn - getRandom(seed, 42)) * round;
        const long = round * 0.8;
        const fall = Math.min(1, (time - born) / long);
        const leaf = seed + 7 * (turn % 9973);
        const startX = crown.left + getRandom(leaf, 43) * (crown.right - crown.left);
        const startY = crown.top + getRandom(leaf, 44) * (crown.bottom - crown.top);
        const endY = crown.ground - 6 + getRandom(leaf, 45) * 24;
        const carried = getCarry(startX, born, Math.min(time, born + long), strength);
        const drift = 20 * fall + (60 * carried) / long + 5 * Math.sin(fall * 17 + i);
        const x = Math.round((startX + drift) * unit) + getShift(crown.ground);
        const y = Math.round((startY + (endY - startY) * fall) * unit);
        const color = FALLING.leaves + crown.color + (i % crown.colorCount);
        const side = fall < 1 ? Math.floor(fall * 34 + i) % 3 : 0;
        field.mark(x - unit, y - unit, 3 * unit, 3 * unit);
        for (let k = -1; k < unit; k++) {
          const across = side === 1 ? 0 : k;
          const down = side === 0 ? 0 : k;
          field.put(x + across, y + down, getNumber(LAYER.falling, color), FRONT_FOOT);
        }
      }
    });
  }

  return { draw };
}
