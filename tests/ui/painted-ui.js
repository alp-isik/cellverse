// The painted views on the page: when they show, how a new season comes, and what shows without them.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getServerUrl, importInPage, openPage, openWindow, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

function waitForPaintedView() {
  return page.waitForSelector(".painted-view:not([hidden])", { state: "attached" });
}

// The plain sky shows while there is no painting: #background has a picture in its corner. Over a painted view it is empty.
function isPlainSkyShown() {
  return page.evaluate(() => {
    const canvas = document.getElementById("background");
    return canvas.getContext("2d").getImageData(2, 2, 1, 1).data[3] === 255;
  });
}

async function waitForPlainSky(isWanted) {
  for (let tries = 0; tries < 100; tries++) {
    if ((await isPlainSkyShown()) === isWanted) {
      return;
    }
    await page.waitForTimeout(100);
  }
  throw new Error(isWanted ? "The plain sky did not come." : "The painted view did not come.");
}

// A browser with no WebGL 2 at all.
function takeWebGlAway() {
  return page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
      return kind === "webgl2" ? null : getContext.call(this, kind, ...more);
    };
  });
}

// The scenes of Oslo in the order of the arrows (see src/painted/cities/cities.js).
const OSLO_SCENES = [
  "ekeberg",
  "holmenkollen",
  "sognsvann",
  "dyna",
  "akerselva",
  "bjorvika",
  "karljohan",
  "damstredet",
  "akerbrygge",
];

// A big city by the sea with no paintings of its own, and with real mountains and spruces, as in the lake park.
function showVancouver() {
  return importInPage(
    "/src/ui/city-search.js",
    `module.pickCity({ name: "Vancouver", country: "Canada", country_code: "CA", latitude: 49.28,
      longitude: -123.12, population: 600000, timezone: "America/Vancouver" })`,
  );
}

describe("a painted view", () => {
  it("shows the lake park in winter, and the beach in summer", async () => {
    // ?webgl=software lets the processor stand in for the graphics card.
    await openPage("?season=winter&hour=12&webgl=software&quality=pixel", {
      withPaintedViews: true,
    });
    await showVancouver();
    await page.waitForSelector("[data-view=lake]:not([hidden])", { state: "attached" });
    await page.keyboard.press("2");
    await page.waitForSelector("[data-view=beach]:not([hidden])", { state: "attached" });
    // The lake lies over it for a moment, and fades.
    assert.equal(await page.locator(".painted-view:not([hidden], .is-leaving)").count(), 1);
    await page.keyboard.press("3");
    await page.waitForSelector("[data-view=lake]:not([hidden])", { state: "attached" });
  });

  it("loads its recordings only when the sound is on", async () => {
    await openPage("?season=autumn&hour=12&webgl=software&quality=pixel", {
      withPaintedViews: true,
    });
    const loaded = [];
    page.on("request", (request) => {
      if (request.resourceType() === "fetch" && request.url().includes("/recordings/")) {
        loaded.push(request.url());
      }
    });
    await showVancouver();
    await page.waitForSelector("[data-view=lake]:not([hidden])", { state: "attached" });
    assert.deepEqual(loaded, []);
    await Promise.all([
      page.waitForResponse((response) => response.url().includes("/recordings/water/")),
      page.click("#sound-button"),
    ]);
  });

  it("is the sky in every season without a graphics card, also in the desert", async () => {
    await openPage("?season=winter&hour=12", { withPaintedViews: true });
    await showVancouver();
    for (const key of ["3", "2"]) {
      await page.keyboard.press(key);
      await page.waitForSelector("[data-view=sky]:not([hidden])", { state: "attached" });
      await waitForPlainSky(false);
      assert.equal(await page.locator(".painted-view").count(), 1);
    }
    assert.equal(await page.isVisible("#no-picture-note"), false);
    await openPage("?season=summer&hour=12&climate=desert", { withPaintedViews: true });
    await page.waitForSelector("[data-view=sky]:not([hidden])", { state: "attached" });
  });

  it("says so in a browser with no WebGL 2, and the clock, the menu and the globe work", async () => {
    const errors = [];
    await openWindow({ withPaintedViews: true });
    page.on("pageerror", (error) => errors.push(error.message));
    await takeWebGlAway();
    await page.goto(getServerUrl() + "?season=winter&hour=12");
    await waitForPlainSky(true);
    await page.waitForSelector("#no-picture-note", { state: "visible", timeout: 15000 });
    assert.match(await page.textContent("#no-picture-note"), /WebGL 2/);
    assert.match(await page.textContent("#clock-text"), /^12:0\d:\d\d$/);
    await page.keyboard.press("h");
    assert.equal(await page.isVisible("#day-line"), true);
    assert.equal(await page.isVisible("#scene-row"), false);
    await page.keyboard.press("g");
    await page.waitForSelector("#no-picture-note", { state: "hidden" });
    assert.equal(await page.locator(".painted-view").count(), 0);
    assert.deepEqual(errors, []);
  });

  it("covers the window on an upright phone, with the title on it", async () => {
    await openPage("?season=winter&hour=12", {
      withPaintedViews: true,
      viewport: { width: 390, height: 844 },
    });
    await waitForPaintedView();
    const box = await page.locator(".painted-view").boundingBox();
    assert.deepEqual(box, { x: 0, y: 0, width: 390, height: 844 });
    assert.equal(await page.isVisible("#place"), true);
  });

  it("leaves the plain sky when its art does not load", async () => {
    const errors = [];
    await openPage("?season=winter&hour=12");
    page.on("pageerror", (error) => errors.push(error.message));
    await waitForPlainSky(true);
    assert.equal(await page.locator(".painted-view").count(), 0);
    assert.deepEqual(errors, []);
  });

  it("comes a moment later when its art or the graphics card failed once", async () => {
    await openWindow({ withPaintedViews: true });
    let fails = 1;
    await page.route(/views\/fjord\/pixel\/mask\.webp/, (route) => {
      const isFile = route.request().resourceType() === "fetch";
      return isFile && fails-- > 0 ? route.abort() : route.continue();
    });
    // The first 2 questions for a context get none, like after the sleep of a laptop.
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      let missing = 2;
      HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
        return kind === "webgl2" && missing-- > 0 ? null : getContext.call(this, kind, ...more);
      };
    });
    await page.goto(
      getServerUrl() + "?season=summer&hour=12&view=fjord&webgl=software&quality=pixel",
    );
    await waitForPlainSky(true);
    await page.waitForSelector("[data-view=fjord]:not([hidden])", { state: "attached" });
    assert.ok(fails < 0);
  });

  it("loads only the view of the place on the first visit", async () => {
    // Cihanbeyli, on the steppe. Before its land and climate are read, the place could be anything.
    await openWindow({ withPaintedViews: true });
    await page.addInitScript(() => {
      localStorage.setItem("digitalClockPlace", '{"latitude":38.66,"longitude":32.92}');
    });
    const loaded = new Set();
    page.on("request", (request) => {
      const view = /painted\/views\/(\w+)\/pixel\/.*webp/.exec(request.url());
      if (view !== null && request.resourceType() === "fetch") {
        loaded.add(view[1]);
      }
    });
    await page.goto(getServerUrl() + "?hour=12&webgl=software&quality=pixel");
    await page.waitForSelector("[data-view=steppe]:not([hidden])", { state: "attached" });
    assert.deepEqual([...loaded], ["steppe"]);
  });

  it("gives the graphics card of an old view back", async () => {
    await openPage("?season=winter&hour=12&webgl=software&quality=pixel&view=lake", {
      withPaintedViews: true,
    });
    const showView = async (view) => {
      await importInPage("/src/core/test-values.js", 'module.setTestValue("view", value)', view);
      await page.waitForSelector(`[data-view=${view}]:not([hidden])`, { state: "attached" });
    };
    const getViews = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".painted-view")].map(({ dataset }) => dataset.view).sort(),
      );
    await showView("lake");
    // The whole paintings share one canvas, and the lake has its own.
    await showView("fjord");
    assert.deepEqual(await getViews(), ["fjord", "lake"]);
    for (const view of ["steppe", "tundra", "valley", "forest", "beach"]) {
      await showView(view);
    }
    assert.deepEqual(await getViews(), ["beach"]);
    // An old one comes back when it is needed again.
    await showView("lake");
    assert.deepEqual(await getViews(), ["beach", "lake"]);
  });

  it("comes after the flight from the globe", async () => {
    await openPage("?season=winter&hour=12&globe", { withPaintedViews: true });
    await page.waitForFunction(() => document.documentElement.classList.contains("globe-shown"));
    await page.keyboard.press("g");
    await waitForPaintedView();
    await page.waitForFunction(() => !document.documentElement.classList.contains("globe-shown"));
    await waitForPlainSky(false);
  });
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
    await openPage(FJORD, { withPaintedViews: true });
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
      withPaintedViews: true,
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
    await openWindow({ withPaintedViews: true });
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
    await openPage(FJORD, { withPaintedViews: true });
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
      await openPage(FJORD.replace("fjord", "thames"), { withPaintedViews: true, viewport });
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

describe("the scenes of a city", () => {
  const LONDON = "?season=winter&hour=12&weather=clear&webgl=software&quality=pixel";
  const OSLO = {
    name: "Oslo",
    country: "Norway",
    country_code: "NO",
    latitude: 59.913,
    longitude: 10.746,
    population: 580000,
    timezone: "Europe/Oslo",
  };
  // The first visit of somebody in London opens on it.
  const IN_LONDON = { withPaintedViews: true, timezoneId: "Europe/London" };
  const waitForView = (id) =>
    page.waitForSelector(`[data-view=${id}]:not([hidden], .is-leaving)`, { state: "attached" });

  it("change with the arrows, stay with another weather, and start again at another place", async () => {
    await openPage(LONDON, IN_LONDON);
    await waitForView("primrose");
    assert.equal(await page.textContent("#scene-count"), "1 / 2");
    await page.getByRole("button", { name: "Next scene" }).click();
    await waitForView("thames");
    assert.equal(await page.textContent("#scene-count"), "2 / 2");
    assert.equal(
      await page.textContent("#scene-message"),
      "Scene 2 of 2: The Thames at Westminster, London, United Kingdom",
    );
    await importInPage("/src/core/test-values.js", `module.setTestValue("weather", "snow")`);
    await page.waitForTimeout(500);
    assert.equal(await page.textContent("#scene-count"), "2 / 2");
    await showVancouver();
    await waitForView("lake");
    await page.waitForSelector("#scene-switch", { state: "hidden" });
  });

  it("of Oslo come through the city search, and the arrows go round all of them", async () => {
    await openPage(LONDON, IN_LONDON);
    await page.route(/geocoding-api\.open-meteo\.com/, (route) =>
      route.fulfill({ contentType: "application/json", body: JSON.stringify({ results: [OSLO] }) }),
    );
    await waitForView("primrose");
    await page.click("#place");
    await page.keyboard.type("Oslo");
    await page.waitForSelector("#city-choices [role=option]");
    await page.keyboard.press("Enter");
    // A clear day opens on the wide view of the city.
    await waitForView(OSLO_SCENES[0]);
    const count = OSLO_SCENES.length;
    assert.equal(await page.textContent("#scene-count"), `1 / ${count}`);
    for (const step of OSLO_SCENES.keys()) {
      const next = (step + 1) % count;
      await page.getByRole("button", { name: "Next scene" }).click();
      await waitForView(OSLO_SCENES[next]);
      assert.equal(await page.textContent("#scene-count"), `${next + 1} / ${count}`);
    }
    await page.getByRole("button", { name: "Previous scene" }).click();
    await waitForView(OSLO_SCENES.at(-1));
    assert.equal(await page.textContent("#scene-count"), `${count} / ${count}`);
  });

  it("show in the menu, with the way to another city and to a landscape, and Back to now goes back", async () => {
    await openPage(LONDON, IN_LONDON);
    await waitForView("primrose");
    await page.click("#menu-button");
    const pick = (name) => page.locator("#scene-strip").getByRole("button", { name }).click();
    assert.equal(await page.isVisible("#menu-now"), true);
    await pick("The Thames");
    await waitForView("thames");
    // Another city, in one step.
    await pick("Oslo");
    await waitForView(OSLO_SCENES[0]);
    assert.equal(await page.textContent("#place-text"), "Oslo, Norway");
    assert.equal(await page.textContent('[data-group="own"]'), "Oslo");
    // The word goes to the landscapes, and lights.
    await page.click('[data-group="lands"]');
    await page.waitForSelector('[data-group="lands"][aria-pressed="true"]');
    await pick("Fjord");
    await waitForView("fjord");
    assert.match(await page.textContent("#scene-count"), /^1 \/ 14$/);
    await page.click("#menu-now");
    await page.waitForFunction(
      () => document.querySelector("[data-view=fjord]:not([hidden], .is-leaving)") === null,
    );
    assert.equal(await page.isVisible("#menu-now"), false);
  });

  it("move in the strip of the menu with the arrow keys and the wheel, and the hour stays", async () => {
    await openPage(LONDON, IN_LONDON);
    await waitForView("primrose");
    await page.click("#menu-button");
    await page.waitForSelector("#scene-strip.goes-on-right");
    const hour = (await page.getAttribute("#menu-hour", "aria-valuetext")).slice(0, 2);
    const getFocused = () => page.evaluate(() => document.activeElement.dataset.scene);
    await page.focus('#scene-strip [tabindex="0"]');
    assert.equal(await getFocused(), "primrose");
    await page.keyboard.press("ArrowRight");
    assert.equal(await getFocused(), "thames");
    await page.keyboard.press("End");
    assert.equal(await getFocused(), "tundra");
    await page.waitForSelector("#scene-strip.goes-on-left:not(.goes-on-right)");
    await page.keyboard.press("Home");
    await page.waitForSelector("#scene-strip.goes-on-right:not(.goes-on-left)");
    assert.equal((await page.getAttribute("#menu-hour", "aria-valuetext")).slice(0, 2), hour);
    await page.hover("#scene-strip");
    await page.mouse.wheel(0, 400);
    await page.waitForSelector("#scene-strip.goes-on-left");
  });

  it("change with the tour", async () => {
    await openPage(`${LONDON}&tour=fast`, IN_LONDON);
    await waitForView("primrose");
    await waitForView("thames");
  });

  it("go on with the arrows from the one of ?view=", async () => {
    await openPage(`${LONDON}&view=thames`, IN_LONDON);
    await waitForView("thames");
    await page.getByRole("button", { name: "Next scene" }).click();
    await waitForView("primrose");
  });

  it("have arrows of 44 pixels that rest with the menu button, but not while they have the focus", async () => {
    await openPage(LONDON, IN_LONDON);
    await waitForView("primrose");
    for (const id of ["scene-previous", "scene-next"]) {
      const box = await page.locator(`#${id}`).boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, `${box.width} x ${box.height}`);
    }
    const waitForOpacity = (opacity) =>
      page.waitForFunction(
        (value) => getComputedStyle(document.getElementById("corner")).opacity === value,
        opacity,
      );
    await waitForOpacity("0");
    await page.keyboard.press("Tab");
    await page.focus("#scene-next");
    await waitForOpacity("1");
    await page.waitForTimeout(6000);
    await waitForOpacity("1");
    await page.keyboard.press("Enter");
    await waitForView("thames");
  });

  it("change with a swipe on a phone, and not with one up or down", async () => {
    await openPage(LONDON, {
      ...IN_LONDON,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    await waitForView("primrose");
    const arrows = await page.locator("#scene-switch").boundingBox();
    for (const id of ["clock", "place", "weather-line"]) {
      const line = await page.locator(`#${id}`).boundingBox();
      assert.ok(line.x + line.width <= arrows.x, `the arrows cover #${id}`);
    }
    // The longest name may take all the room of the title, and that ends before the arrows.
    const room = await page.evaluate(() => {
      const title = document.getElementById("title-text");
      return title.offsetLeft + parseFloat(getComputedStyle(title).maxWidth);
    });
    assert.ok(room <= arrows.x, `the title may reach ${room}, and the arrows start at ${arrows.x}`);
    const client = await page.context().newCDPSession(page);
    const swipe = async (from, to) => {
      const touch = (type, touchPoints) =>
        client.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [from]);
      await touch("touchMove", [to]);
      await touch("touchEnd", []);
    };
    await swipe({ x: 200, y: 500 }, { x: 180, y: 200 });
    assert.equal(await page.textContent("#scene-count"), "1 / 2");
    await swipe({ x: 320, y: 300 }, { x: 120, y: 310 });
    await waitForView("thames");
    assert.equal(await page.textContent("#scene-count"), "2 / 2");
  });
});
