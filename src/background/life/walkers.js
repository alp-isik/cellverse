// Who walks when, and where: the groups of people, the hours they are out, where each walker is at a
// time, and the older couple's stop on the bench in the middle of a scene. people.js draws them.

import { FINE_PIXEL, toFinePixel } from "../drawing/canvas.js";
import { wrap } from "../drawing/math.js";
import { BENCH_BOX, BENCH_GROUND_Y } from "../drawing/bench.js";
import { getStepsPerMeter } from "../drawing/sizes.js";
import { getWeatherLook } from "../weather/weather.js";
import { JOIN_WIDTH, WORLD_SPACING } from "../world/layout.js";

// Each group: where it starts, in grid steps, its speed in meters per second, and its way (1 is to
// the right, -1 to the left). A family with kids walks slower than 2 adults.
export const GROUPS = [
  { startX: 220, speed: 1.3, direction: -1 },
  { startX: 40, speed: 1, direction: 1 },
  { startX: 120, speed: 1.5, direction: 1 },
  { startX: 300, speed: 1.1, direction: -1 },
];

// Where the people walk: the bottom of their feet, near the front of the scene.
export const WALK_Y = 177;

// The older couple (group 3) now and then sits on the bench in the middle of a scene, at the same moment
// in every scene, so a walker that goes from one scene into the next is at the same spot in both. x is
// where the first of them stops: on the left half of the bench. The second one, a gap behind, gets
// the right half. Their walk clock stands still while they stop (see getWalkClock).
const STOP = { group: 3, x: BENCH_BOX.left + 4.5 };

// How long the couple stops in each round, in seconds. 0 is a round they walk past. The list looks
// random, so the stops do not come like clockwork. After the last round it starts again.
const STOP_SECONDS_EACH_ROUND = [20, 0, 14, 28, 0, 0, 11, 0, 25, 17, 0, 30];
const ALL_STOPS_SECONDS = STOP_SECONDS_EACH_ROUND.reduce((sum, seconds) => sum + seconds, 0);

// The stretch on each side of the stop where the couple slows down when it cannot sit. Both of them
// stay inside the scene on it (the stop is near the middle, at x 160 of 320), also a walker 3 m behind,
// so the joins, where one scene hands the walkers over to the next, never see the slow part.
const STROLL_STEPS = 120;

// Where there is a bench, the couple leaves the path on a slope up to the grass behind the bench,
// walks along behind it, sits, and goes down to the path again on the other side. The feet are at
// BEHIND_BENCH_Y behind the bench, and back on WALK_Y SLOPE_TO steps beside it. The slope is short, so
// a walker on it is in front of the tulips by the spring bench and the path light at x 176: the
// walkers are drawn after them.
export const BEHIND_BENCH_Y = BENCH_GROUND_Y - FINE_PIXEL;
const SLOPE_TO = 6;

// The groups in the order they stay out in the evening: the couple with the dog (0) longest, then the
// older couple (3), the family (1), and the kid (2), who goes home first. The morning is the same.
const GROUPS_BY_TIME_OUT = [0, 3, 1, 2];

// The groups that walk at this hour. The park fills up from 5 and empties from 20: one group more or
// less each hour, all 4 from 8 to 20, and none from 23 to 5. In the rain, at most 2 go out.
export function getGroupsOut(hour) {
  let count = 0;
  if (hour >= 8 && hour < 20) {
    count = GROUPS.length;
  } else if (hour >= 5 && hour < 8) {
    count = Math.floor(hour - 5) + 1;
  } else if (hour >= 20 && hour < 23) {
    count = 23 - Math.floor(hour);
  }
  if (getWeatherLook().rain > 0) {
    count = Math.min(count, 2);
  }
  return GROUPS_BY_TIME_OUT.slice(0, count);
}

// Where a walker of a group is in the x of its season: the group's place, minus the walker's gap
// behind the first one, in meters. A group walks off one side of its season, through the join next to
// it, and on into the next season. Its loop is one season and one join long (WORLD_SPACING), half a
// join past each edge. So where it leaves a join, the same walker of the season on the other side
// comes in at the same spot (see drawJoinPiece in world-view.js), and nobody vanishes or pops up in view.
// canSit is true where the scene has a bench the couple can sit on (see getWalkClock).
export function getWalkerX(groupIndex, gap, time, canSit) {
  const group = GROUPS[groupIndex];
  const stepsPerMeter = getStepsPerMeter(WALK_Y);
  const walkedSteps =
    getWalkClock(groupIndex, time, canSit).seconds * group.speed * stepsPerMeter * group.direction;
  const groupX = wrap(group.startX + walkedSteps, WORLD_SPACING);
  return groupX - JOIN_WIDTH / 2 - gap * stepsPerMeter * group.direction;
}

// How long a group has walked by time, in seconds, and if it stands still now: { seconds, isStopped }.
// For the couple that stops (STOP), each round has a stretch around STOP.x, STROLL_STEPS on each side,
// that takes the walk time plus that round's stop (STOP_SECONDS_EACH_ROUND). Where the couple canSit,
// it walks to the stop, sits, and walks on. Where it cannot, it strolls the whole stretch slower. So
// the couple only stops at a real bench, and leaves the stretch at the same moment in every scene.
export function getWalkClock(groupIndex, time, canSit) {
  if (groupIndex !== STOP.group) {
    return { seconds: time, isStopped: false };
  }
  const group = GROUPS[groupIndex];
  const stepsPerSecond = group.speed * getStepsPerMeter(WALK_Y);
  const loopSeconds = WORLD_SPACING / stepsPerSecond;
  const halfStretchSeconds = STROLL_STEPS / stepsPerSecond;
  // When the group first reaches the start of the stretch, from time 0 (see getWalkerX).
  const stopGroupX = STOP.x + JOIN_WIDTH / 2;
  const stepsToStop = wrap((stopGroupX - group.startX) * group.direction, WORLD_SPACING);
  const firstStretch = stepsToStop / stepsPerSecond - halfStretchSeconds;
  // How many times the whole list of rounds has passed, and how far into the list time is now.
  const roundCount = STOP_SECONDS_EACH_ROUND.length;
  const listSeconds = ALL_STOPS_SECONDS + roundCount * loopSeconds;
  const lists = Math.floor((time - firstStretch) / listSeconds);
  let intoList = time - firstStretch - lists * listSeconds;
  let walkedSeconds = firstStretch + lists * roundCount * loopSeconds;
  // Each round: the stretch, then the rest of the loop.
  const restSeconds = loopSeconds - 2 * halfStretchSeconds;
  for (const stopSeconds of STOP_SECONDS_EACH_ROUND) {
    const stretchSeconds = 2 * halfStretchSeconds + stopSeconds;
    if (intoList < stretchSeconds) {
      const onStretch = walkStretch(intoList, halfStretchSeconds, stopSeconds, canSit);
      return { seconds: walkedSeconds + onStretch.seconds, isStopped: onStretch.isStopped };
    }
    intoList -= stretchSeconds;
    walkedSeconds += 2 * halfStretchSeconds;
    if (intoList < restSeconds) {
      return { seconds: walkedSeconds + intoList, isStopped: false };
    }
    intoList -= restSeconds;
    walkedSeconds += restSeconds;
  }
  // Rounding can leave a tiny rest at the very end of the list: that is the start of the next one.
  return { seconds: walkedSeconds, isStopped: false };
}

// The walk clock on the stretch around a stop, from its start: { seconds walked, isStopped }.
function walkStretch(intoStretch, halfStretchSeconds, stopSeconds, canSit) {
  if (!canSit) {
    const slowShare = (2 * halfStretchSeconds) / (2 * halfStretchSeconds + stopSeconds);
    return { seconds: intoStretch * slowShare, isStopped: false };
  }
  if (intoStretch < halfStretchSeconds) {
    return { seconds: intoStretch, isStopped: false };
  }
  if (intoStretch < halfStretchSeconds + stopSeconds) {
    return { seconds: halfStretchSeconds, isStopped: true };
  }
  return { seconds: intoStretch - stopSeconds, isStopped: false };
}

// Where the feet of a walker at x are, in y. The couple that stops leaves the path where there is a
// bench, when canSit, to sit on it (see SLOPE_TO). The others stay on the path.
export function getFootY(groupIndex, x, canSit) {
  if (groupIndex !== STOP.group || !canSit) {
    return WALK_Y;
  }
  // How far x is beside the bench, on either side. Less than 0 is behind it.
  const besideBench = Math.max(BENCH_BOX.left - x, x - (BENCH_BOX.left + BENCH_BOX.width));
  if (besideBench >= SLOPE_TO) {
    return WALK_Y;
  }
  if (besideBench <= 0) {
    return BEHIND_BENCH_Y;
  }
  // On a slope: share is 0 on the path and 1 behind the bench.
  const share = (SLOPE_TO - besideBench) / SLOPE_TO;
  return toFinePixel(WALK_Y + (BEHIND_BENCH_Y - WALK_Y) * share);
}
