// Each line of "About" turns the Earth to what it tells about.
import { expect, test } from "vitest";
import { getLook } from "../src/globe/looks.js";
import { getSeat } from "../src/globe/seat.js";
import { getSunPoint } from "../src/globe/sky/sun.js";
import { toSpherePoint } from "../src/globe/sphere.js";

const seat = getSeat(1440, 900, { right: 432, bottom: 0 });
const globe = {
  size: { width: 1440, height: 900, seat },
  getHomeDistance: () => seat.distance,
};

// 1 when the sun stands straight overhead, under 0 at night.
function getSunHeight({ latitude, longitude }, date) {
  const sun = getSunPoint(date);
  const [a, b] = [toSpherePoint(latitude, longitude), toSpherePoint(sun.latitude, sun.longitude)];
  return a.reduce((sum, value, i) => sum + value * b[i], 0);
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

test.each(["2026-06-21", "2026-12-21"])("the dots lie in the day at every hour of %s", (day) => {
  for (const hour of HOURS) {
    const date = new Date(`${day}T${String(hour).padStart(2, "0")}:00:00Z`);
    const look = getLook("dots", date, globe);
    expect(getSunHeight(look, date)).toBeGreaterThan(0);
    // From near, so there are many of them.
    expect(look.distance).toBeLessThan(2);
  }
});

test("the clouds show by day, the city lights by night, and both with the whole Earth", () => {
  const date = new Date("2026-12-25T19:00:00Z");
  const [clouds, lights] = [getLook("clouds", date, globe), getLook("lights", date, globe)];
  expect(getSunHeight(clouds, date)).toBeGreaterThan(0.7);
  expect(getSunHeight(lights, date)).toBeLessThan(-0.7);
  expect(clouds.distance).toBe(seat.distance);
  expect(lights.distance).toBe(seat.distance);
});
