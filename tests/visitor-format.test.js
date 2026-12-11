import { describe, expect, it } from "vitest";
import {
  formatTemperature,
  formatTimeOfDay,
  formatWindSpeed,
  getStyleOfLanguage,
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
