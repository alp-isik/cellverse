// The panel: its tabs, the keys, the settings and About, and how it rests.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  getOpenTab,
  getServerUrl,
  importInPage,
  openPage,
  openWindow,
  useTestPage,
  waitForOpenTab,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

function getPickedMode() {
  return page.getAttribute("#look-modes button[aria-pressed=true]", "data-value");
}

function getPickedCell() {
  return page.getAttribute("#look-cells button[aria-pressed=true]", "data-value");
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
    await page.goto(getServerUrl() + "?season=winter&hour=12");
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
      await importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()"),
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
      await importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()"),
      true,
    );
    await page.keyboard.press("s");
    assert.equal(await getOpenTab(), "tab-scene");
    assert.equal(
      await importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()"),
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
    return importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()");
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
    await importInPage("/src/world/globe/globe.js", "module.setGlobeShown(false)");
    await waitForOpenTab("tab-scene");
    // With Mode open, Mode stays open.
    await page.keyboard.press("m");
    await importInPage("/src/world/globe/globe.js", "module.setGlobeShown(true)");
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
    await openWindow();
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
    await page.goto(getServerUrl() + "?season=winter&hour=12");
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
