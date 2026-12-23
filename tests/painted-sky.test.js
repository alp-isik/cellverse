// The sky view: the town on its horizon, where its sun stands, and the map of its bright stars.

import { describe, expect, it } from "vitest";
import { getSkyPlace, getTownSize } from "../src/painted/sky/scene.js";
import { HORIZON } from "../src/painted/sky/shader.js";
import { getCityPlace } from "../src/painted/views/sky/places.js";
import { cities } from "../src/painted/skylines/skylines.json";
import { getStarLens, getStarValues } from "../src/painted/engine/star-sky.js";
import { STARS, STAR_MAP, makeStarMap } from "../src/painted/engine/stars.js";

describe("the town on the horizon", () => {
  it("is dark where nobody lives, and grows with its people", () => {
    expect(getTownSize(0)).toBe(0);
    const sizes = [500, 20000, 700000, 9000000].map(getTownSize);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(sizes[0]).toBeGreaterThan(0);
    expect(getTownSize(4e7)).toBe(1);
  });
});

describe("the painted skyline on the horizon", () => {
  // A part that an upright phone shows: 390 x 844 pixels of a picture that is 360 units high.
  const PHONE_WIDTH = 166;

  it.each(cities.map(({ id }) => id))("of %s is whole, and beside the title", (id) => {
    const { left, width } = getCityPlace(id);
    expect(left).toBeGreaterThan(110);
    expect(left + width).toBeLessThanOrEqual(640);
  });

  it("shows on an upright phone, with the noon sun over it", () => {
    for (const { id } of cities) {
      const { left, width, focus } = getCityPlace(id);
      expect(Math.abs(320 - focus), id).toBeLessThan(PHONE_WIDTH / 2);
      expect(focus, id).toBeGreaterThan(left);
      expect(focus, id).toBeLessThan(left + width);
    }
  });

  it("has water before it only where it is seen over water", () => {
    expect(getCityPlace("new-york").hasWater).toBe(true);
    expect(getCityPlace("berlin").hasWater).toBe(false);
    expect(getCityPlace("johannesburg").hasWater).toBe(false);
  });
});

describe("the sun of the sky view", () => {
  // An evening in March: the sun goes down in the west.
  const evening = { height: 0, azimuth: 270 };

  it("sets on the horizon, near the right edge", () => {
    const [x, y] = getSkyPlace(evening, false);
    expect(x).toBeGreaterThan(560);
    expect(x).toBeLessThan(640);
    expect(Math.abs(y - HORIZON)).toBeLessThan(5);
  });

  it("sets on the left in the south, where we look to the north", () => {
    expect(getSkyPlace(evening, true)[0]).toBeCloseTo(640 - getSkyPlace(evening, false)[0]);
  });

  it("is in the picture at every sunset of the year, also when it goes down behind us", () => {
    for (let azimuth = 210; azimuth <= 330; azimuth += 5) {
      expect(getSkyPlace({ height: 1, azimuth }, false)[0]).toBeLessThan(640);
    }
  });
});

describe("the map of the bright stars", () => {
  const map = makeStarMap();
  const read = (around, over) => {
    const at = (Math.floor(over + 90) * STAR_MAP.width + Math.floor(around)) * 4;
    return [...map.subarray(at, at + 4)];
  };

  it("keeps every star: no 2 of them share a pixel", () => {
    const places = new Set(
      STARS.map(([around, over]) => `${Math.floor(around)} ${Math.floor(over)}`),
    );
    const drawn = map.filter((value, i) => i % 4 === 2 && value > 0).length;
    // The Seven Sisters stand closer than one degree: 2 of them stand for all.
    expect(drawn).toBe(places.size);
    expect(STARS.length - places.size).toBeLessThanOrEqual(2);
  });

  it("has Sirius as the brightest star, and an orange Betelgeuse", () => {
    const [, , sirius, siriusWarmth] = read(101.29, -16.72);
    const [, , betelgeuse, warmth] = read(88.79, 7.41);
    expect(sirius).toBeGreaterThan(betelgeuse);
    expect(warmth).toBeGreaterThan(siriusWarmth);
    expect(Math.max(...map.filter((_, i) => i % 4 === 2))).toBe(sirius);
  });
});

describe("where a painted view looks for its stars", () => {
  const eye = { row: 200, pixels: 2 };
  const getWay = (latitude, view) =>
    (getStarValues({ place: { latitude }, starTurn: 0 }, view, eye).uStand[2] * 180) / Math.PI;

  it("looks to the noon sun, or where its compass says", () => {
    expect(getWay(59.9, {})).toBeCloseTo(180);
    expect(getWay(-33.9, {})).toBeCloseTo(0);
    expect(getWay(51.5, { compass: { middle: 241, wide: 65 } })).toBeCloseTo(241);
  });

  it("shows as many degrees as its compass says", () => {
    const lens = getStarLens({ compass: { middle: 241, wide: 65 } });
    // The edge of the picture is 320 units from its middle (stereographic).
    expect((4 * Math.atan(320 / (2 * lens)) * 180) / Math.PI).toBeCloseTo(65);
  });
});
