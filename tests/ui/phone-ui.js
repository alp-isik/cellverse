// What a finger does on a phone: a swipe, the city search, and the line that says why no location came.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  getServerUrl,
  importInPage,
  openMenu,
  openMore,
  openPage,
  useTestPage,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const PHONE = { viewport: { width: 390, height: 660 }, hasTouch: true, isMobile: true };
const TOKYO = {
  name: "Tokyo",
  country: "Japan",
  latitude: 35.69,
  longitude: 139.69,
  timezone: "Asia/Tokyo",
};

function hasRing(selector) {
  return page.locator(selector).evaluate((element) => {
    const { outlineStyle, boxShadow } = getComputedStyle(element);
    return outlineStyle !== "none" || boxShadow !== "none";
  });
}

function isFocused(selector) {
  return page.locator(selector).evaluate((element) => element === document.activeElement);
}

// Types a city in the open search. The answer comes without the network.
async function typeTokyo() {
  await page.route(/geocoding-api\.open-meteo\.com/, (route) =>
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ results: [TOKYO] }),
    }),
  );
  await page.keyboard.insertText("Tokyo");
  await page.waitForSelector("#city-choices [role=option]");
}

// Fingers that each go from one point to another, like the browser gets them from a real screen. from, to: a list of points.
async function moveFingers(from, to) {
  const client = await page.context().newCDPSession(page);
  const send = (type, touchPoints) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", from);
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const share = i / steps;
    const points = from.map((start, id) => ({
      id,
      x: start.x + (to[id].x - start.x) * share,
      y: start.y + (to[id].y - start.y) * share,
    }));
    await send("touchMove", points);
    await page.waitForTimeout(16);
  }
  await send("touchEnd", []);
}

const drag = (from, to) => moveFingers([from], [to]);

describe("the hint of the first visit", () => {
  const FIRST_VISIT = { viewport: PHONE.viewport, hasTouch: true, isMobile: true };

  it("shows alone, goes with the first tap, and does not come back", async () => {
    await openPage("", FIRST_VISIT);
    await page.waitForSelector("#first-hint");
    assert.match(await page.textContent("#first-hint"), /^Tap a city, or the place name/);
    assert.equal(await page.isVisible("#rotate-hint"), false);
    await page.touchscreen.tap(40, 200);
    await page.waitForSelector("#first-hint", { state: "hidden" });
    await page.keyboard.press("g");
    await page.waitForSelector("#rotate-hint");
    assert.equal(await page.isVisible("#first-hint"), false);
    await page.goto(getServerUrl());
    await page.waitForSelector("html.globe-shown");
    await page.waitForTimeout(500);
    assert.equal(await page.isVisible("#first-hint"), false);
  });

  // The key of a save from before the app had its new name.
  it("is not there for a visitor who saw it on the page with the old name", async () => {
    await openPage("");
    await page.evaluate(() => localStorage.setItem("cellverse-first-hint-seen", "yes"));
    await page.goto(getServerUrl());
    await page.waitForSelector("html.globe-shown");
    await page.waitForTimeout(500);
    assert.equal(await page.isVisible("#first-hint"), false);
  });

  it("says Click for a mouse, and is not there with a value in the address", async () => {
    await openPage("");
    await page.waitForSelector("#first-hint");
    assert.match(await page.textContent("#first-hint"), /^Click a city/);
    await openPage("?globe");
    await page.waitForSelector("html.globe-shown");
    await page.waitForTimeout(500);
    assert.equal(await page.isVisible("#first-hint"), false);
  });

  it("goes with a key and with the mouse wheel too", async () => {
    for (const act of [() => page.keyboard.press("Tab"), () => page.mouse.wheel(0, -100)]) {
      await openPage("");
      await page.waitForSelector("#first-hint");
      await page.mouse.move(400, 300);
      assert.equal(await page.isVisible("#first-hint"), true);
      await act();
      await page.waitForSelector("#first-hint", { state: "hidden", timeout: 2000 });
    }
  });
});

describe("a swipe to the right", () => {
  it("does not go back to the page before", async () => {
    await openPage("?season=winter&hour=11", PHONE);
    await page.goto(getServerUrl() + "?season=winter&hour=12");
    await drag({ x: 80, y: 250 }, { x: 330, y: 250 });
    // The browser would go back a moment later.
    await page.waitForTimeout(1000);
    assert.match(page.url(), /hour=12/);
  });
});

describe("a page that is zoomed with 2 fingers", () => {
  const getLeft = () => page.evaluate(() => visualViewport.offsetLeft);
  const near = [
    { x: 175, y: 250 },
    { x: 215, y: 250 },
  ];
  const apart = [
    { x: 105, y: 250 },
    { x: 285, y: 250 },
  ];
  const zoomPageIn = async () => {
    await moveFingers(near, apart);
    await page.waitForFunction(() => visualViewport.scale > 1.5);
  };
  const zoomPageOut = async () => {
    await moveFingers(apart, near);
    await page.waitForFunction(() => visualViewport.scale === 1);
  };

  it("moves under a finger, also at its edge, and the scene stays", async () => {
    await openPage("?hour=12&weather=clear&webgl=software&quality=pixel", {
      ...PHONE,
      withPaintedViews: "small",
    });
    await page.waitForSelector("#scene-switch:not([hidden])");
    const readScene = () => page.textContent("#scene-count");
    const scene = await readScene();
    await zoomPageIn();
    // The first drags reach the edge of the page, and the last ones have nowhere to go.
    for (let i = 0; i < 5; i++) {
      await drag({ x: 300, y: 250 }, { x: 100, y: 250 });
    }
    assert.ok((await getLeft()) > 0, "the page did not move");
    await page.waitForTimeout(300);
    assert.equal(await readScene(), scene);
    // Without the zoom, the same drag is a swipe.
    await zoomPageOut();
    await drag({ x: 300, y: 250 }, { x: 100, y: 250 });
    await page.waitForFunction(
      (old) => document.getElementById("scene-count").textContent !== old,
      scene,
    );
  });

  it("moves and zooms out over the globe too, and the globe stands still", async () => {
    await openPage("?season=winter&hour=12", { ...PHONE, reducedMotion: "reduce" });
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    await zoomPageIn();
    await page.evaluate(() => document.getElementById("globe-button").click());
    await page.waitForSelector(".globe-shown");
    const readGlobe = () =>
      importInPage("/src/world/globe/globe.js", "return module.getGlobeSpot(41.89, 12.51)");
    await page.waitForTimeout(300);
    const globe = await readGlobe();
    const left = await getLeft();
    await drag({ x: 300, y: 250 }, { x: 100, y: 250 });
    await drag({ x: 100, y: 250 }, { x: 300, y: 250 });
    await drag({ x: 100, y: 250 }, { x: 300, y: 250 });
    assert.notEqual(await getLeft(), left);
    await zoomPageOut();
    assert.deepEqual(await readGlobe(), globe);
    // Now a finger turns the globe again.
    await drag({ x: 150, y: 250 }, { x: 250, y: 250 });
    assert.notDeepEqual(await readGlobe(), globe);
  });
});

describe("the place name after a search", () => {
  it("has no focus ring when a finger opened the search", async () => {
    await openPage("?season=winter&hour=12", PHONE);
    await page.tap("#place");
    await typeTokyo();
    // The key of the phone's own keyboard. After a tap on the city, the browser draws no ring by itself.
    await page.keyboard.press("Enter");
    assert.equal(await page.textContent("#place-text"), "Tokyo, Japan");
    assert.equal(await isFocused("#place"), true);
    assert.equal(await hasRing("#place"), false);
    // A key brings the ring back.
    await page.keyboard.press("Shift");
    assert.equal(await hasRing("#place"), true);
  });

  it("has its focus ring when the keyboard opened the search, inside its box", async () => {
    await openPage("?season=winter&hour=12", PHONE);
    await page.focus("#clock");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await typeTokyo();
    await page.keyboard.press("Enter");
    assert.equal(await page.textContent("#place-text"), "Tokyo, Japan");
    assert.equal(await hasRing("#place"), true);
    // So it does not cover the weather in the line under it.
    const { offset, shadow } = await page.locator("#place").evaluate((element) => {
      const { outlineOffset, boxShadow } = getComputedStyle(element);
      return { offset: Number.parseFloat(outlineOffset), shadow: boxShadow };
    });
    assert.ok(offset < 0, `${offset}`);
    assert.match(shadow, /inset/);
  });
});

// What is wrong with the words in a box: a word that is cut or goes over the edge of the box, and 2 that lie on each other.
function getBadWords(boxSelector) {
  return page.locator(boxSelector).evaluate((box) => {
    const edge = box.getBoundingClientRect();
    const words = [...box.querySelectorAll("button")]
      .filter((button) => button.checkVisibility({ visibilityProperty: true }))
      // The strip of scenes moves to the side.
      .filter((button) => button.closest("#scene-strip") === null)
      .map((button) => {
        const range = document.createRange();
        range.selectNodeContents(button);
        const { left, right, top, bottom } = range.getBoundingClientRect();
        const isCut = button.scrollWidth > button.clientWidth + 1;
        return { text: button.textContent.trim(), left, right, top, bottom, isCut };
      });
    const isOver = (one, other) =>
      one.left < other.right - 1 &&
      other.left < one.right - 1 &&
      one.top < other.bottom - 1 &&
      other.top < one.bottom - 1;
    return words
      .filter(
        (word, i) =>
          word.isCut ||
          word.left < edge.left ||
          word.right > edge.right ||
          words.slice(i + 1).some((other) => isOver(word, other)),
      )
      .map(({ text }) => text);
  });
}

describe("letters twice as big on a phone", () => {
  // A page that is zoomed to 200 % has half of the pixels.
  const ZOOMED = { ...PHONE, viewport: { width: 195, height: 422 } };

  it("keeps every word of the menu whole, on both pages", async () => {
    await openPage("?season=winter&hour=12", ZOOMED);
    await openMenu();
    assert.deepEqual(await getBadWords("#menu"), []);
    await openMore();
    assert.deepEqual(await getBadWords("#menu"), []);
  });

  it("keeps the time, the hint and the round buttons apart and on the screen", async () => {
    await openPage("?season=winter&hour=12", ZOOMED);
    const [time, corner, close] = await Promise.all(
      ["#time", "#corner", "#rotate-hint-close"].map((part) => page.locator(part).boundingBox()),
    );
    assert.ok(time.x + time.width <= corner.x, JSON.stringify({ time, corner }));
    assert.ok(close.x + close.width <= ZOOMED.viewport.width, JSON.stringify(close));
    await openMenu();
    const home = await page.locator("#home-button").boundingBox();
    assert.ok(home.x >= 0, JSON.stringify(home));
  });
});

describe("the menu on a phone", () => {
  it("has the 5 speeds in one line", async () => {
    await openPage("?season=winter&hour=12", PHONE);
    await openMenu();
    await openMore();
    const tops = await page.$$eval("[data-speed]", (buttons) =>
      buttons.map((button) => button.getBoundingClientRect().top),
    );
    assert.equal(new Set(tops).size, 1, `${tops}`);
  });

  // With all that it can have: the pictures of the scenes, which need a graphics card or the processor in its place, and snow.
  async function openFullMenu(viewport) {
    const address = "?city=Oslo&season=winter&hour=12&weather=snow&webgl=software";
    await openPage(address, { ...PHONE, viewport, withPaintedViews: "small" });
    await openMenu();
    await page.waitForSelector("#scene-strip button");
  }

  for (const [name, viewport] of [
    ["upright", { width: 390, height: 844 }],
    ["on its side", { width: 844, height: 390 }],
    ["small", { width: 320, height: 568 }],
  ]) {
    it(`gives a finger 40 pixels in every row, ${name}, and the first page needs no scroll`, async () => {
      await openFullMenu(viewport);
      const readLow = () =>
        page.$$eval("#menu button", (buttons) =>
          buttons
            .filter((button) => button.checkVisibility({ visibilityProperty: true }))
            .map((button) => [button.textContent.trim(), button.getBoundingClientRect().height])
            .filter(([, height]) => height < 40),
        );
      assert.deepEqual(await readLow(), []);
      const hidden = await page.$eval("#menu", (menu) => menu.scrollHeight - menu.clientHeight);
      assert.ok(hidden <= 0, `${hidden} pixels are cut off`);
      await openMore();
      assert.deepEqual(await readLow(), []);
    });
  }

  it("keeps More and Share in sight where the menu has to scroll", async () => {
    await openFullMenu({ width: 320, height: 460 });
    const menu = await page.locator("#menu").boundingBox();
    for (const selector of ["#menu-more", "#menu-share"]) {
      const { y, height } = await page.locator(selector).boundingBox();
      assert.ok(y + height <= menu.y + menu.height, `${selector} is cut off`);
    }
    // The last row comes out from under them.
    const hail = page.locator('[data-weather="hail"]');
    await hail.scrollIntoViewIfNeeded();
    await hail.click();
    assert.equal(await hail.getAttribute("aria-pressed"), "true");
  });
});

describe("the line that says why no location came", () => {
  const SCREENS = [
    ["a phone", PHONE],
    ["a small phone", { ...PHONE, viewport: { width: 320, height: 568 } }],
    ["a desktop", { viewport: { width: 1280, height: 720 } }],
  ];
  const OTHERS = ["#clock", "#place", "#weather-line", "#corner"];

  for (const [name, options] of SCREENS) {
    it(`covers no words and no button on ${name}`, async () => {
      await openPage("?season=winter&hour=12&weather=rain&temperature=3", options);
      await page.evaluate(() => {
        navigator.geolocation.getCurrentPosition = (onFound, onError) =>
          onError({ code: 1, PERMISSION_DENIED: 1 });
      });
      await page.click("#home-button");
      const message = await page.locator("#home-message").boundingBox();
      for (const selector of OTHERS) {
        const other = await page.locator(selector).boundingBox();
        const isApart =
          message.y + message.height <= other.y ||
          message.y >= other.y + other.height ||
          message.x + message.width <= other.x ||
          message.x >= other.x + other.width;
        assert.ok(isApart, `it covers ${selector}: ${JSON.stringify({ message, other })}`);
      }
      assert.ok(message.x >= 0 && message.x + message.width <= options.viewport.width);
      // Its button opens the city search, ready to type.
      await page.click("#home-message button");
      assert.equal(await page.isVisible("#city-search"), true);
      assert.equal(await isFocused("#city-input"), true);
      assert.equal(await page.textContent("#home-message"), "");
    });
  }
});
