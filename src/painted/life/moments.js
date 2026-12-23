// The small events of a view, like a flock of birds that rests in a tree, gulls that cross, a fish that jumps, bats at
// dusk. They come from one list, one after the other, so there is never a crowd of them. The list follows from the
// clock alone: a given moment can be drawn again.

import { getRandom } from "../engine/math.js";

// A new event can start every SLOT seconds. Some last longer: then the next ones are left out.
const SLOT = 26;
const LONGEST = 5;

// kinds: [{ id, weight(state), slots }]. slots: how many slots an event takes. Gives the events of a time:
// [{ id, seconds, seed }], seconds since its start. shows(id): false for a kind that rests (see resting.js).
export function getMoments(allKinds, time, state, shows = () => true) {
  const kinds = allKinds.filter(({ id }) => shows(id));
  const now = Math.floor(time / SLOT);
  const events = [];
  // Far enough back that no event of now is cut short, and always the same start for the same slot.
  let free = 0;
  for (let slot = now - (now % 40) - 40; slot <= now; slot++) {
    if (slot < free) {
      continue;
    }
    const kind = pick(kinds, slot, state);
    if (kind === null) {
      continue;
    }
    free = slot + kind.slots;
    if (free <= now - LONGEST) {
      continue;
    }
    const seconds = time - (slot + 0.7 * getRandom(slot, 62)) * SLOT;
    if (seconds >= 0 && seconds < kind.slots * SLOT) {
      events.push({ id: kind.id, seconds, seed: slot });
    }
  }
  return events;
}

function pick(kinds, slot, state) {
  const weights = kinds.map(({ weight }) => weight(state));
  // Quiet is an event too.
  const quiet = 2.6;
  let rest =
    getRandom(slot, 61) * (quiet + weights.reduce((sum, weight) => sum + weight, 0)) - quiet;
  if (rest < 0) {
    return null;
  }
  return kinds.find((_, i) => (rest -= weights[i]) <= 0) ?? null;
}

// True when most animals and people stay away.
export function isRoughWeather({ rain, snow, isStormy }) {
  return rain > 0.3 || snow > 0.3 || isStormy;
}
