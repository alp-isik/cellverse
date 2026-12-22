// Lets a painted view change like the real world does. The menu, the date and the real weather change at once. The
// picture follows: the light runs through the hours, clouds come before the rain and stay until it stops, flakes fall
// before the ground gets white, and leaves turn before they fall. A new goal in the middle goes on from what is there.
// It knows no app: it gets the numbers of now, and gives the ones to show.

import { clamp, step } from "./engine/math.js";
import { getPace, makeSpring, stepSpring } from "./engine/spring.js";
import { wrap } from "../core/math.js";

// How long each part takes, in seconds.
const SECONDS = {
  clouds: 3.4,
  falling: 1.9,
  fog: 3.4,
  wind: 3,
  turn: 6,
  storm: 1.5,
  turned: 2.2,
  fallen: 2.4,
  snow: 3,
  ice: 3,
  season: 2.6,
  sun: 2.4,
};
// A jump of the hour: a short one is quick, and a long one runs through the day in at most LONGEST_LIGHT seconds.
const SHORTEST_LIGHT = 0.45;
const LONGEST_LIGHT = 3;
const SECONDS_PER_HOUR = 0.45;
// A day that runs fast moves less than this in one frame. More is a jump.
const JUMP_HOURS = 0.3;
// While the sky changes, the wind blows the clouds along: a full change is worth this many seconds of a normal wind.
const CLOUD_PUSH_SECONDS = 80;
// The parts of the season that a visitor sees come and go. A difference this big is a change of the season.
const SEASON_PARTS = ["fresh", "turned", "fallen", "bare", "dryGrass", "withered", "snow", "ice"];
const NEW_SEASON = 0.05;
// Slower than this a part stands still for the eye.
const STILL = 0.01;

// The shortest way around the clock, from -12 to 12.
const getHoursTo = (hours) => wrap(hours + 12, 24) - 12;

// Gives { step }. Call step once for each frame.
export function makePictureFlow() {
  let springs = new Map();
  let last = null;
  let cloudPush = 0;
  let fadeNumber = 0;
  let lightPace = 1;

  function ease(name, goal, seconds, duration) {
    if (!springs.has(name)) {
      springs.set(name, makeSpring(goal));
    }
    return stepSpring(springs.get(name), goal, seconds, getPace(duration));
  }
  const getShown = (name, first) => springs.get(name)?.value ?? first;
  // A share never goes past its ends, also when it turns around quickly.
  const easeShare = (...values) => clamp(ease(...values));

  // The hour that the light shows. The clock of the page jumps, and the light catches up on the shorter way.
  function getLightHour(hour, seconds) {
    const jump = last === null ? 0 : getHoursTo(hour - last.hour);
    const behind = springs.get("behind") ?? makeSpring(0);
    springs.set("behind", behind);
    if (Math.abs(jump) > JUMP_HOURS) {
      behind.value = getHoursTo(behind.value - jump);
      const way = Math.abs(behind.value) * SECONDS_PER_HOUR;
      lightPace = getPace(Math.min(LONGEST_LIGHT, Math.max(SHORTEST_LIGHT, way)));
    }
    return wrap(hour + stepSpring(behind, 0, seconds, lightPace), 24);
  }

  // The sun times of another day: the days get longer or shorter. The hours of the sun and the clock belong together.
  function getSunTimes(goal, seconds) {
    const shown = { ...goal };
    for (const name of ["halfDayHours", "highestAngle", "declination", "latitude"]) {
      shown[name] = ease(name, goal[name], seconds, SECONDS.sun);
    }
    const noon = getShown("solarNoon", goal.solarNoon);
    shown.solarNoon = ease(
      "solarNoon",
      noon + getHoursTo(goal.solarNoon - noon),
      seconds,
      SECONDS.sun,
    );
    if (goal.polar !== null && Math.abs(shown.halfDayHours - goal.halfDayHours) > 0.2) {
      shown.polar = null;
    }
    shown.sunrise = shown.solarNoon - shown.halfDayHours;
    shown.sunset = shown.solarNoon + shown.halfDayHours;
    return shown;
  }

  // A value that goes around, on the shorter way.
  function easeAround(name, goal, round, seconds) {
    const before = getShown(name, goal);
    const nearest = before + wrap(goal - before + round / 2, round) - round / 2;
    return wrap(ease(name, nearest, seconds, SECONDS.sun), round);
  }

  // The moon of another day: see getMoon in world/sky/almanac.js.
  const getMoon = ({ phase, behind, declination }, seconds) => ({
    phase: easeAround("moon phase", phase, 1, seconds),
    behind: easeAround("moon behind", behind, 360, seconds),
    declination: ease("moon declination", declination, seconds, SECONDS.sun),
  });

  // look: { cloudCover, highClouds, rain, snow, hail, fog, wind, windAcross, windAway, storm, aurora }.
  function getLook(goal, seconds) {
    const before = getShown("cloudCover", goal.cloudCover);
    const wet = Math.max(...["rain", "snow", "hail"].map((name) => getShown(name, goal[name])));
    // The sky stays covered as long as something falls out of it.
    const held = Math.min(before, step(wet, 0.06, 0.3));
    const cover = Math.max(goal.cloudCover, held);
    const cloudCover = easeShare("cloudCover", cover, seconds, SECONDS.clouds);
    cloudPush += Math.abs(cloudCover - before) * CLOUD_PUSH_SECONDS;
    // Nothing falls before the clouds are there. Then a few drops come first.
    const isReady = step(cloudCover, 0.5, 0.86);
    const falls = (name) => easeShare(name, goal[name] * isReady, seconds, SECONDS.falling);
    return {
      cloudCover,
      highClouds: easeShare("highClouds", goal.highClouds ?? 0, seconds, SECONDS.clouds),
      rain: falls("rain"),
      snow: falls("snow"),
      hail: falls("hail"),
      fog: easeShare("fog", goal.fog, seconds, SECONDS.fog),
      wind: Math.max(0, ease("wind", goal.wind, seconds, SECONDS.wind)),
      windAcross: ease("windAcross", goal.windAcross ?? 1, seconds, SECONDS.turn),
      windAway: ease("windAway", goal.windAway ?? 0, seconds, SECONDS.turn),
      storm: easeShare("storm", goal.storm * isReady, seconds, SECONDS.storm),
      aurora: easeShare("aurora", goal.aurora, seconds, SECONDS.season),
    };
  }

  // season: the numbers of getSeason (engine/season.js). Each part waits for the one that comes before it in nature.
  function getSeason(goal, look, goalLook, seconds) {
    const shown = { ...goal };
    for (const name of ["at", "fresh", "bare", "dryGrass", "dry"]) {
      shown[name] = ease(name, goal[name], seconds, SECONDS.season);
    }
    const goTo = (name, isWaiting) => {
      const before = getShown("season " + name, goal[name]);
      const now = isWaiting ? before : goal[name];
      shown[name] = easeShare("season " + name, now, seconds, SECONDS[name] ?? SECONDS.season);
    };
    const isComing = (name) => goal[name] > getShown("season " + name, goal[name]) + 0.01;
    const isFar = (name, most) =>
      Math.abs(goal[name] - getShown("season " + name, goal[name])) > most;
    goTo("turned", false);
    // Leaves turn, then they fall. In spring the snow goes first.
    goTo("fallen", isComing("fallen") ? isFar("turned", 0.45) : isFar("snow", 0.45));
    goTo("withered", isComing("withered") ? isFar("turned", 0.45) : isFar("snow", 0.45));
    // Snow comes on bare branches, and only when flakes fall already, if they do.
    const isBeforeFlakes = goalLook.snow > 0 && look.snow < 0.35 * goalLook.snow;
    goTo("snow", isComing("snow") && (isFar("fallen", 0.4) || isBeforeFlakes));
    goTo("ice", isComing("ice") && isFar("snow", 0.4));
    const isFalling = isComing("fallen") && shown.fallen > 0.02;
    return { ...shown, leavesFall: goal.leavesFall || isFalling };
  }

  // Something that a visitor sees at once: without motion, only then the picture fades to the new one.
  function isNewPicture({ hour, season, kind }) {
    return (
      kind !== last.kind ||
      Math.abs(getHoursTo(hour - last.hour)) > JUMP_HOURS ||
      SEASON_PARTS.some((name) => Math.abs(season[name] - last.season[name]) > NEW_SEASON)
    );
  }

  // now: { hour, sunTimes, moon, look, kind (the name of the weather), season, placeKey }. seconds: the real ones since the
  // last frame. isAtOnce: nothing shows yet, so the goal is there at once. isCalm: the visitor asked for less motion.
  // Gives the same numbers as they show now, with cloudPush (more seconds of wind for the clouds), fadeNumber (a new
  // number: the old picture fades softly into this one) and isMoving.
  function stepFlow(now, { seconds, isAtOnce, isCalm }) {
    const isNewPlace = last !== null && now.placeKey !== last.placeKey;
    const isCut = last === null || isAtOnce || isNewPlace || isCalm;
    if (!isAtOnce && (isNewPlace || (isCalm && last !== null && isNewPicture(now)))) {
      fadeNumber += 1;
    }
    if (isCut) {
      springs = new Map();
      last = null;
    }
    const hour = getLightHour(now.hour, seconds);
    const look = getLook(now.look, seconds);
    const shown = {
      hour,
      sunTimes: getSunTimes(now.sunTimes, seconds),
      moon: getMoon(now.moon, seconds),
      look,
      season: getSeason(now.season, look, now.look, seconds),
      cloudPush,
      fadeNumber,
      isMoving: [...springs.values()].some(({ speed }) => Math.abs(speed) > STILL),
    };
    last = { hour: now.hour, kind: now.kind, season: now.season, placeKey: now.placeKey };
    return shown;
  }

  return { step: stepFlow };
}
