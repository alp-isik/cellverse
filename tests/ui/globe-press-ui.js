// A press on the globe beside the cities with a point: it flies to a town or to the land, and a turn of the globe does not.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getServerUrl, importInPage, openPage, openWindow, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const DESKTOP = { viewport: { width: 1280, height: 800 } };
const REYKJAVIK = [64.15, -21.94];
const KHARTOUM = [15.6, 32.5];
// The cities with 1 painted scene.
const PAINTED = [
  ["Tokyo", [35.69, 139.69], "zojoji"],
  ["Istanbul", [41.01, 28.95], "goldenhorn"],
  ["Paris", [48.85, 2.35], "camoens"],
  ["New York", [40.71, -74.01], "centralpark"],
  ["Sydney", [-33.87, 151.21], "bluespoint"],
];
// Nothing but water for 500 km around.
const ATLANTIC = [45, -32];

async function openGlobe(options) {
  // The visitor's own clock is in Oslo, and Oslo is in the middle.
  await openPage("?globe&city=Oslo", { ...options, timezoneId: "Europe/Oslo" });
  await page.waitForSelector("html.globe-shown");
  await page.waitForFunction(async () => {
    const { getGlobeSpot } = await import("/src/world/globe/globe.js");
    return getGlobeSpot(59.9, 10.7).toViewer > 0.5;
  });
}

const getSpot = (point) =>
  importInPage("/src/world/globe/globe.js", "return module.getGlobeSpot(...value)", point);
const isGlobe = () =>
  importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()", null);
const waitForPlace = (pattern) =>
  page.waitForFunction(
    (source) => new RegExp(source).test(document.getElementById("place-text").textContent),
    pattern.source,
    { timeout: 5000 },
  );

const waitForView = (id) =>
  page.waitForSelector(`[data-view=${id}]:not([hidden], .is-leaving)`, { state: "attached" });

// The city search knows one place: here each name is a city at that point.
async function answerSearch([latitude, longitude]) {
  await page.route(/geocoding-api\.open-meteo\.com/, (route) => {
    const name = new URL(route.request().url()).searchParams.get("name");
    const city = { name, country: "Test", latitude, longitude, timezone: "UTC", population: 1000 };
    return route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ results: [city] }),
    });
  });
}

describe("a press on the globe", () => {
  for (const [name, [latitude, longitude], view] of PAINTED) {
    it(`beside ${name} opens its painted scene, and so does its link`, async () => {
      await openWindow({ ...DESKTOP, withPaintedViews: "small" });
      await answerSearch([latitude + 7, longitude]);
      await page.goto(getServerUrl() + "?globe&city=Neighbour&quality=pixel&webgl=software");
      await page.waitForSelector("html.globe-shown");
      await waitForPlace(/^Neighbour/);
      await page.waitForFunction(
        async (point) => {
          const { getGlobeSpot } = await import("/src/world/globe/globe.js");
          return getGlobeSpot(...point).toViewer > 0.7;
        },
        [latitude, longitude],
      );
      await page.waitForTimeout(500);
      const { x, y } = await getSpot([latitude, longitude]);
      await page.mouse.click(x + 5, y + 4);
      await waitForPlace(new RegExp(`${name}, (?!Test)`));
      await waitForView(view);

      await openWindow({ ...DESKTOP, withPaintedViews: "small" });
      await answerSearch([latitude, longitude]);
      const link = `?city=${encodeURIComponent(name)}&near=${latitude},${longitude}&quality=pixel&webgl=software`;
      await page.goto(getServerUrl() + link);
      await waitForPlace(new RegExp(`${name}, Test`));
      await waitForView(view);
    });
  }

  it("flies to the town near a finger, with the clock of that place", async () => {
    await openGlobe(PHONE);
    const { x, y } = await getSpot(KHARTOUM);
    // Beside it, as a finger does.
    await page.touchscreen.tap(x - 6, y);
    await waitForPlace(/^Khartoum, Sudan$/);
    assert.equal(await isGlobe(), false);
    const minutes = await importInPage(
      "/src/core/time.js",
      "return module.getShownUtcOffsetMinutes(new Date())",
    );
    assert.equal(minutes, 120);
  });

  // Each place with the city that has a point beside it.
  const PAIRS = [
    [
      ["Melbourne", [-37.81, 144.96]],
      ["Sydney", [-33.87, 151.21]],
    ],
    [
      ["Lisbon", [38.73, -9.15]],
      ["Madrid", [40.42, -3.7]],
    ],
    [
      ["Toronto", [43.71, -79.4]],
      ["New York", [40.71, -74.01]],
    ],
    [
      ["Cape Town", [-33.93, 18.42]],
      ["Johannesburg", [-26.2, 28.04]],
    ],
    [
      ["Auckland", [-36.85, 174.76]],
      ["Sydney", [-33.87, 151.21]],
    ],
  ];

  async function openGlobeOver([latitude, longitude], options, name = "Neighbour") {
    await openWindow({ ...options, timezoneId: "Europe/Oslo" });
    await answerSearch([latitude, longitude]);
    await page.goto(getServerUrl() + `?globe&city=${name}`);
    await page.waitForSelector("html.globe-shown");
    await waitForPlace(new RegExp(`^${name}`));
    await page.waitForFunction(
      async (point) => {
        const { getGlobeSpot } = await import("/src/world/globe/globe.js");
        return getGlobeSpot(...point).toViewer > 0.7;
      },
      [latitude, longitude],
    );
    // The globe stands still.
    await page.waitForTimeout(500);
  }

  async function pressAt([latitude, longitude], { hasTouch }) {
    const { x, y } = await getSpot([latitude, longitude]);
    await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  }

  for (const [device, options] of [
    ["a phone", PHONE],
    ["a desktop", DESKTOP],
  ]) {
    for (const [[name, point], [neighbour, itsPoint]] of PAIRS) {
      it(`right on ${name} opens ${name}, and on ${neighbour} ${neighbour}, on ${device}`, async () => {
        // The ring of the open place is somewhere else.
        const beside = [point[0] - 12, point[1] - 4];
        await openGlobeOver(beside, options);
        await pressAt(point, options);
        await waitForPlace(new RegExp(`^${name}, `));
        await openGlobeOver(beside, options);
        await pressAt(itsPoint, options);
        await waitForPlace(new RegExp(`^${neighbour}, `));
      });

      it(`on the ring of ${name} goes down into it, on ${device}`, async () => {
        await openGlobeOver(point, options, name.replace(" ", ""));
        await pressAt(point, options);
        await page.waitForSelector("html:not(.globe-shown)");
        assert.equal(await page.textContent("#place-text"), `${name.replace(" ", "")}, Test`);
      });
    }
  }

  it("a bit beside the point of a city means that city, for a finger", async () => {
    await openGlobeOver([50, 6], PHONE);
    const { x, y } = await getSpot([48.85, 2.35]);
    await page.touchscreen.tap(x - 3, y + 2);
    await waitForPlace(/^Paris, France$/);
  });

  it("flies to the land where no town is near, and names it by its coordinates", async () => {
    await openGlobe(DESKTOP);
    await page.mouse.move(640, 400);
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("+");
    }
    await page.waitForTimeout(1500);
    // The ice of Greenland.
    const { x, y } = await getSpot([72, -38]);
    await page.mouse.click(x, y);
    await waitForPlace(/^7[12]\.\d\d° N, 3[789]\.\d\d° W$/);
    assert.equal(await isGlobe(), false);
  });

  describe("while the list of towns", () => {
    const TOWNS = /\/globe\/towns\.json/;
    const waitForLine = (pattern) =>
      page.waitForFunction(
        (source) => new RegExp(source).test(document.getElementById("home-message").textContent),
        pattern.source,
        { timeout: 4000 },
      );

    async function openGlobeWithTowns(answer) {
      await openWindow({ ...DESKTOP, timezoneId: "Europe/Oslo" });
      await page.route(TOWNS, answer);
      await page.goto(getServerUrl() + "?globe");
      await page.waitForSelector("html.globe-shown");
      await page.waitForFunction(async () => {
        const { getGlobeSpot } = await import("/src/world/globe/globe.js");
        return getGlobeSpot(59.9, 10.7).toViewer > 0.5;
      });
    }

    async function pressOnKhartoum() {
      const { x, y } = await getSpot(KHARTOUM);
      await page.mouse.click(x, y);
    }

    it("does not come: one line says so, and the next press asks again", async () => {
      await openGlobeWithTowns((route) => route.abort());
      await pressOnKhartoum();
      await waitForLine(/^The towns did not load\. Try again in a moment\.$/);
      assert.equal(await isGlobe(), true);
      await page.unroute(TOWNS);
      await pressOnKhartoum();
      await waitForPlace(/^Khartoum, Sudan$/);
      assert.equal(await page.textContent("#home-message"), "");
    });

    it("does not come: the line is gone when a city with a point opens", async () => {
      await openGlobeWithTowns((route) => route.abort());
      await pressOnKhartoum();
      await waitForLine(/^The towns did not load/);
      const { x, y } = await getSpot([41.89, 12.48]);
      await page.mouse.click(x, y);
      await waitForPlace(/^Rome, Italy$/);
      assert.equal(await page.textContent("#home-message"), "");
    });

    it("is slow: one line says that the page looks for the place", async () => {
      let answer;
      await openGlobeWithTowns((route) => (answer = () => route.continue()));
      await pressOnKhartoum();
      await waitForLine(/^Looking for the place\.\.\.$/);
      answer();
      await waitForPlace(/^Khartoum, Sudan$/);
      assert.equal(await page.textContent("#home-message"), "");
    });
  });

  it("has the list of towns before the first press, once the globe has its maps", async () => {
    await openWindow({ ...DESKTOP, timezoneId: "Europe/Oslo" });
    const list = page.waitForResponse(/\/globe\/towns\.json/, { timeout: 20000 });
    await page.goto(getServerUrl() + "?globe&quality=pixel&webgl=software");
    assert.equal((await list).status(), 200);
  });

  it("stays on the globe for the open sea, a turn of the globe and a long press", async () => {
    await openGlobe(DESKTOP);
    const sea = await getSpot(ATLANTIC);
    await page.mouse.click(sea.x, sea.y);
    await page.waitForTimeout(800);
    const iceland = await getSpot(REYKJAVIK);
    await page.mouse.move(iceland.x, iceland.y);
    await page.mouse.down();
    await page.waitForTimeout(800);
    await page.mouse.up();
    await page.mouse.down();
    await page.mouse.move(iceland.x + 60, iceland.y, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(800);
    assert.equal(await isGlobe(), true);
    assert.equal(await page.textContent("#place-text"), "Oslo, Norway");
  });

  it("only stops a globe that still turns", async () => {
    await openGlobe(DESKTOP);
    const { x, y } = await getSpot(KHARTOUM);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 5 });
    await page.mouse.up();
    // The land of Africa is under the arrow all the way.
    await page.mouse.click(x - 60, y);
    await page.waitForTimeout(800);
    assert.equal(await isGlobe(), true);
  });

  it("only closes the menu or the search when one is open", async () => {
    await openGlobe(DESKTOP);
    const { x, y } = await getSpot(REYKJAVIK);
    for (const [opener, box] of [
      ["#menu-button", "#menu"],
      ["#place", "#city-search"],
    ]) {
      await page.click(opener);
      await page.waitForSelector(box);
      await page.mouse.click(x, y);
      await page.waitForSelector(box, { state: "hidden" });
      await page.waitForTimeout(500);
      assert.equal(await isGlobe(), true);
    }
  });
});
