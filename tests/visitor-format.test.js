import { afterEach, describe, expect, it } from "vitest";
import {
  TIME_FORMAT_KEY,
  applyTimeFormat,
  formatHourMark,
  formatTemperature,
  formatTimeOfDay,
  formatWindSpeed,
  getStyleOfLanguage,
  getTimeFormat,
  readSavedTimeFormat,
  setTimeFormat,
} from "../src/ui/visitor-format.js";

const NORWAY = getStyleOfLanguage("nb-NO");
const UK = getStyleOfLanguage("en-GB");
const US = getStyleOfLanguage("en-US");

describe("the time of day in the visitor's style", () => {
  it("writes 24-hour time in Norway and the UK", () => {
    expect(formatTimeOfDay(15, 45, undefined, NORWAY)).toBe("15:45");
    expect(formatTimeOfDay(9, 5, 7, UK)).toBe("09:05:07");
  });

  it("writes AM and PM in the US", () => {
    expect(formatTimeOfDay(15, 45, undefined, US)).toBe("3:45 PM");
    expect(formatTimeOfDay(9, 5, 7, US)).toBe("9:05:07 AM");
  });

  it("writes midnight as 12 AM and noon as 12 PM", () => {
    expect(formatTimeOfDay(0, 30, undefined, US)).toBe("12:30 AM");
    expect(formatTimeOfDay(12, 0, undefined, US)).toBe("12:00 PM");
  });
});

describe("the units in the visitor's style", () => {
  it("gives °C and km/h in Norway", () => {
    expect(formatTemperature(-3, NORWAY)).toBe("-3°C");
    expect(formatWindSpeed(10, NORWAY)).toBe("10 km/h");
  });

  it("gives °F and mph in the US, also for a language with no region", () => {
    // -3 °C is 26.6 °F, and 10 km/h is 6.2 mph.
    expect(formatTemperature(-3, US)).toBe("27°F");
    expect(formatWindSpeed(10, US)).toBe("6 mph");
    expect(formatTemperature(20, getStyleOfLanguage("en"))).toBe("68°F");
  });

  it("gives °C with mph in the UK", () => {
    expect(formatTemperature(20, UK)).toBe("20°C");
    expect(formatWindSpeed(10, UK)).toBe("6 mph");
  });
});

describe("a language tag the browser cannot read", () => {
  it("gives 24 hours, °C and km/h, and does not stop the page", () => {
    for (const language of ["", "C", "en_US"]) {
      expect(getStyleOfLanguage(language)).toEqual({
        uses12Hours: false,
        usesFahrenheit: false,
        usesMph: false,
      });
    }
  });
});

describe("the time format pick (Auto, 24 h, 12 h)", () => {
  afterEach(() => {
    setTimeFormat("auto");
    localStorage.clear();
  });

  it("writes 24-hour time with 24 h, also for a US visitor", () => {
    expect(formatTimeOfDay(15, 45, undefined, applyTimeFormat(US, "24h"))).toBe("15:45");
    expect(formatTimeOfDay(0, 5, undefined, applyTimeFormat(US, "24h"))).toBe("00:05");
  });

  it("writes AM and PM with 12 h, also for a visitor from Norway", () => {
    const style = applyTimeFormat(NORWAY, "12h");
    expect(formatTimeOfDay(15, 45, undefined, style)).toBe("3:45 PM");
    expect(formatTimeOfDay(0, 5, undefined, style)).toBe("12:05 AM");
    expect(formatTimeOfDay(12, 0, undefined, style)).toBe("12:00 PM");
  });

  it("follows the language with Auto", () => {
    expect(formatTimeOfDay(15, 45, undefined, applyTimeFormat(US, "auto"))).toBe("3:45 PM");
    expect(formatTimeOfDay(15, 45, undefined, applyTimeFormat(NORWAY, "auto"))).toBe("15:45");
  });

  it("changes only the hours, not the units", () => {
    const style = applyTimeFormat(US, "24h");
    expect(formatTemperature(20, style)).toBe("68°F");
    expect(formatWindSpeed(10, style)).toBe("6 mph");
  });

  it("writes the hours under the slider in the picked format", () => {
    const hours = [0, 6, 12, 18, 24];
    const in24Hours = hours.map((hour) => formatHourMark(hour, applyTimeFormat(US, "24h")));
    const in12Hours = hours.map((hour) => formatHourMark(hour, applyTimeFormat(NORWAY, "12h")));
    expect(in24Hours).toEqual(["00", "06", "12", "18", "24"]);
    expect(in12Hours).toEqual(["12 AM", "6 AM", "12 PM", "6 PM", "12 AM"]);
  });

  it("uses the pick at once, and saves it", () => {
    setTimeFormat("12h");
    expect(getTimeFormat()).toBe("12h");
    expect(formatTimeOfDay(15, 45)).toBe("3:45 PM");
    setTimeFormat("24h");
    expect(formatTimeOfDay(15, 45)).toBe("15:45");
    expect(readSavedTimeFormat()).toBe("24h");
  });

  it("starts with Auto when nothing is saved, or when the saved value has a wrong shape", () => {
    expect(readSavedTimeFormat()).toBe("auto");
    for (const savedText of ['"13h"', "12", '{"format":"12h"}', "{broken", "null"]) {
      localStorage.setItem(TIME_FORMAT_KEY, savedText);
      expect(readSavedTimeFormat()).toBe("auto");
    }
  });

  it("leaves out a value that is not a pick", () => {
    setTimeFormat("12h");
    setTimeFormat("13h");
    expect(getTimeFormat()).toBe("12h");
  });
});
