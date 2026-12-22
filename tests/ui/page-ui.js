// The page around the menu: the title on every screen, the city search, and a bad saved value.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  START_CITY,
  getServerUrl,
  importInPage,
  openMenu,
  openPage,
  useTestPage,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const SCREENS = [
  ["a desktop", { width: 1920, height: 1080 }],
  ["a laptop", { width: 1366, height: 768 }],
  ["a phone, upright", { width: 390, height: 844 }],
  ["a phone on its side", { width: 844, height: 390 }],
  ["a small phone, upright", { width: 320, height: 568 }],
  ["a small phone on its side", { width: 568, height: 320 }],
];

function getBox(id) {
  return page.locator("#" + id).boundingBox();
}

// Answers the city search with these cities, without the network.
function answerSearch(results) {
  return page.route(/geocoding-api\.open-meteo\.com/, (route) => {
    const isTokyo = route.request().url().includes("Tokyo");
    return route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ results: isTokyo ? results : [] }),
    });
  });
}

const TOKYO = {
  name: "Tokyo",
  country: "Japan",
  latitude: 35.69,
  longitude: 139.69,
  timezone: "Asia/Tokyo",
};

describe("the title", () => {
  for (const [name, viewport] of SCREENS) {
    it(`stays on ${name}, away from the menu button, also with a long name`, async () => {
      await openPage("?season=winter&hour=12&temperature=-12&weather=storm", { viewport });
      for (const placeName of ["Oslo, Norway", "Ho Chi Minh City, Vietnam"]) {
        await importInPage("/src/place/place.js", "module.place.name = value;", placeName);
        await page.waitForTimeout(250);
        const clock = await getBox("clock");
        const place = await getBox("place");
        const button = await getBox("menu-button");
        const otherButtons = await Promise.all(["sound-button", "globe-button"].map(getBox));
        for (const [part, box] of Object.entries({ clock, place })) {
          assert.ok(box.x >= 0 && box.y >= 0, `${part}: ${JSON.stringify(box)}`);
          assert.ok(box.x + box.width <= button.x, `${part} reaches the menu button`);
          for (const other of otherButtons) {
            assert.ok(
              box.x + box.width <= other.x || box.y >= other.y + other.height,
              `${part} reaches the sound button or the globe button`,
            );
          }
          assert.ok(box.y + box.height <= viewport.height, `${part} ends under the screen`);
        }
        assert.ok(clock.y + clock.height < place.y + place.height, "the place is under the time");
      }
    });

    it(`opens the menu whole on ${name}`, async () => {
      await openPage("?season=winter&hour=12", { viewport });
      await openMenu();
      const menu = await getBox("menu");
      const button = await getBox("menu-button");
      assert.ok(menu.x >= 0 && menu.y >= 0, JSON.stringify(menu));
      assert.ok(menu.x + menu.width <= viewport.width, "the menu is wider than the screen");
      assert.ok(menu.y + menu.height <= button.y, "the menu covers its button");
    });
  }

  it("shows the seconds only while the mouse or the keyboard is on the time", async () => {
    const countLitPixels = () =>
      page.evaluate(() => {
        const canvas = document.getElementById("title-text");
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        return data.filter((value, i) => i % 4 === 3 && value > 0).length;
      });
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    await page.waitForTimeout(200);
    const without = await countLitPixels();
    await page.hover("#clock");
    const withSeconds = await countLitPixels();
    assert.ok(withSeconds > without, "the seconds did not come");
    await page.mouse.move(600, 100);
    assert.equal(await countLitPixels(), without);
    await page.focus("#clock");
    assert.equal(await countLitPixels(), withSeconds);
  });

  it("gives a screen reader the time with the seconds, the place and the weather with the wind", async () => {
    await openPage("?season=winter&hour=12&temperature=3&weather=rain");
    await page.waitForFunction(() => document.getElementById("weather-text").textContent !== "");
    assert.match(await page.textContent("#clock-text"), /^12:0\d:\d\d$/);
    assert.ok((await page.textContent("#place-text")).startsWith(START_CITY.name));
    assert.equal(await page.textContent("#weather-text"), "Rain 3°C, wind 20 km/h");
  });

  it("makes the picture darker behind the text only as much as it needs", async () => {
    const getStrongest = () =>
      page.evaluate(() => {
        const canvas = document.getElementById("title-shade");
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        return data.reduce((most, value, i) => (i % 4 === 3 ? Math.max(most, value) : most), 0);
      });
    await openPage("?season=winter&hour=12&climate=mild&painted=off&weather=snow");
    await page.waitForTimeout(1500);
    const onSnow = await getStrongest();
    await openPage("?season=winter&hour=1&painted=off");
    await page.waitForTimeout(1500);
    const atNight = await getStrongest();
    assert.ok(onSnow > 100, `${onSnow} on snow`);
    assert.ok(atNight < 60, `${atNight} at night`);
  });

  it("leaves the picture around the text as it is", async () => {
    await openPage("?season=winter&hour=12&climate=mild&painted=off&weather=snow");
    await page.waitForTimeout(1500);
    // The darkest spot in the strip between the time and the edge of the window, and right of the text.
    const strongest = await page.evaluate(() => {
      const canvas = document.getElementById("title-shade");
      const clock = document.getElementById("clock").getBoundingClientRect();
      const pixels = canvas.width / window.innerWidth;
      const getMost = (x, y, width, height) => {
        const box = [x, y, width, height].map((value) => Math.round(value * pixels));
        const { data } = canvas.getContext("2d").getImageData(...box);
        return data.reduce((most, value, i) => (i % 4 === 3 ? Math.max(most, value) : most), 0);
      };
      return [
        getMost(0, clock.top, clock.left / 2, clock.height),
        getMost(clock.right + clock.left / 2, clock.top, clock.width, clock.height),
      ];
    });
    assert.deepEqual(strongest, [0, 0]);
  });
});

describe("the city search", () => {
  for (const [name, viewport] of SCREENS) {
    it(`opens over the title, whole on ${name}`, async () => {
      await openPage("?season=winter&hour=12", { viewport });
      await answerSearch([TOKYO]);
      await page.click("#place");
      await page.keyboard.type("Tokyo");
      await page.waitForSelector("#city-choices [role=option]");
      const box = await getBox("city-search");
      assert.ok(box.x >= 0 && box.y >= 0, JSON.stringify(box));
      assert.ok(box.x + box.width <= viewport.width && box.y + box.height <= viewport.height);
    });
  }

  it("goes to a city and back home, and says You are here at home", async () => {
    await page.route(/bigdatacloud/, (route) =>
      route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ city: "Bergen", countryName: "Norway", countryCode: "NO" }),
      }),
    );
    await page.evaluate(() =>
      localStorage.setItem("digitalClockPlace", '{"latitude":60.39,"longitude":5.32}'),
    );
    await page.reload();
    await answerSearch([TOKYO]);
    await page.waitForFunction(
      () => document.getElementById("place-text").textContent === "Bergen, Norway",
    );
    assert.equal(await page.textContent("#place-home-text"), "You are here");
    assert.equal(await page.getAttribute("#place-home", "aria-current"), "location");
    await page.click("#place");
    await page.keyboard.type("Tokyo");
    await page.waitForSelector("#city-choices [role=option]");
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => document.getElementById("place-home-text").textContent === "Go to my location",
    );
    assert.equal(await page.textContent("#place-text"), "Tokyo, Japan");
    assert.equal(await page.isVisible("#city-search"), false);
    await page.click("#place");
    await page.click("#place-home");
    await page.waitForFunction(
      () => document.getElementById("place-home-text").textContent === "You are here",
    );
    assert.equal(await page.textContent("#place-text"), "Bergen, Norway");
    assert.equal(await page.isVisible("#city-search"), false);
  });
});

describe("a bad saved value", () => {
  for (const [key, value] of [
    ["digitalClockPlace", "{}"],
    ["digitalClockPlace", '{"latitude":"59.9","longitude":"10.7"}'],
    ["cellverse-painted", '{"quality":5,"camera":[]}'],
  ]) {
    it(`leaves the page working (${key} = ${value})`, async () => {
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.evaluate(
        ([savedKey, savedValue]) => localStorage.setItem(savedKey, savedValue),
        [key, value],
      );
      await page.goto(getServerUrl() + "?season=winter&hour=12");
      await openMenu();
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
