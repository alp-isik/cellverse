// What lives in the rainforest: boats on the river, people on the deck of the tower, mist that climbs out of the trees, and
// the animals of the place. The Amazon has macaws, toucans, howler monkeys and sloths, the Congo grey parrots and colobus
// monkeys, and Borneo hornbills and orangutans. It follows from the clock alone.

import { clamp, getNoise, getRandom, step } from "../../engine/math.js";
import { getMoments } from "../../life/moments.js";
import { drawClouds } from "../../whole/clouds.js";
import { getDepth } from "../../whole/floor.js";
import { MODE } from "../../whole/kinds.js";
import { drawShower } from "../../whole/shower.js";
import { makeStanding } from "../../whole/standing.js";
import { makeFloorWay } from "../../whole/strolls.js";

const HORIZON = 121;
// How high our eyes are over the river, and over the deck of the tower, in meters.
const RIVER_EYE = 47;
const DECK_EYE = 5.07;
// The deck is half as far away as a floor at its row, see tools/painted/rainforest_painting.py.
const DECK_NEARER = 0.13;
const WARM = [1, 0.76, 0.42];
const WAKE = [0.86, 0.94, 0.98];
const DROP = [0.8, 0.9, 1];

const CLOUDS = [
  { piece: "cloudTower", x: 420, y: 96, size: 0.8, speed: 0.4, from: 0 },
  { piece: "cloudSoft", x: 610, y: 70, size: 0.9, speed: 0.45, from: 0 },
  { piece: "cloudTiny", x: 250, y: 108, size: 0.7, speed: 0.3, from: 0 },
  { piece: "cloudTower", x: 860, y: 104, size: 0.6, speed: 0.35, from: 0 },
  { piece: "cloudLow", x: 1010, y: 112, size: 0.8, speed: 0.3, from: 0 },
  { piece: "cloudRagged", x: 120, y: 62, size: 1, speed: 0.55, from: 0.3 },
  { piece: "cloudTower", x: 700, y: 88, size: 1.05, speed: 0.5, from: 0.4 },
  { piece: "streakMiddle", x: 330, y: 30, size: 1.1, speed: 0.8, from: 0.3 },
];

// The way of the boats down the river, from the horizon to where it goes out of sight behind the crowns before us, in
// pixels of the painting. It keeps to the deep water, so it is the same at low water.
const CHANNEL = [
  ...[
    [345, 380],
    [318, 385],
    [288, 392],
    [302, 400],
    [360, 407],
    [460, 416],
    [560, 424],
    [642, 432],
  ],
  ...[
    [666, 441],
    [640, 452],
    [560, 458],
    [440, 466],
    [300, 472],
    [200, 484],
    [130, 500],
    [92, 525],
  ],
  ...[
    [112, 545],
    [180, 570],
    [260, 598],
    [350, 624],
    [460, 640],
    [580, 648],
    [690, 668],
    [850, 700],
  ],
];
const RIVER_WAY = makeFloorWay(
  CHANNEL.map(([x, y]) => ({ x: x / 2.4, foot: (y - 78) / 2.4 })),
  HORIZON,
  RIVER_EYE,
);
// speed in meters a second, round: how often one can come, in seconds, and from: the share of the way where it comes into
// view. Farther up the river, a boat is smaller than a pixel.
const BOATS = {
  ship: { pieces: ["ship"], speed: 5.5, round: 330, share: 0.75, from: 0.64 },
  longBoat: { pieces: ["longBoat"], speed: 8, round: 190, share: 0.75, from: 0.64 },
  // The canoe only goes along the near bend.
  canoe: { pieces: ["canoe1", "canoe2"], speed: 1.3, round: 260, share: 0.75, from: 0.93 },
};
// The boats are painted for 2.6 units a meter. Here they are a bit bigger than that, or nobody would see who is in them.
const BOAT_UNITS = 2;

// Who is on the deck, in 3 parts of the day. The scientists come early, the visitors later.
const DECK_HOURS = [
  { hours: [6, 9.6], share: 0.9 },
  { hours: [10, 13], share: 0.55 },
  { hours: [14.6, 18.2], share: 0.85 },
];
const PEOPLE = {
  scientist: ["scientist", "scientistLooks"],
  ranger: ["rangerPoints", "rangerWrites"],
  photographer: ["photographer", "photographerLooks"],
  visitor: ["visitor", "visitorLooks"],
};
const SPOTS = [
  { x: 474, foot: 309 },
  { x: 546, foot: 306 },
  { x: 604, foot: 312 },
];
const FADE_HOURS = 0.006;

// The animals of each land. flyers cross the forest, guests sit on the rail when nobody is there, and climbers live in
// the crowns near us.
const LANDS = {
  america: {
    flyers: [
      { up: "macawUp", down: "macawDown", count: 2, beats: 3.4, speed: 34, size: 1 },
      { up: "toucanFlies", down: "toucanFlies", count: 1, beats: 2, speed: 26, size: 0.9 },
    ],
    guests: ["macaw", "toucan"],
    climbers: { rests: "howler", moves: "howlerWalks" },
    hangs: { piece: "sloth", x: 396, y: 107.5, size: 0.95 },
    butterflies: 3,
  },
  africa: {
    flyers: [{ up: "parrotUp", down: "parrotDown", count: 6, beats: 5.2, speed: 38, size: 0.9 }],
    guests: [],
    climbers: { rests: "colobus", moves: "colobusLeaps" },
    bats: 26,
    butterflies: 0,
  },
  borneo: {
    flyers: [{ up: "hornbillUp", down: "hornbillDown", count: 2, beats: 2, speed: 30, size: 1 }],
    guests: ["hornbill"],
    climbers: { rests: "orangutan", moves: "orangutan" },
    hangs: { piece: "orangutanHangs", x: 500, y: 106, size: 0.7 },
    bats: 26,
    butterflies: 0,
  },
  // Like the land around the Malay Peninsula, which has the hornbills of Borneo, but no wild orangutans.
  malaya: {
    flyers: [{ up: "hornbillUp", down: "hornbillDown", count: 2, beats: 2, speed: 30, size: 1 }],
    guests: ["hornbill"],
    bats: 26,
    butterflies: 0,
  },
  // Rainforests with animals of their own that are not painted: Madagascar, Sri Lanka, New Guinea, the islands. Big fruit
  // bats and blue butterflies live in most of them.
  elsewhere: { flyers: [], guests: [], bats: 26, butterflies: 3 },
};
// Where the animals of each land live, in degrees.
const HOMES = [
  { land: "america", south: -28, north: 11.5, west: -92, east: -34 },
  // Central America, without the islands of the Caribbean.
  { land: "america", south: 11.5, north: 21, west: -97, east: -82.5 },
  { land: "africa", south: -12, north: 12, west: -18, east: 42 },
  // The orangutans of Borneo, and of the north of Sumatra.
  { land: "borneo", south: -4.6, north: 7.5, west: 108.7, east: 119.5 },
  { land: "borneo", south: 1, north: 5.8, west: 95, east: 99.4 },
  { land: "malaya", south: -9, north: 13, west: 95, east: 119.5 },
];

export function getLand({ latitude, longitude }) {
  const home = HOMES.find(
    ({ south, north, west, east }) =>
      latitude >= south && latitude <= north && longitude >= west && longitude <= east,
  );
  return home?.land ?? "elsewhere";
}

// Who comes to the tower: people of the place.
const TEAMS = {
  america: ["ranger", "photographer", "visitor"],
  africa: ["scientist", "ranger"],
  borneo: ["photographer", "visitor"],
  malaya: ["photographer", "visitor"],
  elsewhere: ["scientist", "ranger", "visitor"],
};

const RAIL = { y: 261.5, far: getDepth(0.6) };
const GUEST = { x: 536, round: 210 };
// The tops of crowns near us, where a monkey can sit.
const PERCHES = [
  { x: 316, foot: 272 },
  { x: 228, foot: 285 },
  { x: 298, foot: 249 },
  { x: 341, foot: 302 },
  { x: 384, foot: 233 },
];
const CLIMBER = { round: 170, leap: 1.3, size: 1.05 };
const BLOOMS = [
  { x: 180, y: 262 },
  { x: 268, y: 284 },
  { x: 344, y: 300 },
  { x: 402, y: 268 },
  { x: 92, y: 250 },
];
const HOUSE_LIGHTS = [
  { x: 134, y: 200 },
  { x: 145, y: 200.5 },
  { x: 155.5, y: 200 },
  { x: 175, y: 205 },
];
const KITCHEN = { x: 146, y: 191 };

export function makeLife({ stage }) {
  const deck = makeStanding(stage, { horizon: HORIZON, eye: DECK_EYE });
  const river = makeStanding(stage, { horizon: HORIZON, eye: RIVER_EYE });

  // A boat on its way down or up the river. It turns with the bends: seen from its bow, it is short.
  function drawBoat(name, kind, i, now) {
    const { time, clock, hour, weather } = now;
    const { pieces, speed, round, share, from } = BOATS[name];
    const number = Math.floor(time / round + i * 0.37);
    const seconds = (time / round + i * 0.37 - number) * round;
    const isLate = hour.night > 0.4 || clock < 5;
    if (weather.isStormy || getRandom(number, 11 + i) > (isLate ? 0.25 : 1) * share) {
      return;
    }
    const start = from * RIVER_WAY.length;
    const walked = seconds * speed;
    const length = RIVER_WAY.length - start;
    if (walked > length) {
      return;
    }
    const isUp = getRandom(number, 15 + i) > 0.5;
    const getGone = (meters) => Math.max(0, Math.min(length, isUp ? length - meters : meters));
    const [here, next] = [walked, walked + 6].map((meters) =>
      RIVER_WAY.at(start + getGone(meters)),
    );
    const meter = river.getMeter(here.foot);
    const across = (next.x - here.x) / meter;
    // One meter away from us is a much smaller step in the picture than one meter to the side.
    const wide = Math.max(0.45, Math.min(1, Math.abs(across) / 6));
    const size = meter / BOAT_UNITS;
    const side = across > 0 ? -1 : 1;
    // It comes out of the haze far away. The canoe leaves its place at the bank.
    const gone = getGone(walked);
    const alpha = clamp(Math.min(gone / 60, name === "canoe" ? (length - gone) / 8 : 1));
    const bob = 0.12 * size * Math.sin(time * 1.8 + i);
    const piece = pieces[Math.floor(time / 0.8) % pieces.length];
    const place = { x: here.x, far: river.getFar(here.foot), size, side, wide };
    const { units } = stage.pieces[piece];
    stage.add({
      piece,
      ...place,
      foot: here.foot,
      far: river.getFar(here.foot + units * size * 0.7),
      order: place.far,
      mode: MODE.mirror,
      stretch: -0.7,
      alpha: 0.4 * alpha,
    });
    drawWake({ ...here, side, meter, wide, isLoud: name !== "canoe", alpha }, now);
    stage.add({ piece, ...place, foot: here.foot + 0.6 * size + bob, alpha });
    if (hour.lamp > 0) {
      const light = { color: WARM, far: place.far - 0.01, alpha: 0.8 * hour.lamp * alpha };
      const y = here.foot - units * size * 0.6;
      stage.addGlow({ x: here.x - side * 3 * size, y, radius: 1.5 + 3 * size, ...light, star: 2 });
    }
  }

  // 2 bright lines run out to both sides behind a boat, and the water at its bow is white.
  function drawWake({ x, foot, side, meter, wide, isLoud, alpha }, { time }) {
    const long = (isLoud ? 34 : 9) * meter;
    const look = { width: Math.max(0.35, 0.28 * meter), color: WAKE };
    const parts = 6;
    for (let part = 0; part < parts; part++) {
      const [near, end] = [part / parts, (part + 1) / parts];
      const strength =
        alpha * (isLoud ? 0.75 : 0.4) * (1 - near) * (0.75 + 0.25 * Math.sin(time * 5 - part));
      for (const way of [-1, 1]) {
        const at = (share) => ({
          x: x + side * long * share * (0.25 + 0.75 * wide),
          y: foot + way * share * (0.7 + 1.3 * (1 - wide)) * 1.6 * meter,
        });
        const row = Math.max(foot, at(end).y);
        stage.addLine(at(near), at(end), {
          ...look,
          far: river.getFar(row + 0.4),
          alpha: strength,
        });
      }
    }
  }

  // Who stands on the deck and looks out over the forest.
  function drawPeople(now) {
    const { time, clock, weather, place } = now;
    if (weather.isStormy || weather.rain > 0.3) {
      return false;
    }
    const day = Math.floor(time / (24 * 3600));
    let isSomebody = false;
    DECK_HOURS.forEach(({ hours: [from, to], share }, part) => {
      const seed = day * 3 + part;
      const alpha = clamp(Math.min(clock - from, to - clock) / FADE_HOURS);
      if (alpha <= 0 || getRandom(seed, 21) > share) {
        return;
      }
      isSomebody = true;
      const team = TEAMS[getLand(place)];
      const count = 1 + Math.floor(getRandom(seed, 22) * team.length);
      for (let i = 0; i < count; i++) {
        const name = team[(i + seed) % team.length];
        const { x, foot } = SPOTS[(i + seed) % SPOTS.length];
        const looks = getRandom(Math.floor(time / (17 + 5 * i)), 23 + i) > 0.5;
        const piece = PEOPLE[name][looks ? 1 : 0];
        // They breathe, and shift from one foot to the other.
        const shift = 0.5 * Math.sin(time / 7 + i * 2);
        deck.draw(piece, { x: x + shift, foot, alpha, nearer: DECK_NEARER }, now);
      }
    });
    return isSomebody;
  }

  // When the deck is empty, a bird comes and sits on the rail for a while.
  function drawGuest(now, isSomebody) {
    const { time, hour, weather, place } = now;
    const { guests } = LANDS[getLand(place)];
    const slot = Math.floor(time / GUEST.round);
    const isBad = hour.night > 0.3 || weather.isStormy || weather.rain > 0.5;
    if (isSomebody || isBad || guests.length === 0 || getRandom(slot, 31) > 0.6) {
      return;
    }
    const seconds = time - slot * GUEST.round;
    const stay = 70 + 90 * getRandom(slot, 32);
    const piece = guests[slot % guests.length];
    const goal = GUEST.x + 60 * (getRandom(slot, 33) - 0.5);
    const { units } = stage.pieces[piece];
    // Its feet hold the rail, and its tail hangs down behind it.
    const size = 34 / units;
    const hangs = { macaw: 0.52, toucan: 0.32, hornbill: 0.38 }[piece];
    const wings = { macaw: "macaw", toucan: "toucanFlies", hornbill: "hornbill" }[piece];
    const flight = 3.2;
    const isComing = seconds < flight;
    const left = stay + flight - seconds;
    if (left < 0) {
      return;
    }
    if (!isComing && left > flight) {
      const side = getRandom(Math.floor(time / 6), 34) > 0.5 ? 1 : -1;
      const nods = 0.6 * Math.max(0, Math.sin(time * 1.1)) ** 6;
      stage.add({
        piece,
        x: goal,
        foot: RAIL.y + 1.2 + hangs * 34 + nods,
        far: RAIL.far,
        size,
        side,
      });
      return;
    }
    // It comes from the forest at the left, and leaves to the left again.
    const share = isComing ? seconds / flight : left / flight;
    const eased = 1 - (1 - share) ** 2;
    const beat = Math.floor(time * 5) % 2 === 0;
    const names = piece === "toucan" ? [wings, wings] : [`${wings}Up`, `${wings}Down`];
    stage.add({
      piece: beat ? names[0] : names[1],
      x: goal - 330 * (1 - eased),
      foot: RAIL.y + 8 - 60 * Math.sin((1 - eased) * 2.2),
      far: getDepth(0.6 + 2.4 * (1 - eased)),
      size: size * (0.35 + 0.65 * eased),
      side: isComing ? 1 : -1,
    });
  }

  // They cross the forest in a loose group, with some beats and a glide.
  function drawFlyers({ seconds, seed }, { place }) {
    const { flyers } = LANDS[getLand(place)];
    if (flyers.length === 0) {
      return;
    }
    const { up, down, count, beats, speed, size } = flyers[seed % flyers.length];
    const side = getRandom(seed, 41) > 0.5 ? 1 : -1;
    const row = 104 + 92 * getRandom(seed, 42);
    // Lower in the picture is closer to us.
    const near = clamp((row - 90) / 110);
    const scale = size * (0.5 + 0.6 * near);
    for (let i = 0; i < count; i++) {
      const behind = 20 * i * scale + 9 * getNoise(seconds / 3, i + 40);
      const way = seconds * speed * (0.6 + 0.6 * near) - behind;
      const x = side > 0 ? -40 + way : 680 - way;
      const own = seconds * beats + i * 0.37;
      const glides = getNoise(seconds * 0.7, 45 + i) > 0.68;
      const lift = 9 * scale * (getNoise(seconds / 2.4, 50 + i) - 0.5);
      stage.add({
        piece: !glides && own % 1 < 0.5 ? up : down,
        x,
        foot: row + 12 * Math.sin(seconds / 4 + seed) + ((i % 3) - 1) * 8 * scale + lift,
        far: getDepth(4.2 - 2.9 * near),
        size: scale,
        side,
      });
    }
  }

  function drawEagle({ seconds, seed }) {
    const turn = seconds * 0.15 + seed;
    const alpha = clamp(Math.min(seconds, 76 - seconds) / 2);
    stage.add({
      piece: Math.abs(Math.cos(turn)) > 0.75 ? "eagleTurns" : "eagle",
      x: 210 + 150 * Math.cos(turn),
      foot: 84 + 20 * Math.sin(turn) - 0.2 * seconds,
      far: getDepth(9),
      size: 0.5 + 0.14 * Math.sin(turn),
      side: Math.sin(turn) > 0 ? -1 : 1,
      alpha,
    });
  }

  // They leave their tree when the sun is down, a long stream over the forest, and come home before it is light.
  function drawBats({ time, clock, hour, weather, sun, place }) {
    const { bats = 0 } = LANDS[getLand(place)];
    const isDusk = !sun.isSun && hour.night > 0.1 && hour.night < 0.96;
    if (bats === 0 || !isDusk || weather.rain > 0.4 || weather.isStormy) {
      return;
    }
    const side = clock > 12 ? 1 : -1;
    for (let i = 0; i < bats; i++) {
      const way = (time * (15 + 5 * getRandom(i, 62)) + 760 * getRandom(i, 63)) % 760;
      const near = getRandom(i, 64);
      const x = side > 0 ? way - 60 : 700 - way;
      const flaps = Math.floor(time * (3 + near) + i * 0.7) % 2 === 0;
      stage.add({
        piece: flaps ? "batUp" : "batDown",
        x,
        foot: 40 + 66 * getRandom(i, 65) + 7 * Math.sin(time / 2 + i * 1.7),
        far: getDepth(12 - 8 * near),
        size: 0.22 + 0.32 * near * near,
        side,
        alpha: clamp(Math.min(way, 760 - way) / 20),
      });
    }
  }

  // A monkey sits in a crown, looks around, eats, and goes on to the next crown.
  function drawClimbers(now) {
    const { time, hour, weather, place } = now;
    const land = getLand(place);
    const { climbers } = LANDS[land];
    if (climbers === undefined || hour.night > 0.4 || weather.isStormy) {
      return;
    }
    const { rests, moves } = climbers;
    for (let i = 0; i < (land === "borneo" ? 1 : 2); i++) {
      const at = time / CLIMBER.round + i * 0.5;
      const number = Math.floor(at);
      const seconds = (at - number) * CLIMBER.round;
      const getPerch = (n) => PERCHES[(n * 2 + i) % PERCHES.length];
      const [from, to] = [getPerch(number), getPerch(number + 1)];
      const isLeaper = land === "africa";
      const long = isLeaper ? CLIMBER.leap : 9;
      const share = clamp((seconds - CLIMBER.round + long) / long);
      const sits = share === 0;
      const x = from.x + (to.x - from.x) * share;
      const bow = isLeaper ? 34 * share * (1 - share) * 2 : 0;
      const foot = from.foot + (to.foot - from.foot) * share - bow;
      // The orangutan climbs through the leaves: only its back shows.
      const wade = sits || isLeaper ? 0 : 0.3;
      const { units } = stage.pieces[sits ? rests : moves];
      const looks = getRandom(Math.floor(time / 7 + i * 0.4), 71 + i) > 0.5 ? 1 : -1;
      const step_ = sits || isLeaper ? 0 : 0.8 * Math.abs(Math.sin(seconds * 4));
      stage.add({
        piece: sits ? rests : moves,
        x,
        foot: foot + 0.6 * wade * units - step_,
        far: getDepth(0.94),
        mode: wade > 0 ? MODE.wade : MODE.plain,
        size: CLIMBER.size,
        side: sits ? looks : to.x > from.x ? 1 : -1,
        snow: wade,
      });
    }
  }

  // High in the kapok: a sloth in the Amazon, a young orangutan on Borneo.
  function drawHanging({ time, weather, place, getWind }) {
    const { hangs } = LANDS[getLand(place)];
    const slot = Math.floor(time / 1500);
    if (hangs === undefined || weather.isStormy || getRandom(slot, 81) > 0.7) {
      return;
    }
    const { piece, x, y, size } = hangs;
    const { units } = stage.pieces[piece];
    // It swings a bit under its hands.
    const swing = 0.05 * Math.sin(time * 0.9) * (0.5 + getWind(x));
    const tall = units * size;
    const slow = piece === "sloth" ? 7 * getNoise(time / 90, 82) : 0;
    stage.add({
      piece,
      x: x + slow - tall * Math.sin(swing),
      foot: y + tall * Math.cos(swing),
      far: getDepth(1.9),
      size,
      turn: swing,
    });
  }

  function drawButterflies({ time, hour, weather, place }) {
    const { butterflies } = LANDS[getLand(place)];
    if (hour.night > 0.1 || weather.rain > 0.1 || weather.isStormy) {
      return;
    }
    for (let i = 0; i < butterflies; i++) {
      const at = time / 23 + i * 0.37;
      const number = Math.floor(at);
      const share = clamp((at - number) * 1.8);
      const pick = (n) => BLOOMS[Math.floor(getRandom(n, 91 + i) * BLOOMS.length)];
      const [from, to] = [pick(number), pick(number + 1)];
      const isFlying = share < 1 && from !== to;
      const open = 4 * share * (1 - share);
      const flutter = isFlying ? 4 * Math.sin(time * 5 + i) + 18 * open : 0;
      const beat = Math.floor(time * (isFlying ? 7 : 0.6) + i) % 2 === 0;
      stage.add({
        piece: beat ? "butterflyOpen" : "butterflyClosed",
        x: from.x + (to.x - from.x) * share + 9 * Math.sin(time * 1.1 + i * 2) * open,
        foot: from.y + (to.y - from.y) * share - flutter,
        far: getDepth(0.9),
        size: 0.95,
        side: to.x > from.x ? 1 : -1,
      });
    }
  }

  // Warm wet air climbs out of the forest: thick in the morning and after rain, thin at noon.
  function getMist({ clock, weather, hour, getWind }) {
    const morning = step(clock, 3.5, 5.8) * (1 - step(clock, 8.5, 12));
    const calm = clamp(1.25 - 0.5 * getWind(320));
    const amount = 0.24 + 0.6 * morning + 0.5 * weather.rain + 0.25 * hour.night;
    return Math.min(1, amount * calm);
  }

  // The fire of the kitchen in the houses at the river, in the morning and in the evening.
  function drawSmoke({ time, clock, getWind }) {
    if (![6.2, 11.6, 18].some((hour) => Math.abs(clock - hour) < 0.8)) {
      return;
    }
    const wind = getWind(KITCHEN.x);
    for (let i = 0; i < 7; i++) {
      const share = (time / 9 + i / 7) % 1;
      stage.add({
        piece: "cloudTiny",
        x: KITCHEN.x + (3 + 20 * wind) * share + 1.5 * Math.sin(time * 0.5 + i * 2 + share * 4),
        foot: KITCHEN.y - 24 * share,
        far: getDepth(2.6),
        mode: MODE.cloud,
        size: 0.03 + 0.16 * share,
        alpha: 0.5 * Math.min(1, share * 6) * (1 - share),
      });
    }
  }

  // The rain runs along the rail and drips from it.
  function drawDrops({ time, weather }) {
    if (weather.rain < 0.05) {
      return;
    }
    for (let i = 0; i < 16; i++) {
      const long = 0.55 + 0.5 * getRandom(i, 95);
      const turn = time / long + getRandom(i, 96);
      const share = turn % 1;
      const x = 436 + 202 * getRandom(i + 16 * Math.floor(turn), 97);
      const y = 268 + 40 * share * share;
      stage.addLine(
        { x, y },
        { x, y: y + 1.2 + 2.6 * share },
        { width: 0.6, color: DROP, far: getDepth(0.58), alpha: 0.7 * weather.rain * (1 - share) },
      );
    }
  }

  function drawLights({ hour }) {
    if (hour.lamp > 0) {
      for (const { x, y } of HOUSE_LIGHTS) {
        const light = { color: WARM, far: getDepth(2.6), alpha: 0.9 * hour.lamp };
        stage.addGlow({ x, y, radius: 4, ...light, star: 1.8 });
      }
    }
  }

  const moments = [
    {
      id: "flyers",
      slots: 1,
      weight: ({ night, isRough }) => (night > 0.25 || isRough ? 0 : 5),
    },
    {
      id: "eagle",
      slots: 3,
      // A harpy eagle lives only in America.
      weight: ({ land, clock, isRough }) =>
        land !== "america" || isRough || clock < 9 || clock > 16.5 ? 0 : 0.8,
    },
  ];

  // Cicadas sing all day, and loudest when the sun goes down.
  function getCicadas({ time, clock, hour, weather }) {
    const dusk = step(clock, 16.8, 17.8) * (1 - step(clock, 18.8, 19.8));
    const swell = 0.4 + 0.6 * step(getNoise(time / 13, 7), 0.25, 0.5);
    return (0.3 * (1 - hour.night) + 0.7 * dusk) * swell * (1 - 0.8 * weather.rain);
  }

  function draw(now) {
    const { time, clock, hour, weather, season, cloudTravel, getWind } = now;
    const isRough = weather.rain > 0.5 || weather.isStormy;
    drawClouds(stage, CLOUDS, now);
    drawShower(stage, { top: 84, foot: 121.5, amount: 0.5 + 0.5 * (1 - season.dry) }, now);
    drawSmoke(now);
    Object.keys(BOATS).forEach((name, i) => drawBoat(name, BOATS[name], i, now));
    for (const event of getMoments(moments, time, {
      night: hour.night,
      clock,
      isRough,
      land: getLand(now.place),
    })) {
      if (event.id === "eagle") {
        drawEagle(event);
      } else {
        drawFlyers(event, now);
      }
    }
    drawBats(now);
    drawHanging(now);
    drawClimbers(now);
    drawButterflies(now);
    drawGuest(now, drawPeople(now));
    drawDrops(now);
    drawLights(now);
    return {
      values: {
        // The river lies far below, so it shows the sky right over the forest.
        uMirror: [HORIZON, 0.8, 0],
        uFogMirror: 0.85,
        uPuffs: [Math.max(0.3, weather.clouds), cloudTravel * 0.4],
        uWisps: [getMist(now), 2.2],
      },
      sounds: {
        water: { volume: 0.012, hertz: 420, deep: 0 },
        leaves: 0.8 + 0.2 * getWind(320),
        cicadas: getCicadas(now),
      },
    };
  }

  return { draw };
}
