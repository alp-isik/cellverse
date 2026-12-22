// The level floor of a painted view, and who walks over it.

import { describe, expect, it } from "vitest";
import { getDepth, getFloorAway, toFloor, toPicture } from "../src/painted/whole/floor.js";
import { makeFloorWay, makeStrolls } from "../src/painted/whole/strolls.js";

const HORIZON = 200;

describe("the floor", () => {
  it("is 1 away at the lower edge, and farther toward the horizon", () => {
    expect(getFloorAway(360, HORIZON)).toBe(1);
    expect(getFloorAway(280, HORIZON)).toBe(2);
    expect(getFloorAway(HORIZON, HORIZON)).toBe(60);
  });

  it("gives a place back as it was", () => {
    const place = toPicture(toFloor(500, 260, HORIZON), HORIZON);
    expect(place.x).toBeCloseTo(500);
    expect(place.row).toBeCloseTo(260);
  });

  it("counts depth from 0 at our nose to 1 at the horizon", () => {
    expect(getDepth(0.1)).toBe(0);
    expect(getDepth(60)).toBe(1);
    expect(getDepth(2)).toBeGreaterThan(getDepth(1));
  });
});

describe("a way over the floor", () => {
  const way = makeFloorWay(
    [
      { x: 700, foot: 320 },
      { x: 400, foot: 220 },
    ],
    HORIZON,
    2.4,
  );

  it("makes people smaller the farther they go", () => {
    expect(way.at(0).adult).toBeGreaterThan(way.at(way.length).adult);
    // 1.74 m seen from 2.4 m high: the head stays the same share under the horizon.
    expect(way.at(0).adult).toBeCloseTo((1.74 / 2.4) * 120);
  });

  it("ends where it should, and stays there", () => {
    expect(way.at(way.length + 5).x).toBeCloseTo(400);
    expect(way.at(way.length).foot).toBeCloseTo(220);
  });
});

describe("the strolls", () => {
  const route = {
    length: 30,
    at: (meters) => ({ x: meters * 20, foot: 300, adult: 40, far: 0.5, side: 1 }),
    parties: ["dogWalkers", "family"],
    stops: [{ at: 15, wait: [10, 20] }],
    share: 1,
  };
  const strolls = makeStrolls([route], { man: "hikerMan" });
  const getActorsAt = (time, clock = 13) =>
    strolls.getActors({ time, clock, isCold: false, isWet: false });
  const TIMES = Array.from({ length: 4000 }, (_, i) => i * 0.5);

  it("gives the same people for the same moment", () => {
    expect(getActorsAt(812.5)).toEqual(getActorsAt(812.5));
  });

  it("brings people by day, and nearly nobody at night", () => {
    const count = (clock) => TIMES.filter((time) => getActorsAt(time, clock).length > 0).length;
    expect(count(13)).toBeGreaterThan(400);
    expect(count(3)).toBeLessThan(count(13) / 4);
  });

  it("lets nobody jump: half a second is less than a big step", () => {
    let before = new Map();
    for (const time of TIMES) {
      const now = new Map(getActorsAt(time).map((actor) => [actor.name, actor]));
      for (const [name, actor] of now) {
        const last = before.get(name);
        // The next party can have the same people: it starts at an end of the way.
        const isNew = last === undefined || actor.meters < last.meters;
        if (!isNew) {
          expect(actor.meters - last.meters).toBeLessThan(0.8);
        }
      }
      before = now;
    }
  });

  it("uses the other names of the view, and gives the dog its owner", () => {
    const all = TIMES.flatMap((time) => getActorsAt(time));
    expect(all.some(({ name }) => name === "hikerMan")).toBe(true);
    expect(all.some(({ name }) => name === "man")).toBe(false);
    const dog = all.find(({ name }) => name === "dog");
    expect(dog.owner.name).toBe("hikerMan");
  });
});
