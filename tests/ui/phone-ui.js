// What a finger does on a phone: a swipe, the city search, and the line that says why no location came.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getServerUrl, openPage, useTestPage } = require("./test-page.js");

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

// A finger that goes from one point to another, like the browser gets it from a real screen.
async function drag(from, to) {
  const client = await page.context().newCDPSession(page);
  const send = (type, touchPoints) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [from]);
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    const at = (name) => from[name] + ((to[name] - from[name]) * i) / steps;
    await send("touchMove", [{ x: at("x"), y: at("y") }]);
    await page.waitForTimeout(16);
  }
  await send("touchEnd", []);
}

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
