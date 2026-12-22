// Who comes to a painted view: the same moment always has the same visitors, few come at night, and who is there stays.

import { describe, expect, it } from "vitest";
import { getResident } from "../src/painted/life/resident.js";
import { makeVisits } from "../src/painted/life/visits.js";
import { lake } from "../src/painted/views/lake/view.js";

const DRY_SUMMER = { isCold: false, isFrozen: false, isWet: false };
const START = 1800000000;

// The names of everyone at each 10 seconds of some minutes at an hour of the day.
function watch(clock, weather, minutes = 60) {
  const visits = makeVisits(lake);
  const seen = [];
  for (let seconds = 0; seconds < minutes * 60; seconds += 10) {
    visits.plan(START + seconds, { clock, ...weather });
    const actors = visits.getActors(START + seconds, { isCold: weather.isCold, rain: 0 });
    seen.push(actors.map(({ name, pose, x }) => `${name} ${pose} ${Math.round(x)}`));
  }
  return seen;
}

describe("the visitors of a painted view", () => {
  it("are the same for the same moment", () => {
    expect(watch(12, DRY_SUMMER)).toEqual(watch(12, DRY_SUMMER));
  });

  it("are the same for a page that opens later at that moment", () => {
    const whole = watch(12, DRY_SUMMER, 30);
    const late = makeVisits(lake);
    late.plan(START + 1790, { clock: 12, ...DRY_SUMMER });
    const names = late.getActors(START + 1790, { isCold: false, rain: 0 }).map(({ name }) => name);
    const wholeNames = whole.at(-1).map((actor) => actor.split(" ")[0]);
    expect(names.every((name) => wholeNames.includes(name))).toBe(true);
  });

  it("are many by day and few at 3 in the night", () => {
    const count = (hour) => watch(hour, DRY_SUMMER).filter((actors) => actors.length > 0).length;
    expect(count(13)).toBeGreaterThan(3 * count(3));
  });

  it("do not sit on the bench or feed the ducks in the rain", () => {
    const poses = watch(13, { ...DRY_SUMMER, isWet: true })
      .flat()
      .join(" ");
    expect(poses).not.toMatch(/ sit | throw /);
  });

  it("leave the bench soon after the rain begins", () => {
    const visits = makeVisits(lake);
    const isSitting = (time) =>
      visits.getActors(time, { isCold: false, rain: 0 }).some(({ pose }) => pose === "sit");
    let time = START;
    do {
      time += 5;
      visits.plan(time, { clock: 13, ...DRY_SUMMER });
    } while (!isSitting(time));
    visits.plan(time + 1, { clock: 13, ...DRY_SUMMER, isWet: true });
    expect(isSitting(time + 1)).toBe(true);
    visits.plan(time + 30, { clock: 13, ...DRY_SUMMER, isWet: true });
    expect(isSitting(time + 30)).toBe(false);
  });
});

describe("getResident", () => {
  const cat = {
    name: "cat",
    spots: [
      { hours: [7, 11], x: 300, foot: 326, side: 1, pose: "sit" },
      { hours: [22, 6], x: 400, foot: 270, side: -1, pose: "sleep" },
    ],
  };

  it("is at the spot of the hour, also past midnight", () => {
    expect(getResident(cat, 8)).toMatchObject([{ name: "cat", x: 300, pose: "sit" }]);
    expect(getResident(cat, 23.5)).toMatchObject([{ x: 400, pose: "sleep" }]);
    expect(getResident(cat, 3)).toMatchObject([{ x: 400, pose: "sleep" }]);
  });

  it("is not there at an hour with no spot", () => {
    expect(getResident(cat, 15)).toEqual([]);
  });
});
