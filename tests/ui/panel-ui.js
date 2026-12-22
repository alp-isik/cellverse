// UI tests of the panel in a real Chrome: clicks and keys, and what the page shows after them.
// Run: npm run test:ui (Node's own test runner, Playwright and the Vite dev server, see
// tools/test-browser.js). Vitest does not run this file: jsdom cannot draw or lay out the page.

const { after, afterEach, before, beforeEach, describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { newTestPage, startTestServer, startChrome } = require("../../tools/test-browser.js");

let server;
let browser;
let page;

before(async () => {
  server = await startTestServer();
  browser = await startChrome();
});

// When Chrome does not start, before() stops halfway. Close only what started: a server left open
// keeps the run alive until a CI timeout stops it.
after(async () => {
  if (browser !== undefined) {
    await browser.close();
  }
  if (server !== undefined) {
    await server.close();
  }
});

// Each test starts with an empty browser storage, so no saved look or hidden panel is left over.
beforeEach(async () => {
  page = await newTestPage(browser, { viewport: { width: 1280, height: 720 } });
  await page.goto(server.url + "?season=winter&hour=12");
  await page.waitForSelector("#panel:not([hidden])");
  await waitForWinterDate();
});

// A page left open keeps drawing, and slows the tests after it.
afterEach(async () => {
  await page.context().close();
});

function getPickedMode() {
  return page.getAttribute("#look-modes button[aria-pressed=true]", "data-value");
}

function getPickedCell() {
  return page.getAttribute("#look-cells button[aria-pressed=true]", "data-value");
}

function getOpenTab() {
  return page.getAttribute('#panel [role="tab"][aria-selected="true"]', "id");
}

// The view tab lights when the view changes, also from outside the panel, within a few updates of it.
function waitForOpenTab(tabId) {
  return page.waitForFunction(
    (id) => document.querySelector('#panel [role="tab"][aria-selected="true"]').id === id,
    tabId,
    { timeout: 3000 },
  );
}

// When the climate of the place comes in, ?season=winter moves the date to the middle month of its
// winter (see followTestSeason in world-tab.js). The climate can come late on a slow machine, so a
// test that reads or sets the date waits for that move first, and for the status line, which shows the
// new date up to 0.2 seconds later.
function waitForWinterDate() {
  return page.evaluate(async () => {
    const { place } = await import("/src/place/place.js");
    const { getPlaceSeasons } = await import("/src/place/climate.js");
    const { getMiddleMonthOfSeason } = await import("/src/background/sky/sun.js");
    const { getPageTime, toShownTime } = await import("/src/core/time.js");
    const isDateMoved = () =>
      getPlaceSeasons(place.latitude, place.longitude) !== null &&
      toShownTime(getPageTime()).getMonth() === getMiddleMonthOfSeason("winter");
    const isDateInStatus = () => {
      const month = toShownTime(getPageTime()).toLocaleDateString("en-GB", { month: "short" });
      return document.getElementById("panel-date-time").textContent.includes(` ${month} `);
    };
    while (!isDateMoved() || !isDateInStatus()) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  });
}

// Opens the page in a new browser window with its own options, like a screen size or less motion.
async function openPage(address, contextOptions) {
  await page.context().close();
  page = await newTestPage(browser, { viewport: { width: 1280, height: 720 }, ...contextOptions });
  await page.goto(server.url + address);
}

// Loads a module of the app in the page. The dev server gives the same module the app uses.
function importInPage(file, callback, argument) {
  return page.evaluate(
    async ([modulePath, code, value]) => {
      const module = await import(modulePath);
      return new Function("module", "value", code)(module, value);
    },
    [file, callback, argument],
  );
}

// Turns a CSS color like "rgba(0, 0, 0, 0.78)" into [red, green, blue, alpha], 0 to 255 and 0 to 1.
function parseColor(cssColor) {
  const numbers = cssColor.match(/[\d.]+/g).map(Number);
  if (numbers.length === 3) {
    numbers.push(1);
  }
  return numbers;
}

// Puts a see-through color over a solid one. Both are [red, green, blue, alpha].
function putOver(top, bottom) {
  const alpha = top[3];
  return [0, 1, 2].map((i) => top[i] * alpha + bottom[i] * (1 - alpha)).concat(1);
}

// The relative luminance of a solid color, by the WCAG formula.
function getLuminance(color) {
  const [red, green, blue] = color.slice(0, 3).map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// The WCAG contrast ratio of two solid colors, from 1 to 21.
function getContrast(first, second) {
  const lighter = Math.max(getLuminance(first), getLuminance(second));
  const darker = Math.min(getLuminance(first), getLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

// The text color of an element and the backgrounds behind it, from the element up to the body. The
// body is left out: the scene is behind the panel, and the test puts the brightest sky there.
function getTextAndBackgrounds(selector) {
  return page.$$eval(selector, (elements) =>
    elements
      .filter(
        (element) =>
          element.checkVisibility() && element.textContent.trim() !== "" && !element.disabled,
      )
      .map((element) => {
        const backgrounds = [];
        for (let part = element; part !== document.body; part = part.parentElement) {
          backgrounds.push(getComputedStyle(part).backgroundColor);
        }
        return {
          text: element.textContent.trim(),
          color: getComputedStyle(element).color,
          backgrounds,
        };
      }),
  );
}

// The contrast of a text on its backgrounds, over a white sky: the worst case for light text.
function getContrastOverWhite({ color, backgrounds }) {
  let behind = [255, 255, 255, 1];
  for (const background of [...backgrounds].reverse()) {
    behind = putOver(parseColor(background), behind);
  }
  return getContrast(putOver(parseColor(color), behind), behind);
}

describe("the Mode tab", () => {
  it("keeps the picked cell size when the mode changes", async () => {
    await page.click("#tab-mode");
    await page.click('#look-modes button[data-value="ascii"]');
    await page.click('#look-cells button[data-value="3"]');
    await page.click('#look-modes button[data-value="braille"]');
    assert.equal(await getPickedMode(), "braille");
    assert.equal(await getPickedCell(), "3");
    await page.click('#look-modes button[data-value="pixel"]');
    assert.equal(await getPickedCell(), "3");
  });

  it("keeps the look after a reload", async () => {
    await page.click("#tab-mode");
    await page.click('#look-modes button[data-value="dots"]');
    await page.click('#look-cells button[data-value="2"]');
    await page.goto(server.url + "?season=winter&hour=12");
    assert.equal(await getPickedMode(), "dots");
    assert.equal(await getPickedCell(), "2");
  });

  it("shows the grid of the cell size under the rows", async () => {
    await page.click("#tab-mode");
    await page.click('#look-modes button[data-value="ascii"]');
    await page.click('#look-cells button[data-value="2"]');
    // The scene is 640 x 360 canvas pixels, so cell 2 gives 320 x 180 cells.
    assert.match(await page.textContent("#look-readout"), /^Grid 320 x 180 = 57 600 cells/);
  });
});

describe("the keys", () => {
  it("opens the Globe tab with G, the Scene tab with S, the Mode tab with M, the settings with O and About with I", async () => {
    assert.equal(await getOpenTab(), "tab-scene");
    const tabs = await page.$$eval('#panel [role="tab"]', (buttons) => buttons.map((b) => b.id));
    assert.deepEqual(tabs, ["tab-globe", "tab-scene", "tab-mode", "tab-settings"]);
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-mode");
    assert.equal(await page.isVisible('[data-weather="clear"]'), false);
    await page.keyboard.press("g");
    assert.equal(await getOpenTab(), "tab-globe");
    assert.equal(
      await importInPage("/src/background/globe/globe.js", "return module.isGlobeChosen()"),
      true,
    );
    await page.keyboard.press("o");
    assert.equal(await getOpenTab(), "tab-settings");
    assert.equal(await page.isVisible("#panel-keys"), true);
    assert.equal(await page.isVisible('[data-time-format="12h"]'), true);
    assert.equal(await page.isVisible("#about-credits"), false);
    // I opens the same tab with About: the credits in place of the settings.
    await page.keyboard.press("i");
    assert.equal(await getOpenTab(), "tab-settings");
    assert.equal(await page.getAttribute("#about-button", "aria-expanded"), "true");
    assert.equal(await page.isVisible("#about-credits"), true);
    assert.match(await page.textContent("#about-credits"), /Made by Alp Işık/);
    assert.equal(await page.isVisible("#panel-keys"), false);
    // O shows the settings again.
    await page.keyboard.press("o");
    assert.equal(await page.getAttribute("#about-button", "aria-expanded"), "false");
    assert.equal(await page.isVisible("#about-credits"), false);
    assert.equal(await page.isVisible("#panel-keys"), true);
    // M, O and I do not change the view.
    assert.equal(
      await importInPage("/src/background/globe/globe.js", "return module.isGlobeChosen()"),
      true,
    );
    await page.keyboard.press("s");
    assert.equal(await getOpenTab(), "tab-scene");
    assert.equal(
      await importInPage("/src/background/globe/globe.js", "return module.isGlobeChosen()"),
      false,
    );
    assert.equal(await page.isVisible('[data-weather="clear"]'), true);
    assert.equal(await page.isVisible('[data-tour="slow"]'), true);
    // G on the globe goes back to the scene, from any tab.
    await page.keyboard.press("g");
    await page.keyboard.press("m");
    await page.keyboard.press("g");
    assert.equal(await getOpenTab(), "tab-scene");
  });

  it("moves 1 hour with Left and Right on the globe, and does nothing with Up and Down there", async () => {
    await page.keyboard.press("Space");
    await page.keyboard.press("g");
    const getPickedWeather = () =>
      page.getAttribute("[data-weather][aria-pressed=true]", "data-weather");
    await page.keyboard.press("ArrowDown");
    assert.equal(await getPickedWeather(), "");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.getElementById("panel-hour").getAttribute("aria-valuetext").startsWith("13:"),
      null,
      { timeout: 3000 },
    );
  });

  it("does nothing with the keys of the seasons and the tour on the globe", async () => {
    await page.keyboard.press("g");
    const seasonBefore = await importInPage(
      "/src/core/test-values.js",
      'return module.getTestValue("season")',
    );
    await page.keyboard.press("2");
    await page.keyboard.press("t");
    assert.equal(
      await importInPage("/src/core/test-values.js", 'return module.getTestValue("season")'),
      seasonBefore,
    );
    assert.equal(await page.getAttribute('[data-tour=""]', "aria-pressed"), "true");
  });

  it("puts the settings tab on its own at the right end of the tab row", async () => {
    const { settingsLeft, settingsRight, modeRight, panelRight } = await page.evaluate(() => ({
      settingsLeft: document.getElementById("tab-settings").getBoundingClientRect().left,
      settingsRight: document.getElementById("tab-settings").getBoundingClientRect().right,
      modeRight: document.getElementById("tab-mode").getBoundingClientRect().right,
      panelRight: document.getElementById("panel").getBoundingClientRect().right,
    }));
    assert.ok(
      panelRight - settingsRight < 20,
      `the settings tab ends at ${settingsRight}, the panel at ${panelRight}`,
    );
    assert.ok(settingsLeft - modeRight > 200, "the settings tab stands next to the Mode tab");
  });

  it("steps the weather of the Sky row with Up and Down in the Scene tab, and the hour stays", async () => {
    const getPickedWeather = () =>
      page.getAttribute("[data-weather][aria-pressed=true]", "data-weather");
    const hourBefore = await page.getAttribute("#panel-hour", "aria-valuetext");
    assert.equal(await getPickedWeather(), "");
    await page.keyboard.press("ArrowDown");
    assert.equal(await getPickedWeather(), "clear");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    // Around at the start: the last weather button the place has.
    const lastWeather = await page.$$eval("[data-weather]:not([hidden])", (buttons) =>
      buttons.at(-1).getAttribute("data-weather"),
    );
    assert.equal(await getPickedWeather(), lastWeather);
    assert.equal(await page.getAttribute("#panel-hour", "aria-valuetext"), hourBefore);
  });

  it("does nothing with the arrow keys in the settings tab, with About closed or open", async () => {
    const getPicked = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("#panel [aria-pressed=true]")].map(
          (button) => button.outerHTML,
        ),
      );
    const before = await getPicked();
    const hourBefore = await page.getAttribute("#panel-hour", "aria-valuetext");
    for (const tabKey of ["o", "i"]) {
      await page.keyboard.press(tabKey);
      for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
        await page.keyboard.press(key);
      }
    }
    assert.deepEqual(await getPicked(), before);
    assert.equal(await page.getAttribute("#panel-hour", "aria-valuetext"), hourBefore);
  });

  it("steps the cell size with Left and Right in the Mode tab, and the mode with Up and Down", async () => {
    await page.keyboard.press("m");
    await page.click('#look-cells button[data-value="2"]');
    await page.keyboard.press("ArrowRight");
    assert.equal(await getPickedCell(), "3");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await getPickedCell(), "1");
    // The modes in order: Pixel, Mosaic, ASCII, ...
    await page.keyboard.press("ArrowDown");
    assert.equal(await getPickedMode(), "mosaic");
    await page.keyboard.press("ArrowUp");
    assert.equal(await getPickedMode(), "pixel");
  });

  it("moves the hour with Right in the Scene tab, and leaves the cell size alone", async () => {
    const statusBefore = await page.textContent("#panel-status");
    assert.match(statusBefore, /12:\d\d/);
    await page.keyboard.press("ArrowRight");
    // The status line shows the new time at the next frame.
    await page.waitForFunction(
      () => /13:\d\d/.test(document.getElementById("panel-status").textContent),
      null,
      {
        timeout: 3000,
      },
    );
    await page.keyboard.press("m");
    assert.equal(await getPickedCell(), "1");
  });

  it("opens the hidden panel with M", async () => {
    await page.keyboard.press("h");
    assert.equal(await page.isHidden("#panel"), true);
    await page.keyboard.press("m");
    assert.equal(await page.isVisible("#panel"), true);
    assert.equal(await getOpenTab(), "tab-mode");
  });
});

describe("the Globe and Scene tabs", () => {
  function isGlobeChosen() {
    return importInPage("/src/background/globe/globe.js", "return module.isGlobeChosen()");
  }

  it("switch the view with a click, and the other tabs do not", async () => {
    await page.click("#tab-globe");
    assert.equal(await isGlobeChosen(), true);
    assert.equal(await getOpenTab(), "tab-globe");
    await page.click("#tab-mode");
    await page.click("#tab-settings");
    assert.equal(await isGlobeChosen(), true);
    await page.click("#tab-scene");
    assert.equal(await isGlobeChosen(), false);
    assert.equal(await getOpenTab(), "tab-scene");
  });

  it("light the Globe tab with ?globe in the address", async () => {
    await openPage("?season=winter&hour=12&globe");
    await page.waitForSelector("#panel:not([hidden])");
    assert.equal(await getOpenTab(), "tab-globe");
  });

  it("light the Scene tab when the view changes outside the panel", async () => {
    await page.keyboard.press("g");
    assert.equal(await getOpenTab(), "tab-globe");
    await importInPage("/src/background/globe/globe.js", "module.setGlobeShown(false)");
    await waitForOpenTab("tab-scene");
    // With Mode open, Mode stays open.
    await page.keyboard.press("m");
    await importInPage("/src/background/globe/globe.js", "module.setGlobeShown(true)");
    await page.waitForTimeout(500);
    assert.equal(await getOpenTab(), "tab-mode");
  });

  it("hide the seasons, the Tour and the Sky on the globe, and Now stands first", async () => {
    const getShown = () =>
      Promise.all(
        ['[data-season="winter"]', '[data-tour="slow"]', '[data-weather=""]', "#panel-now"].map(
          (selector) => page.isVisible(selector),
        ),
      );
    assert.deepEqual(await getShown(), [true, true, true, true]);
    await page.click("#tab-globe");
    assert.deepEqual(await getShown(), [false, false, false, true]);
    const firstRow = await page.$$eval(".panel-first-row > *", (parts) =>
      parts
        .filter((part) => part.checkVisibility({ visibilityProperty: true }))
        .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
        .map((part) => part.id || part.getAttribute("aria-label") || part.className),
    );
    assert.equal(firstRow[0], "panel-now");
  });

  it("end the tour when the globe opens", async () => {
    await page.keyboard.press("t");
    assert.equal(await page.getAttribute('[data-tour="slow"]', "aria-pressed"), "true");
    await page.click("#tab-globe");
    assert.equal(await page.getAttribute('[data-tour=""]', "aria-pressed"), "true");
  });

  it("keep the panel the same height in every tab, also with About open, so the tab row does not jump", async () => {
    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 1280, height: 720 },
      { width: 900, height: 700 },
      { width: 390, height: 844 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(viewport);
      const places = [];
      // The About button opens and closes the credits in the settings tab.
      for (const button of [
        "#tab-globe",
        "#tab-scene",
        "#tab-mode",
        "#tab-settings",
        "#about-button",
        "#about-button",
        "#tab-globe",
      ]) {
        await page.click(button);
        // On a small phone the panel scrolls, and a click on About, low in the panel, scrolls it
        // into view. The scroll is added back, so only a change of the height counts.
        places.push(
          await page.evaluate(() => ({
            tabTop:
              document.getElementById("tab-scene").getBoundingClientRect().top +
              document.getElementById("panel").scrollTop,
            boxHeight: document.querySelector(".panel-box").getBoundingClientRect().height,
          })),
        );
      }
      const texts = places.map((place) => `${place.tabTop} ${place.boxHeight}`);
      assert.equal(new Set(texts).size, 1, `${viewport.width} wide: ${texts.join(", ")}`);
    }
  });
});

describe("on a phone", () => {
  for (const [name, viewport] of [
    ["upright", { width: 390, height: 844 }],
    ["on its side", { width: 844, height: 390 }],
    // A small phone: the panel is taller than the room under the clock, so it scrolls.
    ["small, upright", { width: 320, height: 568 }],
    ["small, on its side", { width: 568, height: 320 }],
  ]) {
    it(`starts with only the Panel button, and the open panel leaves the clock free (${name})`, async () => {
      await page.setViewportSize(viewport);
      await page.reload();
      await page.waitForSelector("#panel-show:not([hidden])");
      assert.equal(await page.isHidden("#panel"), true);
      await page.click("#panel-show");
      // The weather line hangs under the clock and shows only when the weather has come in, so take
      // the lowest part that shows.
      const { clockBottom, panelTop } = await page.evaluate(() => ({
        clockBottom: Math.max(
          ...[...document.querySelectorAll("#clock-container > *, #weather-widget")].map(
            (part) => part.getBoundingClientRect().bottom,
          ),
        ),
        panelTop: document.getElementById("panel").getBoundingClientRect().top,
      }));
      // The place name must take clicks: nothing, like the rotate hint, may lie on it.
      const isPlaceFree = await page.evaluate(() => {
        const place = document.getElementById("place");
        const box = place.getBoundingClientRect();
        return place.contains(
          document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
        );
      });
      assert.equal(isPlaceFree, true, "something lies on the place name");
      assert.ok(
        clockBottom <= panelTop,
        `the clock ends at ${clockBottom}, the panel starts at ${panelTop}`,
      );
    });

    it(`keeps each row name on the left of its buttons (${name})`, async () => {
      await page.setViewportSize(viewport);
      await page.reload();
      await page.click("#panel-show");
      for (const tab of ["#tab-globe", "#tab-scene", "#tab-mode", "#tab-settings"]) {
        await page.click(tab);
        const misplaced = await page.evaluate(() =>
          [...document.querySelectorAll(".panel-rows:not([hidden]) .panel-label")]
            .filter((label) => {
              const name = label.getBoundingClientRect();
              const group = label.nextElementSibling.getBoundingClientRect();
              const isBeside = name.right <= group.left;
              const isInLine = name.top >= group.top && name.bottom <= group.bottom;
              if (isBeside && isInLine) {
                return false;
              }
              return true;
            })
            .map((label) => label.textContent),
        );
        assert.deepEqual(misplaced, [], `${tab}: these names are not beside their buttons`);
      }
    });
  }
});

describe("the weather line", () => {
  it("takes no room under the clock while the weather is not known", async () => {
    await page.route(/api\.open-meteo\.com\/v1\/forecast/, (route) => route.abort());
    await page.goto(server.url + "?season=winter&hour=12&panel=off");
    // The place name and the clock are in the middle of their area, with no empty line under them.
    const { partsMiddle, areaMiddle } = await page.evaluate(() => {
      const area = document.getElementById("clock-container").getBoundingClientRect();
      const top = document.getElementById("place-area").getBoundingClientRect().top;
      const bottom = document.getElementById("clock").getBoundingClientRect().bottom;
      return { partsMiddle: (top + bottom) / 2, areaMiddle: area.top + area.height / 2 };
    });
    assert.equal(await page.isHidden("#weather-widget"), true);
    assert.ok(
      Math.abs(partsMiddle - areaMiddle) < 1,
      `the parts are centered at ${partsMiddle}, not ${areaMiddle}`,
    );
  });

  it("keeps the clock in place when the weather comes in", async () => {
    const getClockTop = () =>
      page.evaluate(() => document.getElementById("clock-pixels").getBoundingClientRect().top);
    await page.route(/api\.open-meteo\.com\/v1\/forecast/, (route) => route.abort());
    await page.goto(server.url + "?season=winter&hour=12&panel=off");
    const topWithoutWeather = await getClockTop();
    for (const weather of ["fog", "clear"]) {
      await page.goto(server.url + `?season=winter&hour=12&panel=off&weather=${weather}`);
      await page.waitForFunction(() => !document.getElementById("weather-widget").hidden);
      assert.equal(
        await getClockTop(),
        topWithoutWeather,
        `the clock moved with the ${weather} line`,
      );
    }
  });
});

describe("a season in the address", () => {
  // The panel shows the date the sun follows, like after a click on a season button.
  it("moves the page date to the day of that season that the sun follows", async () => {
    await page.goto(server.url + "?season=summer&hour=12");
    const getDays = () =>
      page.evaluate(async () => {
        const { getPageTime, toShownTime } = await import("/src/core/time.js");
        const { getSunDate } = await import("/src/background/sky/sun.js");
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
    await page.goto(server.url + "?tour=fast&hour=12");
    // Waits until the camera shows another season than the date has, then checks the status line.
    const readSeasons = () =>
      page.evaluate(async () => {
        const { getSceneInView } = await import("/src/background/world/camera.js");
        const { SCENES } = await import("/src/background/world/scenes.js");
        const { getSeason } = await import("/src/background/world/season.js");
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

describe("less motion (prefers-reduced-motion)", () => {
  // Rain, people and the clock still move: the scene is a living clock. Only the camera stands still.
  it("does not start a tour from the address, and the tour the visitor starts jumps from scene to scene", async () => {
    await openPage("?tour=slow&hour=12", { reducedMotion: "reduce" });
    await page.waitForSelector("#panel:not([hidden])");
    assert.equal(await page.getAttribute('[data-tour="paused"]', "aria-pressed"), "true");
    await page.click('[data-tour="slow"]');
    const positions = [];
    for (let sample = 0; sample < 10; sample += 1) {
      positions.push(
        await importInPage("/src/background/world/camera.js", "return module.camera.position;"),
      );
      await page.waitForTimeout(100);
    }
    assert.deepEqual(
      positions.filter((position) => !Number.isInteger(position)),
      [],
      "the camera glided",
    );
  });
});

describe("the place name", () => {
  it("is easy to read on a bright sky: a dark outline around every lit pixel", async () => {
    const pixels = await page.evaluate(() => {
      const canvas = document.getElementById("place-pixels");
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      return { width: canvas.width, height: canvas.height, data: Array.from(data) };
    });
    const getPixel = (x, y) => {
      if (x < 0 || y < 0 || x >= pixels.width || y >= pixels.height) {
        return [0, 0, 0, 0];
      }
      const start = (y * pixels.width + x) * 4;
      return pixels.data.slice(start, start + 4);
    };
    const isLit = (pixel) => pixel[0] > 200 && pixel[3] === 255;
    let weakEdges = 0;
    let litPixels = 0;
    for (let y = 0; y < pixels.height; y += 1) {
      for (let x = 0; x < pixels.width; x += 1) {
        if (!isLit(getPixel(x, y))) {
          continue;
        }
        litPixels += 1;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const next = getPixel(x + dx, y + dy);
          if (isLit(next)) {
            continue;
          }
          // The pixel next to the text, over a white sky, against the white text.
          const edge = putOver([next[0], next[1], next[2], next[3] / 255], [255, 255, 255, 1]);
          if (getContrast(edge, [255, 255, 255, 1]) < 4.5) {
            weakEdges += 1;
          }
        }
      }
    }
    assert.ok(litPixels > 0, "no text drawn");
    assert.equal(weakEdges, 0, "edges of the text with too little contrast on a white sky");
  });

  it("gives the whole of a long name in the tooltip", async () => {
    const longName = "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, United Kingdom";
    await importInPage("/src/place/place.js", "module.place.name = value;", longName);
    await page.waitForFunction(
      (name) => document.getElementById("place").title.includes(name),
      longName,
    );
  });
});

describe("the scene", () => {
  it("has a text for a screen reader with the place and the season", async () => {
    await page.waitForFunction(
      () => document.getElementById("background").getAttribute("aria-label") !== null,
    );
    assert.equal(await page.getAttribute("#background", "role"), "img");
    const label = await page.getAttribute("#background", "aria-label");
    assert.match(label, /winter/);
    assert.match(label, /Norway/);
    assert.equal(await page.getAttribute("#cells", "aria-hidden"), "true");
  });
});

describe("the Globe view", () => {
  // The lit view tab of the panel: "globe" or "scene".
  async function getPickedView() {
    return (await getOpenTab()).replace("tab-", "");
  }

  function waitForLabel(pattern) {
    return page.waitForFunction(
      (source) =>
        new RegExp(source).test(document.getElementById("background").getAttribute("aria-label")),
      pattern.source,
      { timeout: 3000 },
    );
  }

  function getAddress() {
    return page.evaluate(() => location.search);
  }

  // The picture on the canvas, once it has stopped changing.
  async function getStillPicture() {
    let before = null;
    for (let tries = 0; tries < 20; tries++) {
      const picture = await page.evaluate(() => document.getElementById("background").toDataURL());
      if (picture === before) {
        return picture;
      }
      before = picture;
      await page.waitForTimeout(250);
    }
    throw new Error("The globe did not stop changing.");
  }

  async function dragFrom(x, y) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 120, y + 30, { steps: 5 });
    await page.mouse.up();
  }

  it("shows the Earth with G, and the scene again with the Scene tab", async () => {
    await page.keyboard.press("g");
    assert.equal(await getPickedView(), "globe");
    assert.match(await getAddress(), /[?&]globe/);
    await waitForLabel(/^The Earth from space, with a dot on /);

    await page.click("#tab-scene");
    assert.equal(await getPickedView(), "scene");
    assert.doesNotMatch(await getAddress(), /[?&]globe/);
    await waitForLabel(/^A pixel-art scene of /);
  });

  it("stays after a reload", async () => {
    await page.click("#tab-globe");
    await page.reload();
    await page.waitForSelector("#panel:not([hidden])");
    assert.equal(await getPickedView(), "globe");
    await waitForLabel(/^The Earth from space/);
  });

  it("turns with a drag on the Earth, but not with a drag on the panel or the card", async () => {
    // Less motion: no spin after the drag and no turn by itself, so only the drag changes the picture.
    await openPage("?season=winter&hour=12", { reducedMotion: "reduce" });
    await page.waitForSelector("#panel:not([hidden])");
    // A paused clock, so only the drag can change the picture.
    await page.keyboard.press("Space");
    await page.keyboard.press("g");
    // The world map loads after the page. Without it, the globe has no land yet.
    await importInPage("/src/background/globe/world-map.js", "return module.waitForWorldMap()");
    const start = await getStillPicture();

    // The status line: no button, so only the panel rule keeps the drag off the globe.
    const status = await page.locator("#panel-status").boundingBox();
    await dragFrom(status.x + 10, status.y + status.height / 2);
    assert.equal(await getStillPicture(), start);

    // The place card is a box of its own.
    const card = await page.locator("#clock-container").boundingBox();
    await dragFrom(card.x + 4, card.y + card.height / 2);
    assert.equal(await getStillPicture(), start);

    // The middle of the window is on the Earth.
    await dragFrom(640, 300);
    assert.notEqual(await getStillPicture(), start);
  });

  it("turns with Shift and an arrow key, and the hour stays", async () => {
    await openPage("?season=winter&hour=12", { reducedMotion: "reduce" });
    await page.waitForSelector("#panel:not([hidden])");
    // A paused clock, so only the key can change the picture.
    await page.keyboard.press("Space");
    await page.keyboard.press("g");
    await importInPage("/src/background/globe/world-map.js", "return module.waitForWorldMap()");
    const start = await getStillPicture();
    const hourBefore = await page.getAttribute("#panel-hour", "aria-valuetext");
    await page.keyboard.press("Shift+ArrowRight");
    assert.notEqual(await getStillPicture(), start);
    assert.equal(await page.getAttribute("#panel-hour", "aria-valuetext"), hourBefore);
    // Without Shift, the arrow still moves the hour.
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.getElementById("panel-hour").getAttribute("aria-valuetext").startsWith("13:"),
      null,
      { timeout: 3000 },
    );
  });

  // The box of the place card.
  function getCard() {
    return page.evaluate(() => {
      const box = document.getElementById("clock-container").getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    });
  }

  it("moves the clock into the place card in the top right corner, and back in the scene", async () => {
    await page.keyboard.press("g");
    await waitForLabel(/^The Earth from space/);
    const card = await getCard();
    assert.ok(card.right >= 1280 - 40, `the card ends at ${card.right}`);
    assert.ok(card.top <= 40, `the card starts at ${card.top}`);
    assert.ok(card.left > 640, `the card starts at x ${card.left}, in the middle`);

    await page.keyboard.press("g");
    await waitForLabel(/^A pixel-art scene of /);
    const scene = await getCard();
    // In the scene the clock stands in the middle again.
    assert.ok(Math.abs((scene.left + scene.right) / 2 - 640) < 2);
  });

  // The place row above the clock, in the scene or in the card: the buttons and icons that show, in
  // their order, the place name, and the house button with its name for a screen reader, its title,
  // whether it marks the current location, and its background.
  function getPlaceRow() {
    return page.evaluate(() => {
      const house = document.getElementById("place-home");
      return {
        parts: [...document.querySelectorAll("#place-row button, #place-row canvas")]
          .filter((part) => part.checkVisibility())
          .map((part) => part.id),
        placeName: document.getElementById("place-text").textContent,
        house: {
          name: house.querySelector(".visually-hidden").textContent,
          title: house.title,
          current: house.getAttribute("aria-current"),
          background: getComputedStyle(house).backgroundColor,
        },
      };
    });
  }

  // The parts of the place row, the same in the scene and in the card, on every place.
  const PLACE_ROW_PARTS = [
    "place",
    "place-pixels",
    "place-search-icon",
    "place-home",
    "place-home-icon",
  ];
  // The house on another place: its normal look, with no background.
  const GO_HOME = {
    name: "Go to my location",
    title: "Go to my location",
    current: null,
    background: "rgba(0, 0, 0, 0)",
  };
  // The house at home: lit like a picked panel button.
  const YOU_ARE_HERE = {
    name: "You are here",
    title: "You are here",
    current: "location",
    background: "rgb(255, 255, 255)",
  };

  // The middle of the place row from the left, and the top of the clock, in CSS pixels.
  function getRowMiddleAndClockTop() {
    return page.evaluate(() => {
      const row = document.getElementById("place-row").getBoundingClientRect();
      const clock = document.getElementById("clock-pixels").getBoundingClientRect();
      return { rowMiddle: (row.left + row.right) / 2, clockTop: clock.top };
    });
  }

  // Searches Tokyo with the city search and shows it. The geocoding API knows only Tokyo, so the name
  // lookup of the own place after the way home finds nothing and keeps its name.
  async function searchTokyo() {
    const tokyo = { name: "Tokyo", country: "Japan", latitude: 35.69, longitude: 139.69 };
    await page.route(/geocoding-api\.open-meteo\.com/, (route) => {
      const results = route.request().url().includes("Tokyo")
        ? [{ ...tokyo, timezone: "Asia/Tokyo" }]
        : [];
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ results }) });
    });
    await page.click("#place");
    await page.keyboard.type("Tokyo");
    await page.waitForSelector("#city-choices [role=option]");
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => document.getElementById("place-home").title !== "You are here",
    );
    // The mouse leaves the house, so it shows no hover box.
    await page.mouse.move(0, 0);
  }

  // A visitor whose browser gave the location of Bergen, on the scene.
  async function openAtHome() {
    await page.route(/bigdatacloud/, (route) =>
      route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ city: "Bergen", countryName: "Norway", countryCode: "NO" }),
      }),
    );
    await page.evaluate(() =>
      localStorage.setItem("digitalClockPlace", '{"latitude":60.39,"longitude":5.32}'),
    );
    await page.reload();
    await waitForLabel(/^A pixel-art scene of /);
    await page.waitForFunction(
      () => document.getElementById("place-text").textContent === "Bergen, Norway",
    );
  }

  it("shows the house after the place name in the scene, lit with You are here at home", async () => {
    await openAtHome();
    const home = await getPlaceRow();
    assert.deepEqual(home, {
      parts: PLACE_ROW_PARTS,
      placeName: "Bergen, Norway",
      house: YOU_ARE_HERE,
    });
    const homeSpots = await getRowMiddleAndClockTop();
    // A click at home does nothing.
    await page.click("#place-home");
    await page.mouse.move(0, 0);
    assert.deepEqual(await getPlaceRow(), home);

    // On a searched city the house goes home, and the row and the clock stay on their spots.
    await searchTokyo();
    assert.deepEqual(await getPlaceRow(), {
      parts: PLACE_ROW_PARTS,
      placeName: "Tokyo, Japan",
      house: GO_HOME,
    });
    const citySpots = await getRowMiddleAndClockTop();
    assert.ok(
      Math.abs(citySpots.rowMiddle - homeSpots.rowMiddle) <= 0.5,
      JSON.stringify(citySpots),
    );
    assert.equal(citySpots.clockTop, homeSpots.clockTop);
    await page.click("#place-home");
    await page.waitForFunction(
      () => document.getElementById("place-home").title === "You are here",
    );
    assert.equal(await page.textContent("#place-text"), "Bergen, Norway");
  });

  it("shows the same place row in the card as in the scene, at home and on a searched city", async () => {
    await openAtHome();
    await page.mouse.move(0, 0);
    const sceneHome = await getPlaceRow();
    await page.keyboard.press("g");
    await waitForLabel(/^The Earth from space/);
    assert.deepEqual(await getPlaceRow(), sceneHome);
    // A click at home does nothing: the page stays on the globe, on the same place.
    await page.click("#place-home");
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    assert.equal(
      await page.evaluate(() => document.documentElement.classList.contains("globe-shown")),
      true,
    );
    assert.deepEqual(await getPlaceRow(), sceneHome);

    await searchTokyo();
    const cardCity = await getPlaceRow();
    assert.equal(cardCity.placeName, "Tokyo, Japan");
    assert.deepEqual(cardCity.house, GO_HOME);
    // The focus is on the place name after the search, where G is not a key, so the tab switches.
    await page.click("#tab-scene");
    await page.mouse.move(0, 0);
    await waitForLabel(/^A pixel-art scene of /);
    assert.deepEqual(await getPlaceRow(), cardCity);
  });

  it("says Go to my location on the start place of a first visit, in the card", async () => {
    await openPage("?season=winter&hour=12&globe");
    await waitForLabel(/^The Earth from space/);
    assert.deepEqual(await getPlaceRow(), {
      parts: PLACE_ROW_PARTS,
      placeName: "Oslo, Norway",
      house: GO_HOME,
    });
  });

  it("keeps the card at the top on a phone, above the open panel", async () => {
    await openPage("?season=winter&hour=12&globe", { viewport: { width: 390, height: 844 } });
    await page.click("#panel-show");
    const card = await getCard();
    const panelTop = await page.$eval("#panel", (panel) => panel.getBoundingClientRect().top);
    assert.ok(card.top <= 40, `the card starts at ${card.top}`);
    assert.ok(card.bottom <= panelTop, `the card ends at ${card.bottom}, the panel at ${panelTop}`);
    assert.ok(card.left >= 0 && card.right <= 390, `the card is ${card.left} to ${card.right}`);
  });

  // The middle of each line of the card, from left to right in CSS pixels, and the box of the card.
  function getCardLines() {
    return page.evaluate(() => {
      const getMiddle = (id) => {
        const box = document.getElementById(id).getBoundingClientRect();
        return (box.left + box.right) / 2;
      };
      const card = document.getElementById("clock-container").getBoundingClientRect();
      return {
        placeRow: getMiddle("place-row"),
        time: getMiddle("clock-pixels"),
        weather: getMiddle("weather-widget"),
        card: { left: card.left, right: card.right, top: card.top, bottom: card.bottom },
      };
    });
  }

  it("centers every line of the card, and keeps the card on a narrow phone", async () => {
    for (const viewport of [
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
      { width: 320, height: 568 },
    ]) {
      // The longest weather words, so the weather line is the widest line.
      await openPage("?season=winter&hour=12&globe&weather=cloudy&temperature=-10", { viewport });
      await page.waitForSelector("#weather-widget:not([hidden])");
      const lines = await getCardLines();
      const where = `${viewport.width} wide: ${JSON.stringify(lines)}`;
      for (const middle of [lines.time, lines.weather]) {
        assert.ok(Math.abs(middle - lines.placeRow) <= 1, where);
      }
      assert.ok(lines.card.left >= 0 && lines.card.right <= viewport.width, where);
      assert.ok(lines.card.top >= 0 && lines.card.bottom <= viewport.height, where);
    }
  });

  // The middle of the capitals of each canvas in the place row of the card, from the top in CSS
  // pixels. An icon is as high as a capital, with 1 pixel of outline above and below. A text canvas
  // also has the rows of its accents above and its descenders below (see pixel-font.js).
  function getPlaceRowMiddles() {
    return page.evaluate(() => {
      const middles = {};
      for (const id of ["place-pixels", "place-search-icon", "place-home-icon"]) {
        const canvas = document.getElementById(id);
        if (!canvas.checkVisibility()) {
          continue;
        }
        const box = canvas.getBoundingClientRect();
        const pixel = box.height / canvas.height;
        const rowsAbove = Number(canvas.style.getPropertyValue("--rows-above-capitals"));
        middles[id] = box.top + (1 + rowsAbove + 3.5) * pixel;
      }
      return middles;
    });
  }

  it("lines up the icons of the place row with the capitals of the name", async () => {
    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 390, height: 844 },
    ]) {
      // Another place: the name, the search icon and the house button. The own place has the same row.
      await openPage("?season=winter&hour=12&globe", { viewport });
      await waitForLabel(/^The Earth from space/);
      const other = await getPlaceRowMiddles();
      // The visitor's own place, with an accent above a capital, and the lit house.
      await page.route(/bigdatacloud/, (route) =>
        route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ city: "\u00c5s", countryName: "Norway", countryCode: "NO" }),
        }),
      );
      await page.evaluate(() =>
        localStorage.setItem("digitalClockPlace", '{"latitude":59.66,"longitude":10.79}'),
      );
      await page.reload();
      await page.waitForFunction(
        () => document.getElementById("place-text").textContent === "\u00c5s, Norway",
      );
      const own = await getPlaceRowMiddles();
      assert.deepEqual(Object.keys(other), [
        "place-pixels",
        "place-search-icon",
        "place-home-icon",
      ]);
      assert.deepEqual(Object.keys(own), Object.keys(other));
      for (const middles of [other, own]) {
        for (const middle of Object.values(middles)) {
          const where = `${viewport.width} wide: ${JSON.stringify(middles)}`;
          assert.ok(Math.abs(middle - middles["place-pixels"]) <= 0.5, where);
        }
      }
      // The accent of "Ås" does not move the row: the capitals are as high in both cards.
      assert.ok(Math.abs(own["place-pixels"] - other["place-pixels"]) <= 0.5);
    }
  });

  // The room in the box of the place-name button and of the house button, in fine pixels: from each
  // edge of the box to the ink of the name, the magnifier and the house. The ink is the white pixels
  // of each canvas, without the dark outline, so a margin that is off shows here. The first letter
  // stands for the name: a capital with no accent and no descender.
  function getPlaceBoxRooms() {
    return page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.width = "var(--fine-pixel)";
      document.body.append(probe);
      const finePixel = probe.getBoundingClientRect().width;
      probe.remove();

      // The box of the ink of a canvas, on the page. The ink of the first letter ends at the first
      // column with no ink.
      function getInk(canvasId, firstLetterOnly) {
        const canvas = document.getElementById(canvasId);
        const box = canvas.getBoundingClientRect();
        const pixel = box.width / canvas.width;
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        const isInk = (x, y) => {
          const start = (y * canvas.width + x) * 4;
          return data[start] > 200 && data[start + 3] === 255;
        };
        const columns = [...Array(canvas.width).keys()];
        const rows = [...Array(canvas.height).keys()];
        const hasInk = (x) => rows.some((y) => isInk(x, y));
        const left = columns.findIndex(hasInk);
        const right = firstLetterOnly
          ? columns.findIndex((x) => x > left && !hasInk(x))
          : columns.findLastIndex(hasInk) + 1;
        const inkRows = rows.filter((y) => columns.slice(left, right).some((x) => isInk(x, y)));
        return {
          left: box.left + left * pixel,
          right: box.left + right * pixel,
          top: box.top + inkRows[0] * pixel,
          bottom: box.top + (inkRows.at(-1) + 1) * pixel,
        };
      }

      function getRooms(buttonId, ink) {
        const box = document.getElementById(buttonId).getBoundingClientRect();
        return {
          left: (ink.left - box.left) / finePixel,
          right: (box.right - ink.right) / finePixel,
          above: (ink.top - box.top) / finePixel,
          below: (box.bottom - ink.bottom) / finePixel,
        };
      }

      // The name and the magnifier share a box: the name is at its left edge, the magnifier at its
      // right edge.
      const name = getRooms("place", getInk("place-pixels", true));
      const magnifier = getRooms("place", getInk("place-search-icon", false));
      return {
        name: { left: name.left, above: name.above, below: name.below },
        magnifier: { right: magnifier.right, above: magnifier.above, below: magnifier.below },
        house: getRooms("place-home", getInk("place-home-icon", false)),
      };
    });
  }

  it("leaves 3 fine pixels of room around the name, the magnifier and the house in their boxes", async () => {
    // A fine pixel is 3 CSS pixels at 1920 x 1080. At 1366 x 768 it is 2.134, and the browser rounds
    // each box to 1/64 of a CSS pixel, so the room is a little off 3.
    const wrongRooms = [];
    for (const { viewport, tolerance } of [
      { viewport: { width: 1920, height: 1080 }, tolerance: 0.001 },
      { viewport: { width: 1366, height: 768 }, tolerance: 0.05 },
    ]) {
      for (const view of ["scene", "globe"]) {
        await openPage("?season=winter&hour=12" + (view === "globe" ? "&globe" : ""), { viewport });
        await waitForLabel(view === "globe" ? /^The Earth from space/ : /^A pixel-art scene of /);
        const rooms = await getPlaceBoxRooms();
        for (const [part, sides] of Object.entries(rooms)) {
          for (const [side, room] of Object.entries(sides)) {
            if (Math.abs(room - 3) > tolerance) {
              wrongRooms.push(`${view}, ${viewport.width} wide, the ${part}, ${side}: ${room}`);
            }
          }
        }
      }
    }
    assert.deepEqual(wrongRooms, []);
  });

  // The button of a city on the globe, by its name.
  function getCity(name) {
    return page.locator(".globe-city", { hasText: name });
  }

  async function openGlobeWithMap(contextOptions) {
    await openPage("?season=winter&hour=12&globe", contextOptions);
    await page.waitForSelector("#panel:not([hidden])");
    await importInPage("/src/background/globe/world-map.js", "return module.waitForWorldMap()");
  }

  // Notes in the page what the way between the globe and the scene shows in each frame (see
  // globe-transition.js): window.sawFade when the globe and the scene showed together, and
  // window.mostSceneTilt, the most grid steps the camera looked up while the scene was the main picture.
  function watchTheWay() {
    return page.evaluate(async () => {
      const globeModule = await import("/src/background/globe/globe.js");
      window.sawFade = false;
      window.mostSceneTilt = 0;
      const watch = () => {
        const globeShare = globeModule.getGlobeShareOnScreen();
        if (globeShare > 0 && globeShare < 1) {
          window.sawFade = true;
        }
        if (!globeModule.isGlobeShown()) {
          window.mostSceneTilt = Math.max(window.mostSceneTilt, globeModule.getCameraTiltSteps());
        }
        requestAnimationFrame(watch);
      };
      watch();
    });
  }

  // What the page shows of the way between the globe and the scene now.
  function getWayState() {
    return page.evaluate(async () => {
      const globeModule = await import("/src/background/globe/globe.js");
      const cameraModule = await import("/src/background/world/camera.js");
      return {
        isGlobeShown: globeModule.isGlobeShown(),
        isZooming: globeModule.isGlobeZooming(),
        tiltSteps: globeModule.getCameraTiltSteps(),
        isCameraMoving: cameraModule.isCameraMoving(),
      };
    });
  }

  // waitForFunction does not wait for an async check, so the page waits in a loop of its own.
  function waitForWayEnd() {
    return page.evaluate(async () => {
      const globeModule = await import("/src/background/globe/globe.js");
      const endMs = performance.now() + 5000;
      while (globeModule.isGlobeZooming()) {
        if (performance.now() > endMs) {
          throw new Error("The way between the globe and the scene did not end.");
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    });
  }

  const SCENE_AT_REST = {
    isGlobeShown: false,
    isZooming: false,
    tiltSteps: 0,
    isCameraMoving: false,
  };
  const GLOBE_AT_REST = {
    isGlobeShown: true,
    isZooming: false,
    tiltSteps: 0,
    isCameraMoving: false,
  };

  it("opens the scene of a city after a click on it, with a zoom, a fade and a sink", async () => {
    await openGlobeWithMap();
    await watchTheWay();
    const paris = getCity("Paris");
    await paris.click();
    // The way takes about 2.7 seconds: the globe shows while it zooms.
    const start = await getWayState();
    assert.equal(start.isZooming, true);
    assert.equal(start.isGlobeShown, true);
    await waitForLabel(/^A pixel-art scene of .*Paris/);
    assert.equal(await page.textContent("#place-text"), "Paris, France");
    assert.equal(await getPickedView(), "scene");
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
    // The scene faded in over the globe with the camera up at the sky, and sank down to the normal view.
    assert.equal(await page.evaluate(() => window.sawFade), true);
    assert.ok((await page.evaluate(() => window.mostSceneTilt)) > 30);
  });

  // On a phone the touch areas of near cities overlap: London and Paris are about 8 pixels apart.
  it("opens the city whose dot is nearest to the tap, where touch areas overlap", async () => {
    const taps = [
      { city: "London", place: "London, United Kingdom", width: 390, height: 844 },
      { city: "Paris", place: "Paris, France", width: 390, height: 844 },
      { city: "São Paulo", place: "São Paulo, Brazil", width: 390, height: 844 },
      { city: "Istanbul", place: "Istanbul, Turkey", width: 844, height: 390 },
    ];
    for (const { city, place, width, height } of taps) {
      await openPage("?season=winter&hour=12&globe&city=Oslo", {
        viewport: { width, height },
        hasTouch: true,
      });
      await importInPage("/src/background/globe/world-map.js", "return module.waitForWorldMap()");
      await getCity(city).waitFor();
      const dot = await getCity(city).locator(".globe-city-dot").boundingBox();
      await page.touchscreen.tap(dot.x + dot.width / 2, dot.y + dot.height / 2);
      assert.equal(await page.textContent("#place-text"), place);
    }
  });

  it("picks the city at the click, while the globe stands still, before the scene fades in", async () => {
    await openGlobeWithMap();
    // A paused clock and a still globe, so only the pick could move the globe.
    await page.keyboard.press("Space");
    await getStillPicture();
    // Notes where Paris shows in the first frame after the click, and the place name in the first
    // frame of the fade.
    await page.evaluate(async () => {
      const globeModule = await import("/src/background/globe/globe.js");
      const placeModule = await import("/src/place/place.js");
      window.parisSpotAtPick = null;
      window.nameAtFade = null;
      const watch = () => {
        if (window.parisSpotAtPick === null && placeModule.place.city?.name === "Paris") {
          window.parisSpotAtPick = globeModule.getGlobeSpot(48.85, 2.35);
        }
        if (window.nameAtFade === null && globeModule.getGlobeShareOnScreen() < 1) {
          window.nameAtFade = document.getElementById("place-text").textContent;
        }
        requestAnimationFrame(watch);
      };
      watch();
    });
    const parisSpot = await importInPage(
      "/src/background/globe/globe.js",
      "return module.getGlobeSpot(48.85, 2.35)",
    );
    await getCity("Paris").click();
    // The card shows the city at once, on the globe.
    assert.equal(await page.textContent("#place-text"), "Paris, France");
    assert.equal((await getWayState()).isGlobeShown, true);
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
    // The globe did not jump or turn at the pick, and the scene of Paris faded in.
    const spotAtPick = await page.evaluate(() => window.parisSpotAtPick);
    assert.ok(Math.abs(spotAtPick.x - parisSpot.x) <= 1, `x ${parisSpot.x} to ${spotAtPick.x}`);
    assert.ok(Math.abs(spotAtPick.y - parisSpot.y) <= 1, `y ${parisSpot.y} to ${spotAtPick.y}`);
    assert.equal(await page.evaluate(() => window.nameAtFade), "Paris, France");
    await waitForLabel(/^A pixel-art scene of .*Paris/);
  });

  it("rises out of the scene after G, and zooms out to the globe with the camera still", async () => {
    await importInPage("/src/background/globe/world-map.js", "return module.waitForWorldMap()");
    await watchTheWay();
    await page.keyboard.press("g");
    // The View row follows the press at once. First the camera rises in the scene.
    assert.equal(await getPickedView(), "globe");
    const start = await getWayState();
    assert.equal(start.isZooming, true);
    assert.equal(start.isGlobeShown, false);
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), GLOBE_AT_REST);
    assert.equal(await page.evaluate(() => window.sawFade), true);
    assert.ok((await page.evaluate(() => window.mostSceneTilt)) > 30);
    await waitForLabel(/^The Earth from space/);
    // The city buttons hide on the way, and show again on the still globe.
    assert.equal(await getCity("Paris").isVisible(), true);
  });

  it("zooms into the shown place after G on the globe, and ends in the scene", async () => {
    await openGlobeWithMap();
    await watchTheWay();
    await page.keyboard.press("g");
    assert.equal(await getPickedView(), "scene");
    assert.equal((await getWayState()).isZooming, true);
    // No city button shows while the globe zooms. The buttons hide at the next drawing, which on a slow
    // machine comes after this line, so the test waits for a frame of the zoom with no button.
    await page.waitForFunction(
      async () => {
        const globeModule = await import("/src/background/globe/globe.js");
        const shownButtons = document.querySelectorAll(".globe-city:not([hidden])").length;
        return globeModule.isGlobeZooming() && shownButtons === 0;
      },
      null,
      { timeout: 1000 },
    );
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
    assert.equal(await page.evaluate(() => window.sawFade), true);
    await waitForLabel(/^A pixel-art scene of .*Oslo/);
  });

  it("turns the way back from where it is after a second G", async () => {
    await page.keyboard.press("g");
    await page.waitForTimeout(300);
    await page.keyboard.press("g");
    assert.equal(await getPickedView(), "scene");
    assert.doesNotMatch(await getAddress(), /[?&]globe/);
    // The way back is as long as the way out so far, not a whole new way of 2.7 seconds.
    const backStart = Date.now();
    await waitForWayEnd();
    assert.ok(Date.now() - backStart < 1500, `the way back took ${Date.now() - backStart} ms`);
    assert.deepEqual(await getWayState(), SCENE_AT_REST);

    // 3 presses fast end on the globe.
    await page.keyboard.press("g");
    await page.keyboard.press("g");
    await page.keyboard.press("g");
    await waitForWayEnd();
    assert.equal(await getPickedView(), "globe");
    assert.deepEqual(await getWayState(), GLOBE_AT_REST);
  });

  it("switches the view at once with less motion", async () => {
    await openPage("?season=winter&hour=12", { reducedMotion: "reduce" });
    await page.waitForSelector("#panel:not([hidden])");
    await page.keyboard.press("g");
    assert.deepEqual(await getWayState(), GLOBE_AT_REST);
    await page.keyboard.press("g");
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
  });

  it("does not open a city after a drag that starts on it", async () => {
    await openGlobeWithMap({ reducedMotion: "reduce" });
    const box = await getCity("Paris").boundingBox();
    await dragFrom(box.x + 6, box.y + box.height / 2);
    await page.waitForTimeout(500);
    assert.match(await page.textContent("#place-text"), /^Oslo/);
    await waitForLabel(/^The Earth from space/);
  });

  it("opens a city with the keyboard, at once with less motion", async () => {
    await openGlobeWithMap({ reducedMotion: "reduce" });
    await getCity("Cairo").focus();
    await page.keyboard.press("Enter");
    // No zoom and no sink: the scene shows at once, with the camera at rest.
    const state = await page.evaluate(async () => {
      const cameraModule = await import("/src/background/world/camera.js");
      const globeModule = await import("/src/background/globe/globe.js");
      return { isGlobeShown: globeModule.isGlobeShown(), isMoving: cameraModule.isCameraMoving() };
    });
    assert.deepEqual(state, { isGlobeShown: false, isMoving: false });
    await waitForLabel(/^A pixel-art scene of .*Cairo/);
    assert.equal(await page.textContent("#place-text"), "Cairo, Egypt");
  });

  it("opens on the globe on a first visit, and does not ask for the location", async () => {
    await openPage("");
    await waitForLabel(/^The Earth from space/);
    // The house after the place name asks for the location.
    assert.equal(await page.isVisible("#place-home"), true);
    // The tools and the tests have values in the address: they open on the scene.
    await page.goto(server.url + "?hour=12");
    await waitForLabel(/^A pixel-art scene of /);
  });

  it("opens a returning visitor on the scene of the saved place", async () => {
    await openPage("");
    await page.evaluate(() =>
      localStorage.setItem("digitalClockPlace", '{"latitude":60.39,"longitude":5.32}'),
    );
    await page.reload();
    await waitForLabel(/^A pixel-art scene of /);
    assert.equal(await page.isVisible("#place-home"), true);
    assert.equal(await page.getAttribute("#place-home", "title"), "You are here");
  });

  it("zooms into the visitor's place after a click on the house in the card", async () => {
    await openPage("", { geolocation: { latitude: 35.69, longitude: 139.69 } });
    await waitForLabel(/^The Earth from space/);
    // The visitor says yes to the question of the browser.
    await page.context().grantPermissions(["geolocation"]);
    await page.click("#place-home");
    await waitForLabel(/^A pixel-art scene of /);
    await waitForOpenTab("tab-scene");
    const saved = await page.evaluate(() => localStorage.getItem("digitalClockPlace"));
    assert.deepEqual(JSON.parse(saved), { latitude: 35.69, longitude: 139.69 });
  });

  it("spins on a little after a drag, but not with less motion", async () => {
    // A fast drag and a release, then 2 pictures 200 ms apart.
    const getPicturesAfterDrag = async () => {
      await page.keyboard.press("Space");
      const box = { x: 640, y: 300 };
      await page.mouse.move(box.x, box.y);
      await page.mouse.down();
      await page.mouse.move(box.x + 150, box.y, { steps: 3 });
      await page.mouse.up();
      // A few frames, so the last move of the drag is on the canvas.
      await page.waitForTimeout(100);
      const first = await page.evaluate(() => document.getElementById("background").toDataURL());
      await page.waitForTimeout(200);
      const second = await page.evaluate(() => document.getElementById("background").toDataURL());
      return [first, second];
    };
    await openGlobeWithMap();
    const [first, second] = await getPicturesAfterDrag();
    assert.notEqual(first, second, "the globe stopped at once after the drag");

    await openGlobeWithMap({ reducedMotion: "reduce" });
    const [still, stillLater] = await getPicturesAfterDrag();
    assert.equal(still, stillLater, "the globe spun on with less motion");
  });

  // The left edge of the button of a city, in CSS pixels.
  async function getCityX(name) {
    const box = await getCity(name).boundingBox();
    return box.x;
  }

  it("turns back to the place after a jump in time: a time of day and Now", async () => {
    await openGlobeWithMap();
    await page.keyboard.press("Space");
    // ?season= moves the date after the page loads, so the first view is not exactly on the place. A
    // jump to Day gives the view on the place.
    await page.evaluate(() => document.querySelector('[data-jump="day"]').click());
    await getStillPicture();
    const parisX = await getCityX("Paris");
    const turnAwayAndClick = async (selector) => {
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      await getStillPicture();
      assert.notEqual(await getCityX("Paris"), parisX);
      await page.evaluate(
        (buttonSelector) => document.querySelector(buttonSelector).click(),
        selector,
      );
      await page.waitForFunction(
        (startX) => {
          const button = [...document.querySelectorAll(".globe-city")].find((city) =>
            city.textContent.includes("Paris"),
          );
          return Math.abs(button.getBoundingClientRect().x - startX) <= 1;
        },
        parisX,
        { timeout: 3000 },
      );
    };
    // Night is about 12 hours later: without the turn back, the place would be on the far side.
    await turnAwayAndClick('[data-jump="night"]');
    await turnAwayAndClick("#panel-now");
  });

  it("does not turn by itself while the day is paused", async () => {
    await openGlobeWithMap();
    await page.keyboard.press("Space");
    const start = await getStillPicture();
    const parisX = await getCityX("Paris");
    // The old globe turned by itself after 5 seconds with no input.
    await page.waitForTimeout(6000);
    assert.equal(await getStillPicture(), start);
    assert.equal(await getCityX("Paris"), parisX);
  });

  it("turns with the hour: an hour later the land has moved east", async () => {
    await openGlobeWithMap();
    await page.keyboard.press("Space");
    await getStillPicture();
    const parisX = await getCityX("Paris");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.getElementById("panel-hour").getAttribute("aria-valuetext").startsWith("13:"),
      null,
      { timeout: 3000 },
    );
    // 15 degrees of longitude at Paris on a disc of 300 CSS pixels: about 50 pixels to the right.
    await page.waitForFunction(
      (startX) => {
        const button = [...document.querySelectorAll(".globe-city")].find((city) =>
          city.textContent.includes("Paris"),
        );
        return button.getBoundingClientRect().x > startX + 30;
      },
      parisX,
      { timeout: 3000 },
    );
    // An hour back, the globe turns back.
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(
      (startX) => {
        const button = [...document.querySelectorAll(".globe-city")].find((city) =>
          city.textContent.includes("Paris"),
        );
        return Math.abs(button.getBoundingClientRect().x - startX) <= 1;
      },
      parisX,
      { timeout: 3000 },
    );
  });

  it("never lets two city names cover each other, all the way around", async () => {
    await openGlobeWithMap();
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    // 24 turns of 15 degrees: the whole Earth, so every city passes the edge, where they crowd.
    for (let step = 0; step < 24; step += 1) {
      await page.keyboard.press("Shift+ArrowRight");
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      const overlaps = await page.evaluate(() => {
        const names = [...document.querySelectorAll(".globe-city:not([hidden]) .pixel-text")]
          .filter((name) => getComputedStyle(name).visibility !== "hidden")
          .map((name) => ({ city: name.parentElement.title, box: name.getBoundingClientRect() }));
        const found = [];
        names.forEach((a, index) => {
          names.slice(index + 1).forEach((b) => {
            const isOverlap =
              a.box.left < b.box.right &&
              b.box.left < a.box.right &&
              a.box.top < b.box.bottom &&
              b.box.top < a.box.bottom;
            if (isOverlap) {
              found.push(`${a.city} / ${b.city}`);
            }
          });
        });
        return found;
      });
      assert.deepEqual(overlaps, [], `after ${step + 1} turns`);
    }
  });
});

describe("the panel for screen readers and the keyboard", () => {
  it("gives the hour slider its value as a time", async () => {
    const valueText = await page.getAttribute("#panel-hour", "aria-valuetext");
    assert.match(valueText ?? "", /^12:\d\d$/);
  });

  it("moves the focus between the tabs with the arrow keys, opens one with Enter, and only the open tab is in the Tab order", async () => {
    const getFocusId = () => page.evaluate(() => document.activeElement.id);
    // A still clock, so the status changes only when a key moves the hour. The test opens the globe,
    // which takes a few seconds, and the running clock could pass a 10-minute mark meanwhile.
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    const statusBefore = await page.textContent("#panel-status");
    assert.equal(await page.getAttribute("#tab-globe", "tabindex"), "-1");
    assert.equal(await page.getAttribute("#tab-scene", "tabindex"), "0");
    assert.equal(await page.getAttribute("#tab-mode", "tabindex"), "-1");
    assert.equal(await page.getAttribute("#tab-settings", "tabindex"), "-1");
    await page.focus("#tab-scene");
    // An arrow only moves the focus: the Mode tab does not open, and from Scene to Globe the view
    // does not change.
    await page.keyboard.press("ArrowRight");
    assert.equal(await getFocusId(), "tab-mode");
    assert.equal(await getOpenTab(), "tab-scene");
    await page.keyboard.press("ArrowRight");
    assert.equal(await getFocusId(), "tab-settings");
    // Around at the end: the first tab.
    await page.keyboard.press("ArrowRight");
    assert.equal(await getFocusId(), "tab-globe");
    assert.equal(await getOpenTab(), "tab-scene");
    await page.waitForFunction(() => !document.documentElement.classList.contains("globe-shown"));
    await page.keyboard.press("End");
    assert.equal(await getFocusId(), "tab-settings");
    await page.keyboard.press("Home");
    assert.equal(await getFocusId(), "tab-globe");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await getFocusId(), "tab-settings");
    await page.keyboard.press("Enter");
    assert.equal(await getOpenTab(), "tab-settings");
    assert.equal(await page.getAttribute("#tab-settings", "tabindex"), "0");
    assert.equal(await page.getAttribute("#tab-scene", "tabindex"), "-1");
    // Space on the Globe tab opens it, and the globe with it.
    await page.keyboard.press("Home");
    await page.keyboard.press(" ");
    assert.equal(await getOpenTab(), "tab-globe");
    assert.equal(
      await importInPage("/src/background/globe/globe.js", "return module.isGlobeChosen()"),
      true,
    );
    // The arrow keys on a tab do not move the hour.
    assert.equal(await page.textContent("#panel-status"), statusBefore);
  });

  it("turns the single-key shortcuts off and on with Keys in the settings tab, and keeps the choice", async () => {
    await page.click("#tab-settings");
    await page.click("#panel-keys");
    assert.equal(await page.getAttribute("#panel-keys", "aria-pressed"), "false");
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-settings");
    await page.reload();
    await page.waitForSelector("#panel:not([hidden])");
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-scene");
    await page.click("#tab-settings");
    await page.click("#panel-keys");
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-mode");
  });

  it("moves the hour slider 1 minute per arrow key, also from 01:39", async () => {
    // Space pauses the clock, so only the slider moves the time. At 01:39 (hour 1.65) a rounding
    // error showed 01:38, and the slider could not pass that minute while paused.
    await openPage("?season=winter&hour=1.65");
    await page.waitForSelector("#panel:not([hidden])");
    await page.keyboard.press(" ");
    await page.focus("#panel-hour");
    assert.equal(await page.getAttribute("#panel-hour", "aria-valuetext"), "01:39");
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("ArrowRight");
    }
    await page.waitForFunction(
      () => document.getElementById("panel-hour").getAttribute("aria-valuetext") === "01:41",
    );
  });

  it("moves the focus to the open tab when M hides the button it was on", async () => {
    await page.focus("#world-rows button[data-jump=dusk]");
    await page.keyboard.press("m");
    assert.equal(await page.evaluate(() => document.activeElement.id), "tab-mode");
  });

  it("closes the city search when Tab leaves it", async () => {
    await page.click("#place");
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Tab");
    }
    assert.equal(await page.evaluate(() => document.getElementById("city-search").hidden), true);
    assert.equal(await page.getAttribute("#place", "aria-expanded"), "false");
  });

  it("gives the place name of a picked city at once, when the focus goes back to it, and the keys work there", async () => {
    const tokyo = { name: "Tokyo", country: "Japan", latitude: 35.69, longitude: 139.69 };
    await page.route(/geocoding-api\.open-meteo\.com/, (route) =>
      route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ results: [{ ...tokyo, timezone: "Asia/Tokyo" }] }),
      }),
    );
    await page.click("#place");
    await page.keyboard.type("Tokyo");
    await page.waitForSelector("#city-choices [role=option]");
    await page.keyboard.press("Enter");
    const [focusId, name] = await page.evaluate(() => [
      document.activeElement.id,
      document.getElementById("place-text").textContent,
    ]);
    assert.equal(focusId, "place");
    assert.match(name, /^Tokyo/);
    // The shortcut keys work at once, with the focus still on the place name.
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-mode");
  });

  it("keeps the top of the panel on a low screen (320 x 256)", async () => {
    await openPage("?season=winter&hour=12", { viewport: { width: 320, height: 256 } });
    await page.waitForSelector("#background[aria-label]", { state: "attached" });
    await page.keyboard.press("s");
    await page.waitForSelector("#panel:not([hidden])");
    const top = await page.$eval("#panel", (panel) => panel.getBoundingClientRect().top);
    assert.ok(top >= 0, `the panel starts at ${top} px`);
  });

  it("shows a focus ring in Windows High Contrast, where shadows are removed", async () => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.keyboard.press("o");
    await page.focus("#panel-keys");
    // Outside High Contrast the outline is see-through; there the system gives it a color.
    const [style, color] = await page.$eval("#panel-keys", (button) => {
      const outline = getComputedStyle(button);
      return [outline.outlineStyle, outline.outlineColor];
    });
    assert.equal(style, "solid");
    assert.notEqual(color, "rgba(0, 0, 0, 0)");
  });

  it("does not use a key typed in the city search as a shortcut", async () => {
    await page.click("#place");
    await page.keyboard.type("m");
    assert.equal(await getOpenTab(), "tab-scene");
  });

  it("makes the text twice as big at 200 % browser zoom", async () => {
    // Browser zoom gives a CSS pixel more screen pixels, and the page fewer CSS pixels.
    const getTextSize = async (zoom) => {
      await openPage("?season=winter&hour=12", {
        viewport: { width: 1920 / zoom, height: 1080 / zoom },
        deviceScaleFactor: zoom,
      });
      await page.waitForSelector("#panel:not([hidden])");
      const cssSize = await page.$eval("#panel-status", (status) =>
        parseFloat(getComputedStyle(status).fontSize),
      );
      return cssSize * zoom;
    };
    const normalSize = await getTextSize(1);
    const zoomedSize = await getTextSize(2);
    assert.ok(
      zoomedSize >= normalSize * 1.99,
      `${normalSize} px at 100 %, ${zoomedSize} px at 200 %`,
    );
  });
});

// The hour slider is a loop: a drag or a key past an end goes on into the next day or the day before
// (see world-tab.js).
describe("the hour slider as a loop", () => {
  // Pauses the clock at an hour of the page's day, so only the test moves the time.
  async function pauseAt(hour) {
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    await importInPage("/src/ui/panel/world-tab.js", "module.jumpToHour(value)", hour);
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
  // hour. The thumb is 0.5em and 2 border pixels on each side wide (see styles.css), and its middle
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

describe("the gear of the settings tab", () => {
  // The first and last rows of screen pixels with ink in the gear and in the key letter next to it,
  // from a screenshot of the tab, as a person sees it. Ink is a pixel clearly lighter than the gap
  // between the gear and the letter.
  async function getInkRows() {
    const tab = await page.locator("#tab-settings").boundingBox();
    const gear = await page.locator("#tab-settings-icon").boundingBox();
    const key = await page.locator("#tab-settings .key").boundingBox();
    const shot = await page.screenshot({ clip: tab });
    return page.evaluate(
      async ([picture, tabBox, gearBox, keyBox]) => {
        const image = new Image();
        image.src = "data:image/png;base64," + picture;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const getLight = (x, y) => {
          const index = (y * canvas.width + x) * 4;
          return pixels[index] + pixels[index + 1] + pixels[index + 2];
        };
        const gapX = Math.round((gearBox.x + gearBox.width + keyBox.x) / 2 - tabBox.x);
        let gapLight = 0;
        for (let y = 0; y < canvas.height; y++) {
          gapLight = Math.max(gapLight, getLight(gapX, y));
        }
        const getRows = (box) => {
          const rows = [];
          for (let y = 0; y < canvas.height; y++) {
            for (
              let x = Math.ceil(box.x - tabBox.x);
              x < Math.floor(box.x + box.width - tabBox.x);
              x++
            ) {
              if (getLight(x, y) > gapLight + 120) {
                rows.push(y);
                break;
              }
            }
          }
          return [rows[0], rows.at(-1)];
        };
        return { gear: getRows(gearBox), key: getRows(keyBox) };
      },
      [shot.toString("base64"), tab, gear, key],
    );
  }

  it("lines up the gear with the capital of its key, in whole screen pixels", async () => {
    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 390, height: 844 },
    ]) {
      await openPage("?season=winter&hour=12", { viewport });
      // The panel draws the gear when it starts. A phone starts with only the Panel button.
      await page.waitForSelector("#tab-settings-icon path[d]", { state: "attached" });
      if (await page.isVisible("#panel-show")) {
        await page.click("#panel-show");
      }
      const rows = await getInkRows();
      const where = `${viewport.width} wide: ${JSON.stringify(rows)}`;
      assert.ok(rows.key[1] - rows.key[0] >= 6, `the letter is found, ${where}`);
      // The gear is higher than the letter, with as many rows above it as below it.
      assert.ok(rows.gear[0] < rows.key[0], where);
      assert.equal(rows.key[0] - rows.gear[0], rows.gear[1] - rows.key[1], where);
    }
  });
});

// After 5 seconds with no mouse, touch or key, the panel fades out of sight (see panel-rest.js).
describe("the panel at rest", () => {
  function isResting() {
    return page.evaluate(() => document.body.classList.contains("panel-resting"));
  }

  it("fades out with no input, and comes back on a mouse move", async () => {
    // The mouse stays still away from the panel, at the top left.
    await page.waitForFunction(() => document.body.classList.contains("panel-resting"), null, {
      timeout: 8000,
    });
    // Resting is not the Hide button: the panel is still there for a screen reader.
    assert.equal(await page.getAttribute("#panel", "hidden"), null);
    await page.mouse.move(200, 200);
    assert.equal(await isResting(), false);
  });

  it("only wakes up on a tap on a faded button, and does not press it", async () => {
    await openPage("?season=winter&hour=12", { hasTouch: true });
    // The Keys button is in the settings tab.
    await page.waitForSelector("#panel:not([hidden])");
    await page.keyboard.press("o");
    await page.waitForFunction(() => document.body.classList.contains("panel-resting"), null, {
      timeout: 8000,
    });
    const keysButton = await page.$("#panel-keys");
    const box = await keysButton.boundingBox();
    // The faded panel takes the tap, not the scene behind it, and its buttons and slider take none.
    const tapTarget = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y).id,
      [box.x + box.width / 2, box.y + box.height / 2],
    );
    assert.equal(tapTarget, "panel");
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    assert.equal(await isResting(), false);
    assert.equal(await page.getAttribute("#panel-keys", "aria-pressed"), "true");
    // A tap on the faded hour slider does not move the hour.
    await page.waitForFunction(() => document.body.classList.contains("panel-resting"), null, {
      timeout: 8000,
    });
    const hourBefore = await page.getAttribute("#panel-hour", "aria-valuetext");
    const slider = await (await page.$("#panel-hour")).boundingBox();
    await page.touchscreen.tap(slider.x + slider.width - 4, slider.y + slider.height / 2);
    assert.equal(await isResting(), false);
    assert.equal(await page.getAttribute("#panel-hour", "aria-valuetext"), hourBefore);
    // The next tap on the Keys button presses it.
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    assert.equal(await page.getAttribute("#panel-keys", "aria-pressed"), "false");
  });

  it("starts at rest in an installed app (full screen, no browser bars)", async () => {
    await page.context().close();
    page = await newTestPage(browser, { viewport: { width: 1280, height: 720 } });
    // Chrome cannot emulate the display mode of an installed app, so the page is told it runs as one.
    await page.addInitScript(() => {
      const realMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        if (query.includes("display-mode: fullscreen")) {
          return { matches: true };
        }
        return realMatchMedia(query);
      };
    });
    await page.goto(server.url + "?season=winter&hour=12");
    await page.waitForSelector("#panel:not([hidden])", { state: "attached" });
    assert.equal(await isResting(), true);
  });

  it("stays while the keyboard focus is in it", async () => {
    // Tab until the focus is on a button of the panel.
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press("Tab");
      if (
        await page.evaluate(() => document.getElementById("panel").contains(document.activeElement))
      ) {
        break;
      }
    }
    const isFocusInPanel = await page.evaluate(() =>
      document.getElementById("panel").contains(document.activeElement),
    );
    assert.equal(isFocusInPanel, true);
    await page.waitForTimeout(6500);
    assert.equal(await isResting(), false);
  });
});

describe("the panel colors", () => {
  it("give every text a contrast of at least 4.5 (WCAG AA), also over a white sky", async () => {
    // The last click opens About, so the credits are checked too.
    for (const button of [
      "#tab-globe",
      "#tab-scene",
      "#tab-mode",
      "#tab-settings",
      "#about-button",
    ]) {
      await page.click(button);
      const texts = await getTextAndBackgrounds(
        "#panel .panel-tab, #panel .key, #panel .panel-hint, #panel .panel-label, " +
          "#panel-status, .panel-hour-marks span, .panel-credits li",
      );
      const weak = texts
        .map((text) => ({ text: text.text, contrast: getContrastOverWhite(text) }))
        .filter((text) => text.contrast < 4.5);
      assert.deepEqual(weak, [], `${button}: text with too little contrast`);
    }
  });

  it("keep a tab that is not open solid and readable under the mouse", async () => {
    for (const selector of ["#tab-mode", "#panel-show"]) {
      if (selector === "#panel-show") {
        await page.keyboard.press("h");
      }
      await page.hover(selector);
      const [text] = await getTextAndBackgrounds(selector);
      const background = parseColor(text.backgrounds[0]);
      assert.equal(background[3], 1, `${selector} is see-through under the mouse`);
      assert.ok(getContrastOverWhite(text) >= 4.5, `${selector}: ${getContrastOverWhite(text)}`);
    }
  });
});

describe("a bad saved value", () => {
  for (const [key, value] of [
    ["digitalClockPlace", "{}"],
    ["digitalClockPlace", '{"latitude":"59.9","longitude":"10.7"}'],
  ]) {
    it(`leaves the page working (${key} = ${value})`, async () => {
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.evaluate(
        ([savedKey, savedValue]) => localStorage.setItem(savedKey, savedValue),
        [key, value],
      );
      await page.reload();
      await page.waitForSelector("#panel:not([hidden])");
      // A few frames, so an error in the frame loop shows too.
      await page.evaluate(async () => {
        for (let frame = 0; frame < 5; frame += 1) {
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
      });
      assert.deepEqual(errors, []);
    });
  }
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
    await importInPage("/src/ui/panel/world-tab.js", "module.jumpToHour(value);", 22.5);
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

describe("the time format in the settings tab", () => {
  it("writes the clock and the panel in 12 or 24 hours at once, and keeps the pick after a reload", async () => {
    // A still clock, so a new minute cannot change the texts between the reads.
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    await page.keyboard.press("o");
    assert.equal(await page.getAttribute('[data-time-format="auto"]', "aria-pressed"), "true");
    await page.click('[data-time-format="12h"]');
    assert.equal(await page.getAttribute('[data-time-format="12h"]', "aria-pressed"), "true");
    await page.waitForFunction(() =>
      / [AP]M$/.test(document.getElementById("clock-text").textContent),
    );
    assert.match(await page.textContent("#clock-text"), /^12:\d\d:\d\d PM$/);
    assert.match(await page.textContent("#panel-status"), / 12:\d\d PM,/);
    assert.match(
      await page.textContent("#panel-sun-times"),
      /^sunrise \d+:\d\d AM, sunset \d+:\d\d PM$/,
    );
    assert.match(await page.getAttribute("#panel-hour", "aria-valuetext"), /^12:\d\d PM$/);
    assert.match(
      await page.textContent(".panel-hour-marks"),
      /12 AM\s*6 AM\s*12 PM\s*6 PM\s*12 AM/,
    );

    await page.click('[data-time-format="24h"]');
    await page.waitForFunction(() => !/M$/.test(document.getElementById("clock-text").textContent));
    assert.match(await page.textContent("#clock-text"), /^12:\d\d:\d\d$/);
    assert.doesNotMatch(await page.textContent("#panel-status"), /[AP]M/);

    await page.click('[data-time-format="12h"]');
    await page.reload();
    await page.waitForSelector("#panel:not([hidden])");
    await page.waitForFunction(() =>
      / [AP]M$/.test(document.getElementById("clock-text").textContent),
    );
    assert.equal(await page.getAttribute('[data-time-format="12h"]', "aria-pressed"), "true");
  });

  it("follows the browser language with Auto in a time zone with no country, and picks with Enter and Space", async () => {
    await openPage("?season=winter&hour=15.75", { locale: "en-US", timezoneId: "UTC" });
    await page.waitForSelector("#panel:not([hidden])");
    await page.waitForFunction(() =>
      / PM$/.test(document.getElementById("clock-text").textContent),
    );
    await page.keyboard.press("o");
    await page.focus('[data-time-format="24h"]');
    await page.keyboard.press("Enter");
    await page.waitForFunction(() =>
      /^15:/.test(document.getElementById("clock-text").textContent),
    );
    // Tab goes from 24 h to 12 h, and Space picks it.
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.timeFormat), "12h");
    await page.keyboard.press(" ");
    assert.equal(await page.getAttribute('[data-time-format="12h"]', "aria-pressed"), "true");
    await page.click('[data-time-format="auto"]');
    await page.waitForFunction(() =>
      / PM$/.test(document.getElementById("clock-text").textContent),
    );
  });

  it("starts with Auto when the saved pick has a wrong shape", async () => {
    await page.evaluate(() => localStorage.setItem("pixel-window-time-format", '"13h"'));
    await page.reload();
    await page.waitForSelector("#panel:not([hidden])");
    assert.equal(await page.getAttribute('[data-time-format="auto"]', "aria-pressed"), "true");
    assert.match(await page.textContent("#clock-text"), /^\d\d:\d\d:\d\d$/);
  });

  it("names the gear tab Settings and About, and fits all 4 tabs and every row on a small phone", async () => {
    assert.equal(await page.getAttribute("#tab-settings", "aria-label"), "Settings and About");
    await page.setViewportSize({ width: 320, height: 568 });
    // The last click opens About, so the credits are checked too.
    for (const tab of ["#tab-scene", "#tab-mode", "#tab-settings", "#about-button"]) {
      await page.click(tab);
      const { tabTops, tabsRight, boxRight, widestRight } = await page.evaluate(() => {
        const box = document.querySelector(".panel-box").getBoundingClientRect();
        const tabs = [...document.querySelectorAll('#panel [role="tab"]')].map((tab) =>
          tab.getBoundingClientRect(),
        );
        const parts = [
          ...document.querySelectorAll(
            ".panel-rows:not([hidden]) :is(.panel-row > *, .panel-credits .credit)",
          ),
        ];
        return {
          tabTops: new Set(tabs.map((tab) => tab.top)).size,
          tabsRight: Math.max(...tabs.map((tab) => tab.right)),
          boxRight: box.right,
          widestRight: Math.max(...parts.map((part) => part.getBoundingClientRect().right)),
        };
      });
      assert.equal(tabTops, 1, "the tabs wrap into a second row");
      assert.ok(tabsRight <= boxRight, `the tabs end at ${tabsRight}, the box at ${boxRight}`);
      assert.ok(
        widestRight <= boxRight,
        `${tab}: a row ends at ${widestRight}, the box at ${boxRight}`,
      );
    }
  });
});

describe("About in the settings tab", () => {
  it("shows the credits in place of the settings, and About stays in its place", async () => {
    await page.click("#tab-settings");
    const getAboutTop = () =>
      page.evaluate(() => document.getElementById("about-button").getBoundingClientRect().top);
    const topClosed = await getAboutTop();
    // Enter on About opens it, and the focus stays on it.
    await page.focus("#about-button");
    await page.keyboard.press("Enter");
    assert.equal(await page.getAttribute("#about-button", "aria-expanded"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "about-button");
    assert.equal(await page.isVisible("#panel-keys"), false);
    assert.match(await page.textContent("#about-credits"), /OpenStreetMap/);
    assert.equal(await getAboutTop(), topClosed);
    // The credits link to their sources.
    const links = await page.$$eval("#about-credits a", (anchors) => anchors.length);
    assert.equal(links, 8);
    await page.keyboard.press("Enter");
    assert.equal(await page.isVisible("#panel-keys"), true);
    assert.equal(await page.isVisible("#about-credits"), false);
  });

  it("moves the focus to About when I hides the button it was on", async () => {
    await page.click("#tab-settings");
    await page.focus("#panel-keys");
    await page.keyboard.press("i");
    assert.equal(await page.evaluate(() => document.activeElement.id), "about-button");
  });
});

describe("the status lines", () => {
  // The 12 h pick gives the longest times ("12:57 AM"), and the tropical summer has 3 scenes, so the
  // status also names the scene, like "summer, rainforest". The texts change with the time, but the
  // panel keeps its place, so the tabs and the rows do not jump.
  it("keep the panel in place while the time runs, on a laptop and on a phone", async () => {
    await openPage("?climate=tropical&season=summer&scene=rainforest&hour=12", {
      timezoneId: "Europe/Oslo",
    });
    await page.waitForSelector("#panel:not([hidden])");
    await importInPage("/src/ui/visitor-format.js", 'module.setTimeFormat("12h")');
    // 1 and 2 digit days and hours, and every time of day.
    const moments = [];
    for (const day of ["2026-04-28", "2026-05-01"]) {
      for (const time of ["00:30", "02:00", "04:30", "06:40", "11:40", "12:10", "21:00", "23:40"]) {
        moments.push(`${day}T${time}:00+02:00`);
      }
    }
    // The panel font of this PC, then a wider one: Linux on GitHub has no Cascadia Mono or Consolas,
    // and its DejaVu Sans Mono is about as wide as Courier New.
    const sizes = [
      { width: 1280, height: 720 },
      { width: 900, height: 700 },
      { width: 430, height: 900 },
      { width: 390, height: 844 },
      { width: 320, height: 568 },
    ];
    const cases = [
      ...sizes,
      ...sizes.map((size) => ({ ...size, font: "'Courier New', monospace" })),
    ];
    for (const { font, ...viewport } of cases) {
      if (font !== undefined) {
        await page.addStyleTag({
          content: `#panel, #panel * { font-family: ${font} !important; }`,
        });
      }
      await page.setViewportSize(viewport);
      // A mouse move keeps the panel from resting, which moves it on a small screen.
      await page.mouse.move(10, 10);
      const results = await page.evaluate(async (times) => {
        const time = await import("/src/core/time.js");
        const worldTab = await import("/src/ui/panel/world-tab.js");
        time.setPageSpeed(0);
        return times.map((moment) => {
          time.setPageTime(new Date(moment));
          worldTab.showWorldTab();
          return {
            text: document.getElementById("panel-status").textContent,
            top: document.getElementById("panel").getBoundingClientRect().top,
          };
        });
      }, moments);
      const texts = new Set(results.map((result) => result.text));
      assert.equal(texts.size, moments.length, "the status did not change with the time");
      const tops = results.map((result) => `${result.top}: ${result.text}`);
      const topValues = new Set(results.map((result) => result.top));
      assert.equal(
        topValues.size,
        1,
        `${viewport.width} wide${font === undefined ? "" : " in " + font}, the panel moved:\n${tops.join("\n")}`,
      );
    }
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
