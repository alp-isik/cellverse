// Somebody who comes on a way, stays for a while at some places, and goes on: where they are after so many seconds. So a
// person or an animal never jumps and never comes out of nothing.

// length and speed: of the way, in meters and meters per second. stops: [{ at (in meters), wait (in seconds) }]. Gives
// { meters, stop (its number, or -1), waited }, or null before the start and after the end.
export function getJourney({ length, speed, stops = [] }, seconds) {
  if (seconds < 0) {
    return null;
  }
  let time = seconds;
  let from = 0;
  for (const [i, { at, wait }] of stops.entries()) {
    const walk = (at - from) / speed;
    if (time < walk) {
      return { meters: from + time * speed, stop: -1, waited: 0 };
    }
    if (time < walk + wait) {
      return { meters: at, stop: i, waited: time - walk };
    }
    time -= walk + wait;
    from = at;
  }
  const meters = from + time * speed;
  return meters > length ? null : { meters, stop: -1, waited: 0 };
}
