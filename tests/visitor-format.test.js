import { describe, expect, it } from "vitest";
import {
  formatTemperature,
  formatTimeOfDay,
  formatWindSpeed,
  uses12HourClock,
} from "../src/ui/visitor-format.js";

describe("the time of day in the visitor's style", () => {
  it("writes 24-hour time in Norway and the UK", () => {
    expect(uses12HourClock("nb-NO")).toBe(false);
    expect(formatTimeOfDay(15, 45, undefined, "nb-NO")).toBe("15:45");
    expect(formatTimeOfDay(9, 5, 7, "en-GB")).toBe("09:05:07");
  });

  it("writes AM and PM in the US", () => {
    expect(uses12HourClock("en-US")).toBe(true);
    expect(formatTimeOfDay(15, 45, undefined, "en-US")).toBe("3:45 PM");
    expect(formatTimeOfDay(9, 5, 7, "en-US")).toBe("9:05:07 AM");
  });

  it("writes midnight as 12 AM and noon as 12 PM", () => {
    expect(formatTimeOfDay(0, 30, undefined, "en-US")).toBe("12:30 AM");
    expect(formatTimeOfDay(12, 0, undefined, "en-US")).toBe("12:00 PM");
  });
});

describe("the units in the visitor's style", () => {
  it("gives °C and km/h in Norway", () => {
    expect(formatTemperature(-3, "nb-NO")).toBe("-3°C");
    expect(formatWindSpeed(10, "nb-NO")).toBe("10 km/h");
  });

  it("gives °F and mph in the US, also for a language with no region", () => {
    // -3 °C is 26.6 °F, and 10 km/h is 6.2 mph.
    expect(formatTemperature(-3, "en-US")).toBe("27°F");
    expect(formatWindSpeed(10, "en-US")).toBe("6 mph");
    expect(formatTemperature(20, "en")).toBe("68°F");
  });

  it("gives °C with mph in the UK", () => {
    expect(formatTemperature(20, "en-GB")).toBe("20°C");
    expect(formatWindSpeed(10, "en-GB")).toBe("6 mph");
  });
});
