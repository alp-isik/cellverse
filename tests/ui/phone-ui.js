// What a finger does on a phone.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { openPage, useTestPage } = require("./test-page.js");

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
  await page.keyboard.type("Tokyo");
  await page.waitForSelector("#city-choices [role=option]");
}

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
