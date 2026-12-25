// From where we look at the Earth: over which place, and from how far. The distance is counted from the middle of the Earth,
// which has a radius of 1. A flight moves it over time.
import { toHalfTurn } from "./sphere.js";

// The north stays up, so the view never goes over a pole.
const MOST_NORTH = 80;
export const NEAREST = 1.03;
// So far over its lower end a flight is in its middle, for each degree on the way.
const RISE_PER_DEGREE = 0.012;
// From so many degrees on, a flight is a long one.
const LONG_DEGREES = 60;

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));
const mix = (from, to, share) => from + (to - from) * share;
const easeInOut = (time) => (time < 0.5 ? 4 * time ** 3 : 1 - (2 - 2 * time) ** 3 / 2);
// It is on its way soon, and comes to rest in a long soft end.
const dive = (time) => 1 - (1 - time) ** 3 * (1 + 3 * time);

export function createView({ latitude, longitude, distance }) {
  let farthest = Infinity;
  let flight = null;
  const view = { latitude, longitude, distance };

  // The farthest distance can change while a flight goes on, such as when a window covers a part of the globe.
  const toAllowed = (distance) => clamp(distance, NEAREST, farthest);

  function setView(next) {
    view.latitude = clamp(next.latitude ?? view.latitude, -MOST_NORTH, MOST_NORTH);
    view.longitude = toHalfTurn(next.longitude ?? view.longitude);
    view.distance = toAllowed(next.distance ?? view.distance);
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
      const wish = target.distance ?? from.distance;
      const distance = toAllowed(wish);
      const degrees = Math.hypot(north, east);
      // On a way that dives from far up, the middle is high enough by itself.
      const [low, high] = [from.distance - 1, distance - 1].sort((a, b) => a - b);
      const rise = Math.max(0, low + degrees * RISE_PER_DEGREE - Math.sqrt(low * high));
      flight = {
        from,
        change: { north, east, wish, rise, length: Math.min(1, degrees / LONG_DEGREES) },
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
    // Each moment the height changes by the same part of it: so it looks like one even zoom, from far and from near.
    const distance = toAllowed(change.wish);
    const [start, end] = [from.distance - 1, distance - 1];
    const height = start * (end / start) ** dive(time);
    // A long way turns late, so the place that is left stays in sight while the globe goes up.
    const share = mix(dive(time), easeInOut(time), change.length);
    // From near, the same turn moves the picture farther. So most of the turn comes while the globe is far, and the goal goes
    // straight to the middle of the window, and never out of it.
    const turned = end < start ? 1 - ((1 - share) * height) / start : (share * height) / end;
    setView({
      latitude: from.latitude + change.north * turned,
      longitude: from.longitude + change.east * turned,
      distance: time === 1 ? distance : 1 + height + change.rise * Math.sin(Math.PI * time) ** 2,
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
      distance: toAllowed(change.wish),
    };
  }

  return { view, getTarget, moveTo, setFarthest, flyTo, step };
}
