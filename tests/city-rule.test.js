// @vitest-environment jsdom
// Which view of a city shows: the rule by the light and the weather, tried with real weeks of London.

import { beforeAll, describe, expect, it } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import { getBestView, getLight, makeViewKeeper } from "../src/painted/cities/city-rule.js";
import { CITIES, getCityAt } from "../src/painted/cities/cities.js";
import { getSunTimes } from "../src/world/sky/sun.js";
import { getWeatherKind } from "../src/world/weather/weather.js";
import { LONDON_WEEKS } from "./data/london-weather.js";

const LONDON = CITIES.find(({ name }) => name === "London");
const VIEWS = { views: LONDON.views, key: LONDON.name };
const PLACE = { latitude: 51.51, longitude: -0.13 };
const OCTOBER = new Date("2026-10-15T12:00:00Z");
const getSun = (date) => getSunTimes(date, PLACE.latitude, PLACE.longitude);
beforeAll(() => setShownTimeZone("UTC"));
const QUARTER = 0.25;

const getView = (hour, weather) =>
  getBestView(LONDON.views, getLight(hour, getSun(OCTOBER)), weather).id;

// Lets a week run by quarters of an hour, as the page asks for the weather. Gives [{ hours, hour, light, id }].
function live({ from, days }) {
  const keep = makeViewKeeper();
  const moments = [];
  days.forEach((codes, day) => {
    const date = new Date(`${from}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + day);
    const kinds = codes.split(" ").map((code) => getWeatherKind(Number(code)));
    for (let hour = 0; hour < 24; hour += QUARTER) {
      const sunTimes = getSun(date);
      const now = { hours: day * 24 + hour, hour, sunTimes, weather: kinds[Math.floor(hour)] };
      const view = keep(VIEWS, now);
      moments.push({ ...now, light: getLight(hour, sunTimes), id: view.id });
    }
  });
  return moments;
}

const getChanges = (moments) => moments.filter(({ id }, i) => i > 0 && id !== moments[i - 1].id);

describe("the view of London", () => {
  it("is the hill on a clear or partly cloudy day, in snow and in fog", () => {
    for (const weather of ["clear", "cloudy", "snow", "fog"]) {
      expect(getView(12, weather)).toBe("primrose");
      expect(getView(8.5, weather)).toBe("primrose");
    }
  });

  it("is the river in rain and under a grey sky, in the evening and at night", () => {
    for (const weather of ["rain", "storm", "hail", "overcast"]) {
      expect(getView(13, weather)).toBe("thames");
      expect(getView(8, weather)).toBe("thames");
    }
    for (const weather of ["clear", "snow", "rain", "fog"]) {
      expect(getView(3, weather)).toBe("thames");
      expect(getView(23, weather)).toBe("thames");
      // The sun goes down at 17:10 in universal time.
      expect(getView(16.6, weather)).toBe("thames");
      expect(getView(6, weather)).toBe("thames");
    }
  });

  it("never changes twice within an hour in 2 real weeks, and changes on most days", () => {
    for (const week of LONDON_WEEKS) {
      const moments = live(week);
      const changes = getChanges(moments);
      changes.slice(1).forEach(({ hours }, i) => {
        expect(hours - changes[i].hours).toBeGreaterThanOrEqual(1);
      });
      const days = new Set(changes.map(({ hours }) => Math.floor(hours / 24)));
      expect(days.size).toBeGreaterThanOrEqual(5);
      expect(changes.length).toBeLessThanOrEqual(7 * 5);
    }
  });

  it("shows the river every night, and both views by day in each week", () => {
    for (const week of LONDON_WEEKS) {
      const moments = live(week);
      const nights = moments.filter(({ light, hours }) => light === "night" && hours > 1);
      expect(new Set(nights.map(({ id }) => id))).toEqual(new Set(["thames"]));
      const days = moments.filter(({ light }) => light === "day" || light === "morning");
      const share = days.filter(({ id }) => id === "primrose").length / days.length;
      expect(share).toBeGreaterThan(0.25);
      expect(share).toBeLessThan(0.75);
    }
  });
});

describe("the view of Oslo in rain", () => {
  const { views } = CITIES.find(({ name }) => name === "Oslo");

  it("is the falls of the Akerselva by day, and Aker Brygge in the evening and at night", () => {
    expect(getBestView(views, "morning", "rain").id).toBe("akerselva");
    expect(getBestView(views, "day", "rain").id).toBe("akerselva");
    expect(getBestView(views, "evening", "rain").id).toBe("akerbrygge");
    expect(getBestView(views, "night", "rain").id).toBe("akerbrygge");
  });
});

describe("makeViewKeeper", () => {
  const at = (hours, weather, more = {}) => ({
    hours,
    hour: hours % 24,
    sunTimes: getSun(OCTOBER),
    weather,
    ...more,
  });
  // Lets the clock run in small steps, and gives the last view.
  const run = (keep, from, to, weather, more) => {
    let view;
    for (let hours = from; hours <= to + 1e-9; hours += 0.05) {
      view = keep(VIEWS, at(hours, weather, more));
    }
    return view.id;
  };

  it("waits an hour before it changes again", () => {
    const keep = makeViewKeeper();
    expect(run(keep, 10, 11, "clear")).toBe("primrose");
    expect(run(keep, 11.05, 11.1, "rain")).toBe("thames");
    expect(run(keep, 11.15, 11.9, "clear")).toBe("thames");
    expect(run(keep, 11.95, 12.2, "clear")).toBe("primrose");
  });

  it("does not go to the hill for the last half hour before the evening", () => {
    const keep = makeViewKeeper();
    run(keep, 13, 15, "rain");
    // The evening begins at 16:10.
    expect(run(keep, 15.4, 16, "clear")).toBe("thames");
  });

  it("changes at once when the visitor moves the clock or picks a weather", () => {
    const keep = makeViewKeeper();
    expect(run(keep, 10, 10.1, "clear")).toBe("primrose");
    expect(keep(VIEWS, at(10.15, "rain", { isPicked: true })).id).toBe("thames");
    expect(keep(VIEWS, at(10.2, "clear", { isPicked: true })).id).toBe("primrose");
    expect(keep(VIEWS, at(23, "clear", { isPicked: true })).id).toBe("thames");
    expect(keep(VIEWS, at(12, "clear", { isPicked: true })).id).toBe("primrose");
  });

  it("keeps the old view until the art of the new one is there", () => {
    let ready = ["primrose"];
    const keep = makeViewKeeper(({ id }) => ready.includes(id));
    keep(VIEWS, at(12, "clear"));
    expect(keep(VIEWS, at(23, "clear")).id).toBe("primrose");
    expect(keep(VIEWS, at(23.01, "clear")).id).toBe("primrose");
    ready = ["primrose", "thames"];
    expect(keep(VIEWS, at(23.02, "clear")).id).toBe("thames");
  });

  it("starts again in another city", () => {
    const keep = makeViewKeeper();
    keep(VIEWS, at(12, "clear"));
    const only = LONDON.views.at(-1);
    expect(keep({ views: [only], key: "Elsewhere" }, at(12.01, "clear")).id).toBe("thames");
  });
});

describe("getCityAt", () => {
  const isLondon = (latitude, longitude) => getCityAt({ latitude, longitude })?.name === "London";

  it("knows Greater London", () => {
    const towns = {
      London: [51.509, -0.126],
      Barnet: [51.65, -0.2],
      Enfield: [51.652, -0.081],
      Romford: [51.575, 0.183],
      Bromley: [51.406, 0.015],
      Croydon: [51.372, -0.1],
      Kingston: [51.412, -0.3],
      Heathrow: [51.47, -0.455],
      Uxbridge: [51.546, -0.478],
    };
    for (const [name, place] of Object.entries(towns)) {
      expect([name, isLondon(...place)]).toEqual([name, true]);
    }
  });

  it("leaves the towns around it, and London in Canada, as they are", () => {
    const towns = {
      Watford: [51.655, -0.396],
      Slough: [51.511, -0.595],
      Epsom: [51.33, -0.27],
      Dartford: [51.446, 0.217],
      Loughton: [51.65, 0.055],
      Oxford: [51.752, -1.258],
      Brighton: [50.828, -0.139],
      "London in Canada": [42.983, -81.233],
    };
    for (const [name, place] of Object.entries(towns)) {
      expect([name, isLondon(...place)]).toEqual([name, false]);
    }
  });
});
