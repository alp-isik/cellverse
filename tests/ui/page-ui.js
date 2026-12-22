// The page around the panel: the weather line, a phone, and a bad saved value.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getServerUrl, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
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
    await page.goto(getServerUrl() + "?season=winter&hour=12&panel=off");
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
    await page.goto(getServerUrl() + "?season=winter&hour=12&panel=off");
    const topWithoutWeather = await getClockTop();
    for (const weather of ["fog", "clear"]) {
      await page.goto(getServerUrl() + `?season=winter&hour=12&panel=off&weather=${weather}`);
      await page.waitForFunction(() => !document.getElementById("weather-widget").hidden);
      assert.equal(
        await getClockTop(),
        topWithoutWeather,
        `the clock moved with the ${weather} line`,
      );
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
