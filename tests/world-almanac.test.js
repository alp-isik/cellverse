// The clock, the sun, the moon and the dark, against the real sky: the tables of the U.S. Naval Observatory
// (almanac/usno-2026.js) and formulas that share nothing with the app (almanac/ephemeris.js).
// A test with it.fails is a known fault: it passes while the fault is there. When the fault is gone it turns red. Then
// change it.fails to it.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  getCurrentHour,
  getShownDate,
  getShownUtcOffsetMinutes,
  setShownTimeZone,
  toShownTime,
} from "../src/core/time.js";
import { place } from "../src/place/place.js";
import { getMoon } from "../src/world/sky/almanac.js";
import {
  getMoonLight,
  getMoonPhase,
  getMoonPlace,
  isMoonLitOnRight,
} from "../src/world/sky/moon.js";
import { isAuroraPlace } from "../src/world/sky/aurora.js";
import { getSkyColors } from "../src/world/sky/sky-colors.js";
import {
  getPlaceInPicture,
  getSunHeight,
  getSunPlace,
  getSunTimes,
  isSunUp,
  wrapHour,
} from "../src/world/sky/sun.js";
import { MOON_EDGE, SUN_EDGE, findCrossings, getMoonAt, getSunAt } from "./almanac/ephemeris.js";
import { MOON_PHASES, USNO_DAYS } from "./almanac/usno-2026.js";

const toHour = (text) => Number(text.slice(0, 2)) + Number(text.slice(3)) / 60;
// How many minutes later the first hour is, around midnight.
const getMinutesApart = (hour, other) => 60 * (wrapHour(hour - other + 12) - 12);
const getDay = ({ date }) => {
  const [year, month, day] = date.split("-").map(Number);
  return {
    start: getShownDate(year, month - 1, day, 0),
    noon: getShownDate(year, month - 1, day, 12),
  };
};
const PLACES = [...new Map(USNO_DAYS.map((day) => [day.name, day])).values()];
// Where the sun stands high enough for a normal day all year, or nearly.
const isFarFromPoles = ({ latitude }) => Math.abs(latitude) < 65;

// The hour of a crossing on the clock of the place, or null.
function getHourOf(crossings, isRising) {
  const found = crossings.find((crossing) => crossing.isRising === isRising);
  return found === undefined ? null : getCurrentHour(found.time);
}

// Where the sun stands in the picture.
const getSunInPicture = (hour, times) =>
  getPlaceInPicture(getSunPlace(hour, times), times.latitude);

// Runs check(date, hour, sunTimes) for every hour of every 9th day of the year at a place.
function forManyHours({ zone, latitude, longitude }, check) {
  setShownTimeZone(zone);
  for (let day = 0; day < 365; day += 9) {
    for (let hour = 0; hour < 24; hour++) {
      const date = getShownDate(2026, 0, 1 + day, hour + 0.5);
      check(date, getCurrentHour(date), getSunTimes(date, latitude, longitude));
    }
  }
}

const timeZoneBefore = process.env.TZ;
const latitudeBefore = place.latitude;

beforeAll(() => {
  process.env.TZ = "Europe/Oslo";
});

afterAll(() => {
  process.env.TZ = timeZoneBefore;
  place.latitude = latitudeBefore;
  setShownTimeZone(null);
});

describe("the formulas of these tests", () => {
  it.each(USNO_DAYS)("agree with the Naval Observatory in $name on $date", (day) => {
    setShownTimeZone(day.zone);
    const { start } = getDay(day);
    const { latitude, longitude } = day;
    const bodies = [
      [
        findCrossings((date) => getSunAt(date, latitude, longitude).height, start, SUN_EDGE),
        day.sun,
      ],
      [
        findCrossings((date) => getMoonAt(date, latitude, longitude).height, start, MOON_EDGE),
        day.moon,
      ],
    ];
    for (const [crossings, { rise, set }] of bodies) {
      for (const [text, isRising] of [
        [rise, true],
        [set, false],
      ]) {
        const hour = getHourOf(crossings, isRising);
        expect(hour === null).toBe(text === null);
        if (text !== null) {
          expect(Math.abs(getMinutesApart(hour, toHour(text)))).toBeLessThan(2.5);
        }
      }
    }
  });
});

describe("the clock", () => {
  // The offsets and the days of the clock changes: the IANA time zone database, as on timeanddate.com.
  it.each([
    ["Asia/Kathmandu", "2026-06-21T12:00Z", "17:45"],
    ["Pacific/Chatham", "2026-01-15T12:00Z", "01:45"],
    ["Pacific/Chatham", "2026-06-15T12:00Z", "00:45"],
    ["Australia/Lord_Howe", "2026-01-15T12:00Z", "23:00"],
    ["Australia/Lord_Howe", "2026-06-15T12:00Z", "22:30"],
    ["Pacific/Kiritimati", "2026-06-15T12:00Z", "02:00"],
    ["Pacific/Apia", "2026-12-22T12:00Z", "01:00"],
    ["America/St_Johns", "2026-07-01T12:00Z", "09:30"],
    ["Asia/Tehran", "2026-07-01T12:00Z", "15:30"],
    ["Europe/Oslo", "2026-03-29T00:59Z", "01:59"],
    ["Europe/Oslo", "2026-03-29T01:01Z", "03:01"],
    ["Europe/Oslo", "2026-10-25T01:01Z", "02:01"],
    ["America/New_York", "2026-03-08T07:01Z", "03:01"],
    ["Australia/Sydney", "2026-10-03T16:01Z", "03:01"],
    ["Africa/Casablanca", "2026-07-01T12:00Z", "13:00"],
  ])("shows the time of %s at %s", (zone, utc, local) => {
    setShownTimeZone(zone);
    expect(getCurrentHour(new Date(utc))).toBeCloseTo(toHour(local), 3);
  });

  it("shows the date on the other side of the date line", () => {
    const now = new Date("2026-12-22T11:00Z");
    setShownTimeZone("Pacific/Kiritimati");
    expect(toShownTime(now).getDate()).toBe(23);
    setShownTimeZone("Pacific/Pago_Pago");
    expect(toShownTime(now).getDate()).toBe(22);
    expect(getShownUtcOffsetMinutes(now)).toBe(-660);
  });

  // The hour that the clock of the visitor skips in spring does not exist in his own time, also not for another place.
  it("shows 02:30 in Nairobi while the clocks go forward in Oslo", () => {
    setShownTimeZone("Africa/Nairobi");
    expect(getCurrentHour(new Date("2026-03-28T23:30Z"))).toBeCloseTo(2.5, 3);
  });
});

describe("the sun", () => {
  it.each(USNO_DAYS.filter(isFarFromPoles))(
    "rises, stands highest and sets on time in $name on $date",
    (day) => {
      setShownTimeZone(day.zone);
      const times = getSunTimes(getDay(day).noon, day.latitude, day.longitude);
      expect(Math.abs(getMinutesApart(times.sunrise, toHour(day.sun.rise)))).toBeLessThan(6);
      expect(Math.abs(getMinutesApart(times.solarNoon, toHour(day.sun.noon)))).toBeLessThan(3);
      expect(Math.abs(getMinutesApart(times.sunset, toHour(day.sun.set)))).toBeLessThan(6);
    },
  );

  it.each(PLACES)("stands at its real height at every hour of the year in $name", (day) => {
    forManyHours(day, (date, hour, times) => {
      const real = getSunAt(date, day.latitude, day.longitude).height;
      expect(Math.abs(getSunHeight(hour, times) - real)).toBeLessThan(1.6);
    });
  });

  // Near the poles an error of 1 degree in the path of the sun moves the sunrise by half an hour and more, and the first and
  // the last day of the polar night by days.
  it.each(
    USNO_DAYS.filter(({ name, sun }) => name !== "Reykjavik" && sun.rise !== null).filter(
      ({ latitude, date }) => Math.abs(latitude) > 69 && !date.endsWith("-09-23"),
    ),
  )("rises within 6 minutes of the real time in $name on $date", (day) => {
    setShownTimeZone(day.zone);
    const times = getSunTimes(getDay(day).noon, day.latitude, day.longitude);
    expect(times.polar).toBe(null);
    expect(Math.abs(getMinutesApart(times.sunrise, toHour(day.sun.rise)))).toBeLessThan(6);
  });

  // Who looks at the noon sun in the south looks north: east is on the right hand.
  it.each(PLACES.filter(({ latitude }) => latitude < -24 && latitude > -66))(
    "goes from the right to the left in $name",
    (day) => {
      setShownTimeZone(day.zone);
      const { noon } = getDay(day);
      const times = getSunTimes(noon, day.latitude, day.longitude);
      const morning = getSunInPicture(times.solarNoon - 2, times);
      const afternoon = getSunInPicture(times.solarNoon + 2, times);
      const { azimuth } = getSunAt(
        getShownDate(...day.date.split("-").map((part, i) => part - (i === 1)), times.solarNoon),
        day.latitude,
        day.longitude,
      );
      // It is in the north then.
      if (Math.cos((azimuth * Math.PI) / 180) < 0.9) {
        return;
      }
      expect(morning.x).toBeGreaterThan(afternoon.x);
    },
  );

  // One picture looks one way: when the sun is in the same direction, it stands at the same place over the land.
  it("stands over the same land when it is in the same direction, in June and in December", () => {
    setShownTimeZone("Europe/Oslo");
    const getX = (month, day) => {
      for (let hour = 8; hour < 13; hour += 1 / 30) {
        const date = getShownDate(2026, month, day, hour);
        if (getSunAt(date, 59.91, 10.75).azimuth >= 150) {
          return getSunInPicture(hour, getSunTimes(date, 59.91, 10.75)).x;
        }
      }
      throw new Error("The sun was not in the south east");
    };
    expect(Math.abs(getX(5, 21) - getX(11, 21))).toBeLessThan(16);
  });
});

describe("the colors of the sky", () => {
  const getBlue = (hex) => Number.parseInt(hex.slice(5), 16) - Number.parseInt(hex.slice(1, 3), 16);

  // Stars come out at the end of the civil twilight, when the sun is 6 degrees under the horizon (USNO, "Definitions of
  // Twilight": https://aa.usno.navy.mil/faq/RST_defs).
  it.each(PLACES.filter(({ latitude }) => Math.abs(latitude) < 45))(
    "has no bright stars before the end of the civil twilight in $name",
    (day) => {
      forManyHours(day, (date, hour, times) => {
        if (getSunAt(date, day.latitude, day.longitude).height > -4) {
          expect(getSkyColors(hour, times).starBrightness).toBeLessThan(0.5);
        }
      });
    },
  );

  it.each(PLACES.filter(({ name }) => ["Oslo", "Saint Petersburg"].includes(name)))(
    "stays light in the white nights in $name",
    (day) => {
      forManyHours(day, (date, hour, times) => {
        if (getSunAt(date, day.latitude, day.longitude).height > -5.5) {
          expect(getSkyColors(hour, times).starBrightness).toBeLessThan(0.5);
        }
      });
    },
  );

  // The sky is blue until the sun is low: the red comes when its light goes a long way through the air, in the last 6 or so
  // degrees.
  it.each(PLACES.filter(({ latitude }) => Math.abs(latitude) < 45))(
    "is blue while the sun is 12 degrees up in $name",
    (day) => {
      forManyHours(day, (date, hour, times) => {
        if (getSunAt(date, day.latitude, day.longitude).height > 12) {
          expect(getBlue(getSkyColors(hour, times).bands[7])).toBeGreaterThan(0);
        }
      });
    },
  );
});

describe("the moon", () => {
  it.each(MOON_PHASES)("is %s on %s", (name, utc) => {
    const phase = getMoonPhase(new Date(utc));
    const wanted = { new: 0, first: 0.25, full: 0.5, last: 0.75 }[name];
    // 0.03 of a round is 21 hours. The way of the moon is not even, so a mean month cannot be closer.
    expect(Math.abs(((phase - wanted + 1.5) % 1) - 0.5)).toBeLessThan(0.03);
  });

  it.each(USNO_DAYS)("is lit as much as it is in $name on $date", (day) => {
    setShownTimeZone(day.zone);
    const lit = 100 * getMoonLight(getMoonPhase(getDay(day).noon));
    expect(Math.abs(lit - day.lit)).toBeLessThan(9);
  });

  it.each(PLACES)("shows only while it is over the horizon in $name, at its real place", (day) => {
    forManyHours(day, (date, hour, times) => {
      const moon = getMoonAt(date, day.latitude, day.longitude);
      const shown = getMoonPlace(hour, times, getMoon(date));
      if (shown.isUp) {
        expect(moon.height).toBeGreaterThan(-2);
      }
      expect(Math.abs(shown.height - moon.height)).toBeLessThan(1.5);
    });
  });

  it("shows by day too, like the half moon in the afternoon", () => {
    setShownTimeZone("Europe/Oslo");
    const afternoon = new Date("2026-05-23T15:00Z");
    const [hour, times] = [getCurrentHour(afternoon), getSunTimes(afternoon, 59.91, 10.75)];
    expect(isSunUp(hour, times)).toBe(true);
    expect(getMoonPlace(hour, times, getMoon(afternoon)).isUp).toBe(true);
  });

  it("stands high over Oslo on a winter evening, and low in summer", () => {
    setShownTimeZone("Europe/Oslo");
    // The Naval Observatory (celestial navigation data): 51.6 degrees up in the south east at 21:00 on 2026-12-22.
    const winter = new Date("2026-12-22T20:00Z");
    expect(getMoonAt(winter, 59.91, 10.75).height).toBeCloseTo(51.6 - 0.6, 0);
    const summer = new Date("2026-06-29T22:30Z");
    const getY = (date) => {
      const times = getSunTimes(date, 59.91, 10.75);
      return getPlaceInPicture(getMoonPlace(getCurrentHour(date), times, getMoon(date)), 59.91).y;
    };
    expect(getMoonAt(summer, 59.91, 10.75).height).toBeLessThan(5);
    expect(getY(summer) - getY(winter)).toBeGreaterThan(20);
  });

  it.each([
    ["Oslo", "Europe/Oslo", 59.91, 10.75, "2026-04-24T19:00Z"],
    ["Sydney", "Australia/Sydney", -33.87, 151.21, "2026-08-20T09:00Z"],
  ])("is lit on the right side in %s", (name, zone, latitude, longitude, utc) => {
    const { phase, tilt } = getMoonAt(new Date(utc), latitude, longitude);
    place.latitude = latitude;
    expect(isMoonLitOnRight(phase)).toBe(tilt < 180);
  });

  // Near the equator the young moon lies on its back, like a boat.
  it("lies on its back in Singapore", () => {
    setShownTimeZone("Asia/Singapore");
    const evening = new Date("2026-02-20T12:00Z");
    const { phase, tilt } = getMoonAt(evening, 1.29, 103.85);
    expect(phase).toBeLessThan(0.15);
    expect(Math.abs(tilt - 180)).toBeLessThan(35);
    const times = getSunTimes(evening, 1.29, 103.85);
    const shown = getMoonPlace(getCurrentHour(evening), times, getMoon(evening));
    expect(Math.abs(shown.tilt - tilt)).toBeLessThan(5);
  });
});

describe("the northern and southern lights", () => {
  // The oval reaches down to about 66 degrees of geomagnetic latitude on a quiet night, and to 56 in a storm of Kp 5 (NOAA,
  // spaceweather.gov, "Tips on viewing the aurora"). The pole of the magnetic field: 80.8 N, 72.8 W (IGRF-14 for 2025, WDC
  // Kyoto). Seen from 5 degrees away it stands low in the sky.
  const RAD = Math.PI / 180;
  const getMagneticLatitude = (latitude, longitude) =>
    Math.asin(
      Math.sin(latitude * RAD) * Math.sin(80.8 * RAD) +
        Math.cos(latitude * RAD) * Math.cos(80.8 * RAD) * Math.cos((longitude + 72.8) * RAD),
    ) / RAD;

  it.each([
    ["Tromsø", 69.65, 18.96],
    ["Reykjavik", 64.14, -21.9],
    ["Fairbanks", 64.84, -147.72],
    ["Yellowknife", 62.45, -114.37],
    ["McMurdo", -77.85, 166.67],
  ])("show in %s", (name, latitude, longitude) => {
    expect(Math.abs(getMagneticLatitude(latitude, longitude))).toBeGreaterThan(61);
    expect(isAuroraPlace(latitude, longitude)).toBe(true);
  });

  it.each([
    ["Moscow", 55.75, 37.62],
    ["Novosibirsk", 55.04, 82.93],
    ["Yekaterinburg", 56.84, 60.65],
    ["Krasnoyarsk", 56.01, 92.79],
    ["Copenhagen", 55.68, 12.57],
  ])("do not show on a normal night in %s", (name, latitude, longitude) => {
    expect(getMagneticLatitude(latitude, longitude)).toBeLessThan(56);
    expect(isAuroraPlace(latitude, longitude)).toBe(false);
  });
});
