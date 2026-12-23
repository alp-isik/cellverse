// The name of the scene in the title: when it shows, and where it fits.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getServerUrl, importInPage, openPage, openWindow, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

describe("the name of the scene", () => {
  const FJORD = "?season=summer&hour=12&view=fjord&weather=clear&webgl=software&quality=pixel";
  const waitForLine = (text) =>
    page.waitForFunction(
      (value) => {
        const line = document.getElementById("place-line");
        return line.textContent === value && getComputedStyle(line).opacity === "1";
      },
      text,
      { timeout: 20000 },
    );

  it("stands in the line of the place, goes after some seconds, and comes back after a rest", async () => {
    await openPage(FJORD, { withPaintedViews: "small" });
    await page.waitForSelector("[data-view=fjord]:not([hidden])", { state: "attached" });
    await waitForLine("A fjord under the sky of Oslo");
    const getTops = () =>
      page.evaluate(() =>
        ["time", "place", "weather-line"].map(
          (id) => document.getElementById(id).getBoundingClientRect().top,
        ),
      );
    const tops = await getTops();
    await waitForLine("Oslo, Norway");
    assert.deepEqual(await getTops(), tops);
    await page.waitForFunction(() => document.body.classList.contains("resting"));
    await page.mouse.move(500, 200);
    await waitForLine("A fjord under the sky of Oslo");
    assert.deepEqual(await getTops(), tops);
  });

  it("stands alone where there is no room for its place", async () => {
    await openPage(FJORD.replace("fjord", "valley"), {
      withPaintedViews: "small",
      viewport: { width: 360, height: 640 },
    });
    await page.waitForSelector("[data-view=valley]:not([hidden])", { state: "attached" });
    const weather = await page.locator("#weather-line").boundingBox();
    await waitForLine("A mountain valley");
    await waitForLine("Oslo, Norway");
    // On a phone the weather has a line of its own, and it stands still.
    assert.deepEqual(await page.locator("#weather-line").boundingBox(), weather);
  });

  it("tells a screen reader the scene and the place, once", async () => {
    await openWindow({ withPaintedViews: "small" });
    await page.addInitScript(() => {
      window.said = [];
      document.addEventListener("DOMContentLoaded", () => {
        const message = document.getElementById("scene-message");
        new MutationObserver(() => window.said.push(message.textContent)).observe(message, {
          childList: true,
        });
      });
    });
    await page.goto(getServerUrl() + FJORD);
    await page.waitForSelector("[data-view=fjord]:not([hidden])", { state: "attached" });
    await page.mouse.move(500, 200);
    await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate(() => window.said), [
      "A fjord under the sky of Oslo, Norway",
    ]);
    assert.match(
      await page.getAttribute("#background", "aria-label"),
      /^A fjord under the sky of Oslo, Norway, in pixel art: summer/,
    );
  });

  it("gives the line back to the place on the globe, also when the page moves", async () => {
    await openPage(FJORD, { withPaintedViews: "small" });
    await waitForLine("A fjord under the sky of Oslo");
    await page.click("#globe-button");
    await page.waitForSelector(".globe-shown");
    await page.mouse.move(500, 200);
    await waitForLine("Oslo, Norway");
  });

  it("is not there over the plain sky", async () => {
    // Without the paintings, only the light of the hour shows.
    await openPage(FJORD);
    await page.waitForSelector("#clock-text");
    await page.waitForTimeout(1000);
    await waitForLine("Oslo, Norway");
  });

  for (const viewport of [
    { width: 360, height: 640 },
    { width: 640, height: 360 },
    { width: 1280, height: 720 },
  ]) {
    it(`fits ${viewport.width} x ${viewport.height} with the longest names, beside the buttons`, async () => {
      await openPage(FJORD.replace("fjord", "thames"), { withPaintedViews: "small", viewport });
      await page.waitForSelector("[data-view=thames]:not([hidden])", { state: "attached" });
      await importInPage(
        "/src/place/place.js",
        'module.place.name = "San Fernando del Valle de Catamarca, Argentina"',
      );
      await page.waitForTimeout(300);
      const getBox = (id) => page.locator(`#${id}`).boundingBox();
      const boxes = [await getBox("clock"), await getBox("under-clock")];
      const globe = await getBox("globe-button");
      let bottom = 0;
      for (const box of boxes) {
        assert.ok(box.x >= 0 && box.y >= bottom, `${JSON.stringify(boxes)} cover each other`);
        assert.ok(box.x + box.width <= globe.x, `${JSON.stringify(box)} reaches the buttons`);
        bottom = box.y + box.height;
      }
      assert.ok(bottom <= viewport.height);
    });
  }
});

describe("the line of a place with no painting", () => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 1201, height: 700 },
    { width: 1440, height: 900 },
  ]) {
    it(`is on the screen and off the other words, at ${viewport.width} x ${viewport.height}`, async () => {
      await openWindow({ withPaintedViews: "small", viewport, timezoneId: "Europe/Oslo" });
      const city = { country: "Germany", country_code: "DE", latitude: 52.52, longitude: 13.41 };
      await page.route(/geocoding-api\.open-meteo\.com/, (route) => {
        // The longest name that the line still says.
        const results = [{ ...city, name: "Frankfurt am Main So", timezone: "Europe/Berlin" }];
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ results }),
        });
      });
      await page.goto(getServerUrl() + "?city=Frankfurt&view=sky&webgl=software&quality=pixel");
      await page.waitForSelector("#no-postcard", { timeout: 20000 });
      assert.equal(
        await page.textContent("#no-postcard"),
        "No postcard of Frankfurt am Main So yet. This is its real sky.",
      );
      const line = await page.locator("#no-postcard").boundingBox();
      assert.ok(line.x >= 0 && line.y >= 0 && line.x + line.width <= viewport.width);
      for (const id of ["clock", "place", "weather-line", "corner", "rotate-hint"]) {
        const box = await page.locator(`#${id}`).boundingBox();
        const isApart =
          box === null ||
          line.x >= box.x + box.width ||
          line.x + line.width <= box.x ||
          line.y >= box.y + box.height ||
          line.y + line.height <= box.y;
        assert.ok(isApart, `${JSON.stringify(line)} covers ${id} ${JSON.stringify(box)}`);
      }
    });
  }
});
