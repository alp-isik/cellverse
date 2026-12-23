// The time and the date: the hour slider, a season in the address, the tour, and the visitor's own style.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  START_CITY,
  getServerUrl,
  importInPage,
  openMenu,
  openPage,
  useTestPage,
  waitForWinterDate,
  openNoonMenu,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

describe("the title when the time or the weather is a picked one", () => {
  const isSaid = (state) => page.waitForSelector("#not-now", { state, timeout: 2000 });

  it("says Not now, also after a pause, and one press goes back", async () => {
    await openPage("?city=Oslo");
    await isSaid("hidden");
    await page.keyboard.press("ArrowRight");
    await isSaid("visible");
    await page.click("#not-now");
    await isSaid("hidden");
    assert.equal(await importInPage("/src/core/time.js", "return module.isRealTime()"), true);
    await page.keyboard.press("Space");
    await isSaid("visible");
    await page.keyboard.press("0");
    await isSaid("hidden");
  });

  it("leaves the way back to the menu while that is open", async () => {
    await openPage("?city=Oslo&weather=snow");
    await isSaid("visible");
    await openMenu();
    await isSaid("hidden");
    assert.equal(await page.isVisible("#menu-now"), true);
  });
});

// The hour slider is a loop: a drag or a key past an end goes on into the next day or the day before
// (see hour-slider.js).
describe("the hour slider as a loop", () => {
  // Pauses the clock at an hour of the page's day, so only the test moves the time.
  async function pauseAt(hour) {
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    await importInPage("/src/core/time.js", "module.jumpToHour(value)", hour);
  }

  // The day of the page time and the days before and after it, as the menu writes them, like
  // "Thu 14 January".
  function getDays() {
    return importInPage(
      "/src/core/time.js",
      `const shown = module.toShownTime(module.getPageTime());
      const write = (days) =>
        new Date(shown.getFullYear(), shown.getMonth(), shown.getDate() + days).toLocaleDateString(
          "en-GB",
          { weekday: "short", day: "numeric", month: "long" },
        );
      return { before: write(-1), today: write(0), after: write(1) };`,
    );
  }

  // Waits until the slider says a time that matches the pattern and the menu shows the day,
  // and returns the time.
  async function waitForDayAndTime(day, timePattern) {
    await page.waitForFunction(
      ([dayText, source]) =>
        document.getElementById("menu-date").textContent === dayText &&
        new RegExp(source).test(
          document.getElementById("menu-hour").getAttribute("aria-valuetext"),
        ),
      [day, timePattern.source],
      { timeout: 3000 },
    );
    return page.getAttribute("#menu-hour", "aria-valuetext");
  }

  // The spot of the line of the day at an hour, and the pixels of one hour. The line has 14 pixels of room on both
  // sides (see day-line.js).
  function getSliderSpot(hour) {
    return page.evaluate((spotHour) => {
      const box = document.getElementById("day-line").getBoundingClientRect();
      const length = box.width - 2 * 14;
      return {
        x: box.left + 14 + ((spotHour * 60) / 1439) * length,
        y: box.top + box.height / 2,
        hourPixels: (60 / 1439) * length,
      };
    }, hour);
  }

  it("goes on into the next day when a drag passes the right end", async () => {
    await openNoonMenu();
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
    await openNoonMenu();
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
    await openMenu();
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
    await openNoonMenu();
    await pauseAt(6);
    const days = await getDays();
    const spot = await getSliderSpot(18);
    await page.mouse.click(spot.x, spot.y);
    const time = await waitForDayAndTime(days.today, /^1[78]:\d\d$/);
    assert.ok(time >= "17:59" && time <= "18:01", `the slider says ${time}`);
  });

  it("goes from 23:00 to 00:00 of the next day with Right, and back with Left", async () => {
    await openNoonMenu();
    await pauseAt(23);
    const days = await getDays();
    await page.keyboard.press("ArrowRight");
    await waitForDayAndTime(days.after, /^00:00$/);
    await page.keyboard.press("ArrowLeft");
    await waitForDayAndTime(days.today, /^23:00$/);
  });

  it("goes from 00:00 to 23:00 of the day before with Left", async () => {
    await openNoonMenu();
    await pauseAt(0);
    const days = await getDays();
    await page.keyboard.press("ArrowLeft");
    await waitForDayAndTime(days.before, /^23:00$/);
  });

  it("goes past the ends with the keys on the slider: 1 minute with an arrow, 1 hour with Page Up", async () => {
    await openNoonMenu();
    await pauseAt(23 + 59 / 60);
    const days = await getDays();
    await page.focus("#menu-hour");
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
    await openNoonMenu();
    const spot = await page.$eval("#day-line", (slider) => {
      const box = slider.getBoundingClientRect();
      return { x: box.left + box.width / 4, y: box.top + box.height / 2 };
    });
    await page.mouse.click(spot.x, spot.y);
    assert.equal(await page.evaluate(() => document.activeElement.id), "menu-hour");
    await page.keyboard.press("Space");
    assert.equal(await page.getAttribute('[data-speed="0"]', "aria-pressed"), "true");
    await page.keyboard.press("h");
    assert.equal(await page.isVisible("#menu"), false);
  });
});

describe("a season in the address", () => {
  // The menu shows the date the sun follows, like after a click on a season button.
  it("moves the page date to the day of that season that the sun follows", async () => {
    await openNoonMenu();
    await page.goto(getServerUrl() + "?season=summer&hour=12");
    await openMenu();
    const getDays = () =>
      page.evaluate(async () => {
        const { getPageTime, toShownTime } = await import("/src/core/time.js");
        const { getSunDate } = await import("/src/world/sky/sun.js");
        const options = { day: "numeric", month: "long" };
        return {
          pageDay: toShownTime(getPageTime()).toLocaleDateString("en-GB", options),
          sunDay: toShownTime(getSunDate(getPageTime())).toLocaleDateString("en-GB", options),
        };
      });
    const { pageDay, sunDay } = await getDays();
    assert.equal(pageDay, sunDay);
    assert.ok((await page.textContent("#menu-date")).endsWith(` ${sunDay}`));
    // South of the equator, summer is in another month: the date follows the new place.
    await importInPage("/src/place/place.js", "module.place.latitude = -33.87;");
    // The page checks the date 5 times per second, and the climate of the new place can move its summer once more. A
    // slow runner may need longer.
    let south = await getDays();
    const isMoving = () => south.pageDay === pageDay || south.pageDay !== south.sunDay;
    for (let wait = 0; wait < 50 && isMoving(); wait += 1) {
      await page.waitForTimeout(100);
      south = await getDays();
    }
    assert.notEqual(south.sunDay, sunDay);
    assert.equal(south.pageDay, south.sunDay);
  });
});

describe("the tour", () => {
  it("lights the season of its scene in the menu, not the season of the date", async () => {
    await openNoonMenu();
    await page.goto(getServerUrl() + "?tour=fast&hour=12");
    await openMenu();
    // Waits until the tour shows another season than the date has, then checks the menu.
    const readSeasons = () =>
      page.evaluate(async () => {
        const { getSceneInView } = await import("/src/world/camera.js");
        const { SEASON_OF_SCENE, getSeason } = await import("/src/world/season.js");
        const { getPageTime } = await import("/src/core/time.js");
        const sceneInView = getSceneInView();
        return {
          seasonInView: sceneInView === null ? null : SEASON_OF_SCENE[sceneInView],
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
      "the tour did not leave the season of the date",
    );
    // The menu follows 5 times per second.
    await page.waitForFunction(
      (season) =>
        document.querySelector(`[data-season="${season}"]`).getAttribute("aria-pressed") === "true",
      seasons.seasonInView,
      { timeout: 3000 },
    );
  });
});

describe("the date in the menu", () => {
  it("is the date of the shown place, also when the visitor's own date is another", async () => {
    // 20:00 UTC is Wednesday 21:00 in Oslo and Thursday 05:00 in Tokyo.
    await openPage("?season=winter&hour=12", { timezoneId: "Europe/Oslo" });
    await openMenu();
    await waitForWinterDate();
    await page.evaluate(async () => {
      const time = await import("/src/core/time.js");
      time.setPageSpeed(0);
      time.setShownTimeZone("Asia/Tokyo");
      time.setPageTime(new Date("2026-11-18T20:00:00Z"));
    });
    await page.waitForFunction(
      () =>
        document.getElementById("menu-date").textContent === "Thu 19 November" &&
        document.getElementById("clock-text").textContent.startsWith("05:00"),
    );
  });
});

// The computer of the visitor stands in Shanghai, 6 or 7 hours ahead of Oslo. It has no paintings of its own, so the start city shows.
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

  it("is the hour of the start city on a first visit, on the globe and after G", async () => {
    await openPage("", { timezoneId: "Asia/Shanghai" });
    assert.ok((await page.textContent("#place-text")).startsWith(START_CITY.name));
    await waitForTimeOf(START_CITY.timeZone);
    await page.keyboard.press("g");
    await waitForTimeOf(START_CITY.timeZone);
  });

  it("is the hour of the start city again after a city and the way back", async () => {
    await openPage("?season=winter", { timezoneId: "Asia/Shanghai" });
    await importInPage(
      "/src/ui/city-search.js",
      `module.pickCity({ name: "Cairo", country: "Egypt", country_code: "EG", latitude: 30.06,
        longitude: 31.25, population: 9606916, timezone: "Africa/Cairo" })`,
    );
    await waitForTimeOf("Africa/Cairo");
    await page.click("#home-button");
    await waitForTimeOf(START_CITY.timeZone);
  });

  it("is the hour of the computer at the visitor's own place", async () => {
    await openPage("?season=winter", { timezoneId: "Asia/Shanghai" });
    await page.evaluate(() =>
      localStorage.setItem("digitalClockPlace", '{"latitude":31.22,"longitude":121.46}'),
    );
    await page.goto(getServerUrl());
    await waitForTimeOf("Asia/Shanghai");
  });
});

// Auto takes the style of the country of the visitor's time zone, and of the browser language when
// the zone has no country (see ui/visitor-format.js). So each test here gives its own time zone.
describe("the visitor's own style", () => {
  it("shows a US visitor 12-hour time, °F and mph", async () => {
    await openPage("?season=winter&hour=15.75&weather=snow&temperature=-3", {
      locale: "en-US",
      timezoneId: "America/New_York",
      viewport: { width: 390, height: 844 },
    });
    await openMenu();
    await page.waitForFunction(() => /M$/.test(document.getElementById("clock-text").textContent));
    assert.match(await page.textContent("#clock-text"), /^3:4\d:\d\d PM$/);
    assert.match(await page.textContent("#day-line .now"), /^3:4\d PM$/);
    // -3 °C is 26.6 °F.
    assert.match(await page.textContent("#weather-text"), /^Snow 27°F, wind \d+ mph$/);
  });

  it("shows a visitor from the UK 24-hour time, °C and mph", async () => {
    await openPage("?season=winter&hour=15.75&weather=snow&temperature=-3", {
      locale: "en-GB",
      timezoneId: "Europe/London",
    });
    await openMenu();
    assert.match(await page.textContent("#clock-text"), /^15:4\d:\d\d$/);
    assert.match(await page.textContent("#weather-text"), /^Snow -3°C, wind \d+ mph$/);
  });

  it("shows a visitor in Norway with an en-US browser 24-hour time, °C and km/h", async () => {
    await openPage("?season=winter&hour=15.75&weather=snow&temperature=-3", {
      locale: "en-US",
      timezoneId: "Europe/Oslo",
    });
    await openMenu();
    await page.waitForFunction(() => document.getElementById("weather-text").textContent !== "");
    assert.match(await page.textContent("#clock-text"), /^15:4\d:\d\d$/);
    assert.match(await page.textContent("#weather-text"), /^Snow -3°C, wind \d+ km\/h$/);
  });
});

describe("a place in another time zone", () => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1200, 700],
    [1440, 900],
  ]) {
    it(`says how far its clock is, on the screen and off the other words, at ${width} x ${height}`, async () => {
      await openPage("?land=flat", { viewport: { width, height }, timezoneId: "Europe/Oslo" });
      const getBoxes = () =>
        page.evaluate(() =>
          ["clock", "place", "weather-line", "sound-button"].map((id) => {
            const { left, top, right, bottom } = document
              .getElementById(id)
              .getBoundingClientRect();
            return { left, top, right, bottom };
          }),
        );
      const pick = (city) => importInPage("/src/ui/city-search.js", "module.pickCity(value)", city);
      const NEPAL = { name: "Kathmandu", country: "Nepal", latitude: 27.7, longitude: 85.32 };
      await pick({ ...NEPAL, timezone: "Europe/Oslo" });
      await page.waitForTimeout(600);
      assert.equal(await page.isVisible("#hours-ahead"), false);
      const before = await getBoxes();
      await pick({ ...NEPAL, timezone: "Asia/Kathmandu" });
      await page.waitForSelector("#hours-ahead");
      assert.match(await page.textContent("#hours-ahead"), /^[34]¾ hours ahead of you$/);
      const others = await getBoxes();
      assert.deepEqual(
        others.map(({ left, top }) => [left, top]),
        before.map(({ left, top }) => [left, top]),
      );
      const {
        x,
        y,
        width: noteWidth,
        height: noteHeight,
      } = await page.locator("#hours-ahead").boundingBox();
      assert.ok(x >= 0 && y >= 0 && x + noteWidth <= width && y + noteHeight <= height);
      for (const other of others) {
        const isApart =
          x >= other.right ||
          x + noteWidth <= other.left ||
          y >= other.bottom ||
          y + noteHeight <= other.top;
        assert.ok(isApart, JSON.stringify({ x, y, noteWidth, noteHeight, other }));
      }
    });
  }
});
