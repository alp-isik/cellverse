// UI tests of the panel in a real Chrome: clicks and keys, and what the page shows after them.
// Run: npm run test:ui (Node's own test runner, Playwright and the Vite dev server, see
// tools/test-browser.js). Vitest does not run this file: jsdom cannot draw or lay out the page.

const { after, before, beforeEach, describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { startTestServer, startChrome } = require("../../tools/test-browser.js");

let server;
let browser;
let page;

before(async () => {
  server = await startTestServer();
  browser = await startChrome();
});

after(async () => {
  await browser.close();
  await server.close();
});

// Each test starts with an empty browser storage, so no saved look or hidden panel is left over.
beforeEach(async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  page = await context.newPage();
  await page.goto(server.url + "?season=winter&hour=12");
  await page.waitForSelector("#demo-panel:not([hidden])");
});

function getPickedMode() {
  return page.getAttribute("#look-modes button[aria-pressed=true]", "data-value");
}

function getPickedCell() {
  return page.getAttribute("#look-cells button[aria-pressed=true]", "data-value");
}

function getOpenTab() {
  return page.getAttribute('#demo-panel [role="tab"][aria-selected="true"]', "id");
}

describe("the Mode tab", () => {
  it("keeps the picked cell size when the mode changes", async () => {
    await page.click("#tab-look");
    await page.click('#look-modes button[data-value="classic"]');
    await page.click('#look-cells button[data-value="4"]');
    await page.click('#look-modes button[data-value="blocks"]');
    assert.equal(await getPickedMode(), "blocks");
    assert.equal(await getPickedCell(), "4");
    await page.click('#look-modes button[data-value="pixel"]');
    assert.equal(await getPickedCell(), "4");
  });

  it("keeps the look after a reload", async () => {
    await page.click("#tab-look");
    await page.click('#look-modes button[data-value="dots"]');
    await page.click('#look-cells button[data-value="6"]');
    await page.goto(server.url + "?season=winter&hour=12");
    assert.equal(await getPickedMode(), "dots");
    assert.equal(await getPickedCell(), "6");
  });

  it("shows the grid of the cell size under the rows", async () => {
    await page.click("#tab-look");
    await page.click('#look-modes button[data-value="classic"]');
    await page.click('#look-cells button[data-value="4"]');
    // The scene is 640 x 360 canvas pixels, so cell 4 gives 160 x 90 cells.
    assert.match(await page.textContent("#look-readout"), /^Grid 160 x 90 = 14 400 cells/);
  });
});

describe("the keys", () => {
  it("opens the World tab with W and the Mode tab with M", async () => {
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-look");
    await page.keyboard.press("w");
    assert.equal(await getOpenTab(), "tab-world");
  });

  it("steps the cell size with Left and Right in the Mode tab, and the mode with Up and Down", async () => {
    await page.keyboard.press("m");
    await page.click('#look-cells button[data-value="2"]');
    await page.keyboard.press("ArrowRight");
    assert.equal(await getPickedCell(), "3");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await getPickedCell(), "1");
    // The modes in order: Pixel, Mosaic, Classic, ...
    await page.keyboard.press("ArrowDown");
    assert.equal(await getPickedMode(), "mosaic");
    await page.keyboard.press("ArrowUp");
    assert.equal(await getPickedMode(), "pixel");
  });

  it("moves the hour with Right in the World tab, and leaves the cell size alone", async () => {
    const statusBefore = await page.textContent("#demo-status");
    assert.match(statusBefore, /12:\d\d/);
    await page.keyboard.press("ArrowRight");
    // The status line shows the new time at the next frame.
    await page.waitForFunction(
      () => /13:\d\d/.test(document.getElementById("demo-status").textContent),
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
    assert.equal(await page.isHidden("#demo-panel"), true);
    await page.keyboard.press("m");
    assert.equal(await page.isVisible("#demo-panel"), true);
    assert.equal(await getOpenTab(), "tab-look");
  });
});

describe("on a phone", () => {
  for (const [name, viewport] of [
    ["upright", { width: 390, height: 844 }],
    ["on its side", { width: 844, height: 390 }],
  ]) {
    it(`starts with only the Panel button, and the open panel leaves the clock free (${name})`, async () => {
      await page.setViewportSize(viewport);
      await page.reload();
      await page.waitForSelector("#demo-show:not([hidden])");
      assert.equal(await page.isHidden("#demo-panel"), true);
      await page.click("#demo-show");
      // The weather line hangs under the clock and shows only when the weather has come in, so take
      // the lowest part that shows.
      const { clockBottom, panelTop } = await page.evaluate(() => ({
        clockBottom: Math.max(
          ...[...document.querySelectorAll("#clock-container > *, #weather-widget")].map(
            (part) => part.getBoundingClientRect().bottom,
          ),
        ),
        panelTop: document.getElementById("demo-panel").getBoundingClientRect().top,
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
      await page.click("#demo-show");
      for (const tab of ["#tab-world", "#tab-look"]) {
        await page.click(tab);
        const misplaced = await page.evaluate(() =>
          [...document.querySelectorAll(".panel-rows:not([hidden]) .demo-label")]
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
    assert.ok(Math.abs(partsMiddle - areaMiddle) < 1, `the parts are centered at ${partsMiddle}, not ${areaMiddle}`);
  });

  it("keeps the clock in place when the weather comes in", async () => {
    const getClockTop = () => page.evaluate(() => document.getElementById("clock-pixels").getBoundingClientRect().top);
    await page.route(/api\.open-meteo\.com\/v1\/forecast/, (route) => route.abort());
    await page.goto(server.url + "?season=winter&hour=12&panel=off");
    const topWithoutWeather = await getClockTop();
    for (const weather of ["fog", "clear"]) {
      await page.goto(server.url + `?season=winter&hour=12&panel=off&weather=${weather}`);
      await page.waitForFunction(() => !document.getElementById("weather-widget").hidden);
      assert.equal(await getClockTop(), topWithoutWeather, `the clock moved with the ${weather} line`);
    }
  });
});

describe("a bad saved value", () => {
  for (const [key, value] of [
    ["digital-clock-edits-2", '{"places":null,"copies":[]}'],
    ["digital-clock-edits-2", '{"places":{},"copies":[null]}'],
    [
      "digital-clock-edits-2",
      '{"places":{},"copies":[{"season":"toString","copyOf":"x","number":1,"x":0,"y":0}]}',
    ],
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
      await page.waitForSelector("#demo-panel:not([hidden])");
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
