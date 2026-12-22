// The time and the date: the hour slider, a season in the address, the tour, and the visitor's own style.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  getOpenTab,
  getServerUrl,
  importInPage,
  openPage,
  useTestPage,
  waitForWinterDate,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

// The hour slider is a loop: a drag or a key past an end goes on into the next day or the day before
// (see hour-slider.js).
describe("the hour slider as a loop", () => {
  // Pauses the clock at an hour of the page's day, so only the test moves the time.
  async function pauseAt(hour) {
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    await importInPage("/src/core/time.js", "module.jumpToHour(value)", hour);
  }

  // The day of the page time and the days before and after it, as the status line writes them, like
  // "Thu 14 Jan".
  function getDays() {
    return importInPage(
      "/src/core/time.js",
      `const shown = module.toShownTime(module.getPageTime());
      const write = (days) =>
        new Date(shown.getFullYear(), shown.getMonth(), shown.getDate() + days).toLocaleDateString(
          "en-GB",
          { weekday: "short", day: "numeric", month: "short" },
        );
      return { before: write(-1), today: write(0), after: write(1) };`,
    );
  }

  // Waits until the slider says a time that matches the pattern and the status line shows the day,
  // and returns the time.
  async function waitForDayAndTime(day, timePattern) {
    await page.waitForFunction(
      ([dayText, source]) =>
        document.getElementById("panel-date-time").textContent.startsWith(dayText + " ") &&
        new RegExp(source).test(
          document.getElementById("panel-hour").getAttribute("aria-valuetext"),
        ),
      [day, timePattern.source],
      { timeout: 3000 },
    );
    return page.getAttribute("#panel-hour", "aria-valuetext");
  }

  // The spot of the slider where the middle of the thumb stands at an hour, and the pixels of one
  // hour. The thumb is 0.5em and 2 border pixels on each side wide (see panel-rows.css), and its middle
  // runs from half its width after the start to half its width before the end, like the browser's
  // own slider.
  function getSliderSpot(hour) {
    return page.evaluate((spotHour) => {
      const slider = document.getElementById("panel-hour");
      const box = slider.getBoundingClientRect();
      const thumbWidth = 0.5 * parseFloat(getComputedStyle(slider).fontSize) + 4;
      const room = box.width - thumbWidth;
      return {
        x: box.left + thumbWidth / 2 + ((spotHour * 60) / 1439) * room,
        y: box.top + box.height / 2,
        hourPixels: (60 / 1439) * room,
      };
    }, hour);
  }

  it("goes on into the next day when a drag passes the right end", async () => {
    await pauseAt(22);
    const days = await getDays();
    const start = await getSliderSpot(22);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    // 3 hours to the right: past the end of the slider, and on.
    await page.mouse.move(start.x + 3 * start.hourPixels, start.y, { steps: 12 });
    await page.mouse.up();
    const time = await waitForDayAndTime(days.after, /^0[01]:\d\d$/);
    assert.ok(time >= "00:58" && time <= "01:02", `the slider says ${time}`);
  });

  it("goes back into the day before when a drag passes the left end", async () => {
    await pauseAt(1);
    const days = await getDays();
    const start = await getSliderSpot(1);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x - 2 * start.hourPixels, start.y, { steps: 12 });
    await page.mouse.up();
    const time = await waitForDayAndTime(days.before, /^2[23]:\d\d$/);
    assert.ok(time >= "22:58" && time <= "23:02", `the slider says ${time}`);
  });

  it("follows a finger past the end of the slider", async () => {
    await openPage("?season=winter&hour=12", { hasTouch: true });
    await page.waitForSelector("#panel:not([hidden])");
    await waitForWinterDate();
    await pauseAt(23);
    const days = await getDays();
    const start = await getSliderSpot(23);
    const client = await page.context().newCDPSession(page);
    const touch = (type, x) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y: start.y }],
      });
    await touch("touchStart", start.x);
    for (let step = 1; step <= 10; step++) {
      await touch("touchMove", start.x + (step / 10) * 2 * start.hourPixels);
    }
    await touch("touchEnd");
    const time = await waitForDayAndTime(days.after, /^0[01]:\d\d$/);
    assert.ok(time >= "00:58" && time <= "01:02", `the slider says ${time}`);
  });

  it("jumps to the hour of a plain click, on the same day", async () => {
    await pauseAt(6);
    const days = await getDays();
    const spot = await getSliderSpot(18);
    await page.mouse.click(spot.x, spot.y);
    const time = await waitForDayAndTime(days.today, /^1[78]:\d\d$/);
    assert.ok(time >= "17:59" && time <= "18:01", `the slider says ${time}`);
  });

  it("goes from 23:00 to 00:00 of the next day with Right, and back with Left", async () => {
    await pauseAt(23);
    const days = await getDays();
    await page.keyboard.press("ArrowRight");
    await waitForDayAndTime(days.after, /^00:00$/);
    await page.keyboard.press("ArrowLeft");
    await waitForDayAndTime(days.today, /^23:00$/);
  });

  it("goes from 00:00 to 23:00 of the day before with Left", async () => {
    await pauseAt(0);
    const days = await getDays();
    await page.keyboard.press("ArrowLeft");
    await waitForDayAndTime(days.before, /^23:00$/);
  });

  it("goes past the ends with the keys on the slider: 1 minute with an arrow, 1 hour with Page Up", async () => {
    await pauseAt(23 + 59 / 60);
    const days = await getDays();
    await page.focus("#panel-hour");
    await page.keyboard.press("ArrowRight");
    await waitForDayAndTime(days.after, /^00:00$/);
    await page.keyboard.press("ArrowLeft");
    await waitForDayAndTime(days.today, /^23:59$/);
    await page.keyboard.press("PageUp");
    await waitForDayAndTime(days.after, /^00:59$/);
    await page.keyboard.press("PageDown");
    await page.keyboard.press("ArrowDown");
    await waitForDayAndTime(days.today, /^23:58$/);
  });
});

describe("the keys after a press on the hour slider", () => {
  it("still work, with the focus on the slider", async () => {
    const spot = await page.$eval("#panel-hour", (slider) => {
      const box = slider.getBoundingClientRect();
      return { x: box.left + box.width / 4, y: box.top + box.height / 2 };
    });
    await page.mouse.click(spot.x, spot.y);
    assert.equal(await page.evaluate(() => document.activeElement.id), "panel-hour");
    await page.keyboard.press("Space");
    assert.equal(await page.getAttribute('[data-speed="0"]', "aria-pressed"), "true");
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-mode");
  });
});

describe("a season in the address", () => {
  // The panel shows the date the sun follows, like after a click on a season button.
  it("moves the page date to the day of that season that the sun follows", async () => {
    await page.goto(getServerUrl() + "?season=summer&hour=12");
    const getDays = () =>
      page.evaluate(async () => {
        const { getPageTime, toShownTime } = await import("/src/core/time.js");
        const { getSunDate } = await import("/src/world/sky/sun.js");
        const options = { day: "numeric", month: "short" };
        return {
          pageDay: toShownTime(getPageTime()).toLocaleDateString("en-GB", options),
          sunDay: toShownTime(getSunDate(getPageTime())).toLocaleDateString("en-GB", options),
        };
      });
    const { pageDay, sunDay } = await getDays();
    assert.equal(pageDay, sunDay);
    assert.ok((await page.textContent("#panel-status")).includes(sunDay));
    // South of the equator, summer is in another month: the date follows the new place.
    await importInPage("/src/place/place.js", "module.place.latitude = -33.87;");
    // The page checks the date 5 times per second. A slow runner may need longer.
    let south = await getDays();
    for (let wait = 0; wait < 50 && south.pageDay === pageDay; wait += 1) {
      await page.waitForTimeout(100);
      south = await getDays();
    }
    assert.notEqual(south.sunDay, sunDay);
    assert.equal(south.pageDay, south.sunDay);
  });
});

describe("the tour", () => {
  it("shows the season the camera shows in the status line, not the season of the date", async () => {
    await page.goto(getServerUrl() + "?tour=fast&hour=12");
    // Waits until the camera shows another season than the date has, then checks the status line.
    const readSeasons = () =>
      page.evaluate(async () => {
        const { getSceneInView } = await import("/src/world/camera.js");
        const { SCENES } = await import("/src/world/scenes/scene-table.js");
        const { getSeason } = await import("/src/world/season.js");
        const { getPageTime } = await import("/src/core/time.js");
        const sceneInView = getSceneInView();
        return {
          seasonInView: sceneInView === null ? null : SCENES[sceneInView].season,
          dateSeason: getSeason(getPageTime()),
        };
      });
    let seasons = await readSeasons();
    for (let wait = 0; wait < 150 && seasons.seasonInView === seasons.dateSeason; wait += 1) {
      await page.waitForTimeout(100);
      seasons = await readSeasons();
    }
    assert.notEqual(
      seasons.seasonInView,
      seasons.dateSeason,
      "the camera did not leave the season of the date",
    );
    // The status line follows 5 times per second.
    await page.waitForFunction(
      (season) => document.getElementById("panel-status").textContent.includes(", " + season),
      seasons.seasonInView,
      { timeout: 3000 },
    );
  });
});

describe("the date in the status line", () => {
  it("is the date of the shown place, also when the visitor's own date is another", async () => {
    // 20:00 UTC is Wednesday 21:00 in Oslo and Thursday 05:00 in Tokyo.
    await openPage("?season=winter&hour=12", { timezoneId: "Europe/Oslo" });
    await page.waitForSelector("#panel:not([hidden])");
    await waitForWinterDate();
    await page.evaluate(async () => {
      const time = await import("/src/core/time.js");
      time.setPageSpeed(0);
      time.setShownTimeZone("Asia/Tokyo");
      time.setPageTime(new Date("2026-11-18T20:00:00Z"));
    });
    await page.waitForFunction(() =>
      document.getElementById("panel-status").textContent.startsWith("Thu 19 Nov 05:00"),
    );
  });
});

// The computer of the visitor stands in Tokyo, 8 or 9 hours ahead of Oslo.
describe("the hour of the shown place", () => {
  const getShownTime = () => page.textContent("#clock-text");
  const getTimeIn = (timeZone) =>
    new Date().toLocaleTimeString("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" });

  // The minute can change between the two looks at the clock.
  async function waitForTimeOf(timeZone) {
    for (let tries = 0; tries < 30; tries++) {
      if ((await getShownTime()).startsWith(getTimeIn(timeZone))) {
        return;
      }
      await page.waitForTimeout(100);
    }
    assert.fail(`${await getShownTime()} is not the time of ${timeZone}, ${getTimeIn(timeZone)}`);
  }

  it("is the hour of Oslo on a first visit, on the globe and after G", async () => {
    await openPage("", { timezoneId: "Asia/Tokyo" });
    assert.match(await page.textContent("#place-text"), /^Oslo/);
    await waitForTimeOf("Europe/Oslo");
    await page.keyboard.press("g");
    await waitForTimeOf("Europe/Oslo");
  });

  it("is the hour of Oslo again after a city and the way back", async () => {
    await openPage("?season=winter", { timezoneId: "Asia/Tokyo" });
    await importInPage(
      "/src/ui/city-search.js",
      `module.pickCity({ name: "Cairo", country: "Egypt", country_code: "EG", latitude: 30.06,
        longitude: 31.25, population: 9606916, timezone: "Africa/Cairo" })`,
    );
    await waitForTimeOf("Africa/Cairo");
    await page.click("#place");
    await page.click("#place-home");
    await waitForTimeOf("Europe/Oslo");
  });

  it("is the hour of the computer at the visitor's own place", async () => {
    await openPage("?season=winter", { timezoneId: "Asia/Tokyo" });
    await page.evaluate(() =>
      localStorage.setItem("digitalClockPlace", '{"latitude":35.69,"longitude":139.69}'),
    );
    await page.goto(getServerUrl());
    await waitForTimeOf("Asia/Tokyo");
  });
});

// Auto takes the style of the country of the visitor's time zone, and of the browser language when
// the zone has no country (see ui/visitor-format.js). So each test here gives its own time zone.
describe("the visitor's own style", () => {
  it("shows a US visitor 12-hour time, °F and mph, and the clock keeps its width at 10 PM", async () => {
    await openPage("?season=winter&hour=15.75&weather=snow&temperature=-3", {
      locale: "en-US",
      timezoneId: "America/New_York",
      viewport: { width: 390, height: 844 },
    });
    // A phone opens with the panel closed, so wait for the clock.
    await page.waitForFunction(() => /M$/.test(document.getElementById("clock-text").textContent));
    assert.match(await page.textContent("#clock-text"), /^3:4\d:\d\d PM$/);
    assert.match(await page.textContent("#panel-status"), / 3:4\d PM,/);
    // -3 °C is 26.6 °F.
    assert.match(await page.textContent("#weather-text"), /^27°F {2}Snow, wind \d+ mph$/);
    // The hour gets a second digit at 10 PM: the drawn clock keeps its width, so it does not jump.
    const getClockWidth = () => page.evaluate(() => document.getElementById("clock-pixels").width);
    const widthAt3 = await getClockWidth();
    await importInPage("/src/core/time.js", "module.jumpToHour(value);", 22.5);
    await page.waitForFunction(() =>
      document.getElementById("clock-text").textContent.startsWith("10:"),
    );
    assert.equal(await getClockWidth(), widthAt3);
  });

  it("shows a visitor from the UK 24-hour time, °C and mph", async () => {
    await openPage("?season=winter&hour=15.75&weather=snow&temperature=-3", {
      locale: "en-GB",
      timezoneId: "Europe/London",
    });
    await page.waitForSelector("#panel:not([hidden])");
    assert.match(await page.textContent("#clock-text"), /^15:4\d:\d\d$/);
    assert.match(await page.textContent("#weather-text"), /^-3°C {2}Snow, wind \d+ mph$/);
  });

  it("shows a visitor in Norway with an en-US browser 24-hour time, °C and km/h", async () => {
    await openPage("?season=winter&hour=15.75&weather=snow&temperature=-3", {
      locale: "en-US",
      timezoneId: "Europe/Oslo",
    });
    await page.waitForSelector("#panel:not([hidden])");
    await page.waitForFunction(() => document.getElementById("weather-text").textContent !== "");
    assert.match(await page.textContent("#clock-text"), /^15:4\d:\d\d$/);
    assert.match(await page.textContent("#weather-text"), /^-3°C {2}Snow, wind \d+ km\/h$/);
  });
});
