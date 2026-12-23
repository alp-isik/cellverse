// The scenes of a city: the ways to change them, and what the arrows and the menu say.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  OSLO_SCENES,
  importInPage,
  openPage,
  showVancouver,
  useTestPage,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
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
  const IN_LONDON = { withPaintedViews: "small", timezoneId: "Europe/London" };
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
    await page.keyboard.insertText("Oslo");
    await page.waitForSelector("#city-choices [role=option]");
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => document.getElementById("place-text").textContent === "Oslo, Norway",
    );
    // A searched city starts at now, and this test needs the day of the first address again.
    await importInPage(
      "/src/core/test-values.js",
      `module.pickTestValue("season", "winter"); module.pickTestValue("weather", "clear")`,
    );
    await importInPage("/src/core/time.js", "module.jumpToHour(12)");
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
