// From where we look at the Earth: over which place, and from how far. The distance is counted from the middle of the Earth,
// which has a radius of 1. A flight moves it over time.
import { toHalfTurn } from "./sphere.js";

// The north stays up, so the view never goes over a pole.
const MOST_NORTH = 80;
export const NEAREST = 1.03;
// How far a flight goes up in its middle, for each degree on the way.
const RISE_PER_DEGREE = 0.012;

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));
const easeInOut = (share) => (share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2);

export function createView({ latitude, longitude, distance }) {
  let farthest = Infinity;
  let flight = null;
  const view = { latitude, longitude, distance };

  function setView(next) {
    view.latitude = clamp(next.latitude ?? view.latitude, -MOST_NORTH, MOST_NORTH);
    view.longitude = toHalfTurn(next.longitude ?? view.longitude);
    view.distance = clamp(next.distance ?? view.distance, NEAREST, farthest);
  }

  function stop() {
    flight?.finish(false);
    flight = null;
  }

  // The hand of the visitor always wins over a flight.
  function moveTo(next) {
    stop();
    setView(next);
  }

  // Who sees the whole Earth still sees it after the window changed.
  function setFarthest(distance) {
    const isWhole = view.distance >= farthest;
    farthest = distance;
    setView(isWhole ? { distance } : {});
  }

  // Gives a promise that is true at the end, and false when something else moved the view first.
  function flyTo(target, ms) {
    stop();
    if (ms === 0) {
      setView(target);
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const from = { ...view };
      const north = target.latitude - from.latitude;
      const east = toHalfTurn(target.longitude - from.longitude);
      const inward = (target.distance ?? from.distance) - from.distance;
      flight = {
        from,
        change: { north, east, inward, rise: Math.hypot(north, east) * RISE_PER_DEGREE },
        ms,
        startMs: null,
        finish: resolve,
      };
    });
  }

  // Moves on a flight. Gives false when there is none.
  function step(nowMs) {
    if (flight === null) {
      return false;
    }
    flight.startMs ??= nowMs;
    const { from, change, ms, startMs, finish } = flight;
    const time = Math.min(1, (nowMs - startMs) / ms);
    const share = easeInOut(time);
    setView({
      latitude: from.latitude + change.north * share,
      longitude: from.longitude + change.east * share,
      distance: from.distance + change.inward * share + change.rise * Math.sin(Math.PI * share),
    });
    if (time === 1) {
      flight = null;
      finish(true);
    }
    return true;
  }

  // The view at the end of a flight, or null.
  function getTarget() {
    if (flight === null) {
      return null;
    }
    const { from, change } = flight;
    return {
      latitude: from.latitude + change.north,
      longitude: from.longitude + change.east,
      distance: from.distance + change.inward,
    };
  }

  return { view, getTarget, moveTo, setFarthest, flyTo, step };
}
