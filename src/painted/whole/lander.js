// A bird that comes down from the sky, walks around on the ground for a while, eats, and flies away again.

import { clamp, getRandom, step } from "../engine/math.js";

const COMES = 3.6;
const GOES = 3.2;
// How long it stays at each of its spots.
const REST = 6.5;

// x, foot: where it lands. seconds: since it came, long: how long it is there. pieces: { stands, eats, flies: [the pictures of
// its wings] }, or with no wings a door: { x, foot }, from where it runs in small hops. step: how far it walks from one spot to the next, in units. floor: see standing.js.
export function drawLander(
  stage,
  floor,
  { x, foot, wade, seconds, long, pieces, door, step: far, seed },
  now,
) {
  if (seconds > long) {
    return;
  }
  const from = getRandom(seed, 111) < 0.5 ? -1 : 1;
  const meter = floor.getMeter(foot);
  const getFlight = (share, side) => ({
    x: x + side * share * 210,
    up: 12 * meter * share ** 1.3 * 0.8 + 1.2 * meter * share,
  });
  const comes = 1 - clamp(seconds / COMES);
  const goes = clamp((seconds - long + GOES) / GOES);
  const beats = (time) => pieces.flies?.[Math.floor(time * 5) % pieces.flies.length];
  if (door !== undefined && comes + goes > 0) {
    const share = Math.max(comes, goes);
    const hops = Math.abs(Math.sin(seconds * 9));
    const place = { x: x + (door.x - x) * share, foot: foot + (door.foot - foot) * share };
    const side = door.x > x === goes > 0 ? 1 : -1;
    floor.draw(pieces.stands, { ...place, side, up: 0.05 * meter * hops, wade }, now);
    return;
  }
  if (comes > 0) {
    // It gets slower on the way down, and beats its wings hard before it stands.
    const { x: atX, up } = getFlight(comes ** 1.4, from);
    const bob = Math.sin(seconds * 13) * 0.04 * meter;
    floor.draw(beats(seconds), { x: atX, foot, side: -from, up: up + bob }, now);
    return;
  }
  const spots = Math.floor((seconds - COMES) / REST);
  const getSpot = (n) => x + (n <= 0 ? 0 : far * (2 * getRandom(seed + n, 112) - 1) * 2);
  if (goes > 0) {
    const last = getSpot(Math.floor((long - GOES - COMES) / REST));
    const { x: atX, up } = getFlight(goes ** 1.6, -from);
    floor.draw(beats(seconds), { x: atX - x + last, foot, side: -from, up }, now);
    return;
  }
  const own = seconds - COMES - spots * REST;
  const [a, b] = [getSpot(spots - 1), getSpot(spots)];
  // Step for step to the next spot: it stands on each foot for a moment.
  const count = Math.max(2, Math.round(Math.abs(b - a) / (0.22 * meter)));
  const share = clamp(own / (count * 0.42));
  const done = Math.floor(share * count) + step((share * count) % 1, 0.1, 0.75);
  const isWalking = share < 1;
  const eats = !isWalking && getRandom(Math.floor(seconds / 1.3), seed + 113) > 0.58;
  const nods = isWalking ? 0.03 * meter * Math.sin(((share * count) % 1) * Math.PI) : 0;
  floor.draw(
    eats ? pieces.eats : pieces.stands,
    { x: a + ((b - a) * done) / count, foot, side: b < a ? -1 : 1, up: nods, wade },
    now,
  );
}
