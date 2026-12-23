// Which view of a city shows: by the light of the hour and the weather. A city has 2 views or more, and each one says when it
// is at its best (see cities.js). A change comes at most once an hour, so a sky that clears for 10 minutes changes nothing.

const HOLD_HOURS = 1;
// The sun is up for so long already, and it is still "morning": the hours of the mist.
const MORNING_HOURS = 2.5;
// The evening begins this long before the sunset, with the gold light, and lasts until the night.
const EVENING_HOURS = 1;
// The clock never runs faster than this from one frame to the next, in hours. A bigger step is a jump of the visitor.
const JUMP_HOURS = 0.4;

// The light of an hour: "morning", "day", "evening" or "night" (with the blue hour on both ends). sunTimes: see
// getSunTimes in world/sky/sun.js.
export function getLight(hour, { solarNoon, halfDayHours, polar }) {
  if (polar === "night") {
    return "night";
  }
  if (polar === "day") {
    return "day";
  }
  const fromNoon = ((((hour - solarNoon + 12) % 24) + 24) % 24) - 12;
  if (fromNoon < -halfDayHours || fromNoon >= halfDayHours) {
    return "night";
  }
  if (fromNoon >= halfDayHours - EVENING_HOURS) {
    return "evening";
  }
  if (fromNoon < -halfDayHours + MORNING_HOURS) {
    return "morning";
  }
  return "day";
}

// The best view for a light and a weather (a key of WEATHER_LOOKS in world/weather/weather.js): the first one that fits.
// views: [{ view, shows: [{ light, weather }] }]. A view with no shows fits always: it comes last.
export function getBestView(views, light, weather) {
  const isFitting = ({ shows }) =>
    shows === undefined ||
    shows.some((when) => when.light.includes(light) && when.weather.includes(weather));
  return views.find(isFitting).view;
}

// Remembers which view shows, and since when. isReady(view): false while its art is on its way, then the old one stays. It also asks
// for that art. isThere(view): the same for the old view, and it asks for nothing.
export function makeViewKeeper(isReady = () => true, isThere = isReady) {
  let kept = null;

  // now: { hours (a clock that only goes on, in hours), hour (of the day), sunTimes, weather, isPicked (the visitor picked this
  // weather) }. key: another one is another city. chosen: the view that the visitor chose, or null: then the rule picks.
  return function getView({ views, key, chosen = null }, now) {
    const { hours, hour, sunTimes, weather, isPicked = false } = now;
    const best = chosen ?? getBestView(views, getLight(hour, sunTimes), weather);
    const picked = isPicked ? weather : "";
    if (kept === null || kept.key !== key) {
      kept = { key, view: best, since: hours - HOLD_HOURS, seen: hours, picked, chosen };
      return best;
    }
    // A visitor who moves the clock, or picks a weather or a view, wants to see it now.
    const isJump = Math.abs(hours - kept.seen) > JUMP_HOURS || hours < kept.seen;
    const isNewPick = picked !== kept.picked || chosen !== kept.chosen;
    const isAsked = isJump || isNewPick || kept.isWaiting === true;
    kept.seen = hours;
    kept.picked = picked;
    kept.chosen = chosen;
    if (best === kept.view) {
      kept.isWaiting = false;
      return best;
    }
    // Not for less than an hour: the light would change it again.
    const willStay = () =>
      getBestView(views, getLight(hour + HOLD_HOURS, sunTimes), weather) === best;
    const isTime = hours - kept.since >= HOLD_HOURS && willStay();
    if (!isAsked && !isTime) {
      return kept.view;
    }
    // The old picture stays until the new one is here, when there is an old one.
    if (isThere(kept.view) && !isReady(best)) {
      kept.isWaiting = isAsked;
      return kept.view;
    }
    kept = { key, view: best, since: hours, seen: hours, picked, chosen };
    return best;
  };
}
