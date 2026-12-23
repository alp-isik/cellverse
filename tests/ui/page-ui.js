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
  waitForDrawing,
  openNoonMenu,
  reloadPage,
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
        const weather = await getBox("weather-line");
        assert.ok(weather.x + weather.width <= button.x, "the weather reaches the menu button");
        assert.ok(place.y >= clock.y + clock.height, "the place covers the time");
        assert.ok(
          weather.y + weather.height <= viewport.height,
          "the weather ends under the screen",
        );
        const isBeside = weather.x >= place.x + place.width;
        assert.ok(
          isBeside || weather.y >= place.y + place.height - 10,
          "the weather covers the place",
        );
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

  it("shows the seconds only while the mouse or the keyboard is on the time, and moves nothing", async () => {
    await openNoonMenu();
    const waitForSeconds = (opacity) =>
      page.waitForFunction(
        (value) => getComputedStyle(document.getElementById("time-seconds")).opacity === value,
        opacity,
      );
    await waitForSeconds("0");
    const weather = await getBox("weather-line");
    await page.hover("#clock");
    await waitForSeconds("1");
    assert.deepEqual(await getBox("weather-line"), weather);
    await page.mouse.move(600, 100);
    await waitForSeconds("0");
    await page.focus("#clock");
    await waitForSeconds("1");
  });

  it("puts the place, the icon and the words of the weather on one line", async () => {
    await openPage("?hour=12&weather=overcast&temperature=3", {
      viewport: { width: 1440, height: 900 },
    });
    await page.waitForFunction(() => document.getElementById("weather-words").textContent !== "");
    assert.equal(await page.textContent("#weather-words"), "Cloudy 3°C");
    const getMiddle = async (selector) => {
      const box = await page.locator(selector).boundingBox();
      return box.y + box.height / 2;
    };
    const middle = await getMiddle("#weather-words");
    assert.ok(Math.abs((await getMiddle("#place-line")) - middle) < 0.5);
    assert.ok(Math.abs((await getMiddle("#weather-line .weather-icon")) - middle) < 1.5);
  });

  it("has a magnifier beside the place, on its line, that opens the search too", async () => {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 320, height: 568 },
    ]) {
      await openPage("?city=Oslo", { viewport });
      const [icon, line] = await page.evaluate(() =>
        [".search-icon", "#place-line"].map((selector) => {
          const { left, top, right, height } = document
            .querySelector(selector)
            .getBoundingClientRect();
          return { left, right, middle: top + height / 2 };
        }),
      );
      // The box of the line has 16 pixels more on each side, for the shade of its letters.
      const gap = icon.left - (line.right - 16);
      assert.ok(gap > 2 && gap < 14, `${gap} pixels after the place`);
      assert.ok(Math.abs(icon.middle - line.middle) < 1.5);
      await page.mouse.click((icon.left + icon.right) / 2, icon.middle);
      await page.waitForSelector("#city-search", { state: "visible" });
    }
  });

  it("ends a long place in dots, and gives a finger the whole line of the place", async () => {
    await openPage("?hour=12&weather=storm&temperature=-12", {
      viewport: { width: 360, height: 640 },
    });
    const name = "San Fernando del Valle de Catamarca, Argentina";
    await importInPage("/src/place/place.js", "module.place.name = value;", name);
    await page.waitForFunction(() =>
      document.getElementById("place-text").textContent.startsWith("San Fernando"),
    );
    await page.waitForTimeout(1000);
    const place = await getBox("place");
    const button = await getBox("globe-button");
    assert.ok(place.x + place.width <= button.x, "the place reaches the globe button");
    assert.ok(place.height >= 28 && place.height < 44, `${place.height} pixels: more than 1 line`);
  });

  it("gives every digit the same room, so the time stays as wide in every minute", async () => {
    await openNoonMenu();
    await page.evaluate(() => document.fonts.ready);
    const getWidth = (hour) =>
      page.evaluate(
        async ([value]) => {
          const { jumpToHour } = await import("/src/core/time.js");
          jumpToHour(value);
          await new Promise((resolve) => setTimeout(resolve, 200));
          return document.getElementById("time").getBoundingClientRect().width;
        },
        [hour],
      );
    assert.equal(await getWidth(20 + 11.5 / 60), await getWidth(20 + 48.5 / 60));
  });

  it("gives a screen reader the time with the seconds, the place and the weather with the wind", async () => {
    await openPage("?season=winter&hour=12&temperature=3&weather=rain");
    await page.waitForFunction(() => document.getElementById("weather-text").textContent !== "");
    assert.match(await page.textContent("#clock-text"), /^12:0\d:\d\d$/);
    assert.ok((await page.textContent("#place-text")).startsWith(START_CITY.name));
    assert.equal(await page.textContent("#weather-text"), "Rain 3°C, wind 20 km/h");
  });

  // A lake with snow on the ground. Gives the letters, and how much shade lies under them.
  const readLookOverSnow = async (hour) => {
    const lake = "?season=winter&view=sognsvann&weather=snow&webgl=software&quality=pixel";
    await openPage(`${lake}&hour=${hour}`, { withPaintedViews: true });
    await page.waitForSelector("[data-view=sognsvann]:not([hidden])", { state: "attached" });
    await page.waitForTimeout(1500);
    return page.evaluate(() => {
      const title = document.getElementById("title");
      const shades = [...document.querySelectorAll(".title-line")].map((line) =>
        Number(getComputedStyle(line).getPropertyValue("--shade")),
      );
      return { ink: title.dataset.ink, shade: Math.max(...shades) };
    });
  };

  it("has light letters with no shade at night", async () => {
    const { ink, shade } = await readLookOverSnow(1);
    assert.equal(ink, "light");
    assert.ok(shade < 0.1, `${shade} at night`);
  });

  it("has a shade under light letters, or dark ink, over snow", async () => {
    const { ink, shade } = await readLookOverSnow(12);
    assert.ok(ink === "dark" || shade > 0.1, `${ink} with ${shade}`);
  });
});

// A desktop that is zoomed to 400 % is this small too.
describe("the network", () => {
  it("says You are offline while it is away, and the seconds go on", async () => {
    await openPage("?city=Oslo", { viewport: { width: 390, height: 844 } });
    const isSaid = (state) => page.waitForSelector("#offline-note", { state, timeout: 2000 });
    const getClock = () => page.textContent("#clock-text");
    await isSaid("hidden");
    const top = (await getBox("clock")).y;
    await page.context().setOffline(true);
    await isSaid("visible");
    assert.equal((await getBox("clock")).y, top);
    const before = await getClock();
    await page.waitForFunction(
      (text) => document.getElementById("clock-text").textContent !== text,
      before,
      { timeout: 3000 },
    );
    await page.context().setOffline(false);
    await isSaid("hidden");
  });

  it("is one of 4 lines of the title that never show together: a picked hour goes first", async () => {
    await openPage("?city=Oslo", { timezoneId: "America/Chicago" });
    const isAlone = (id) =>
      page.waitForFunction(
        (shown) => {
          const lines = [...document.querySelectorAll("#title-extra > *")];
          return lines.length === 4 && lines.every((line) => line.hidden === (line.id !== shown));
        },
        id,
        { timeout: 2000 },
      );
    await isAlone("hours-ahead");
    await page.context().setOffline(true);
    await isAlone("offline-note");
    await page.keyboard.press("ArrowRight");
    await isAlone("not-now");
  });
});

describe("the place in the title", () => {
  const CITIES = [
    { name: "New York", country: "United States", latitude: 40.71, longitude: -74.01 },
    { name: "Buenos Aires", country: "Argentina", latitude: -34.61, longitude: -58.38 },
    { name: "Oslo", country: "Norway", latitude: 59.91, longitude: 10.75 },
  ];

  it("is whole on phones and on tablets held upright, and clear of the buttons", async () => {
    await openPage("?hour=12&weather=cloudy&temperature=-13");
    for (const city of CITIES) {
      await importInPage(
        "/src/ui/city-search.js",
        "module.pickCity({ ...value, population: 3000000, timezone: 'UTC' })",
        city,
      );
      const name = `${city.name}, ${city.country}`;
      await page.waitForFunction(
        (text) => document.getElementById("place-line").textContent === text,
        name,
        { timeout: 12000 },
      );
      for (const width of [320, 390, 641, 700, 744, 768, 820, 912, 1000]) {
        await page.setViewportSize({ width, height: Math.round(width * 1.4) });
        await waitForDrawing();
        const isCut = await page.evaluate(() => {
          const line = document.getElementById("place-line");
          return line.scrollWidth > line.clientWidth;
        });
        assert.equal(isCut, false, `${name} at ${width}`);
        const corner = await getBox("corner");
        for (const part of ["time", "place", "weather-line"]) {
          const box = await getBox(part);
          const isApart = box.x + box.width <= corner.x || box.y + box.height <= corner.y;
          assert.ok(isApart, `${part} of ${name} at ${width}`);
        }
      }
    }
  });
});

describe("the arrows on a small phone on its side", () => {
  for (const [viewport, clock, timezoneId] of [
    [{ width: 320, height: 256 }, "24 hours", "Europe/Oslo"],
    [{ width: 320, height: 256 }, "12 hours", "America/Chicago"],
    [{ width: 568, height: 320 }, "12 hours", "America/Chicago"],
  ]) {
    it(`do not cover the title at ${viewport.width} x ${viewport.height}, ${clock}`, async () => {
      await openPage("?hour=12&weather=overcast&webgl=software&quality=pixel", {
        viewport,
        timezoneId,
        withPaintedViews: "small",
      });
      await page.waitForSelector("#scene-switch:not([hidden])");
      // The name of the scene is longer than the place.
      await page.waitForFunction(() =>
        document.getElementById("place-line").textContent.startsWith("The Opera in Bjørvika"),
      );
      const arrows = await getBox("scene-switch");
      // The small letters are AM or PM, and the seconds under the mouse.
      for (const part of ["time-small", "place", "weather-line"]) {
        const box = await getBox(part);
        assert.ok(
          box.x + box.width <= arrows.x,
          `${part} under the arrows: ${JSON.stringify({ box, arrows })}`,
        );
      }
    });
  }
});

describe("the city search", () => {
  for (const [name, viewport] of SCREENS) {
    it(`opens over the title, whole on ${name}`, async () => {
      await openPage("?season=winter&hour=12", { viewport });
      await answerSearch([TOKYO]);
      await page.click("#place");
      await page.keyboard.insertText("Tokyo");
      await page.waitForSelector("#city-choices [role=option]");
      const box = await getBox("city-search");
      assert.ok(box.x >= 0 && box.y >= 0, JSON.stringify(box));
      assert.ok(box.x + box.width <= viewport.width && box.y + box.height <= viewport.height);
    });
  }

  it("goes to a city and back home, and says You are here at home", async () => {
    await openNoonMenu();
    await page.evaluate(() => {
      localStorage.setItem("digitalClockPlace", '{"latitude":60.39,"longitude":5.32}');
      // A saved place has its saved name: BigDataCloud is asked only for a location that the browser has just given.
      const name = { name: "Bergen", countryName: "Norway", countryCode: "NO" };
      localStorage.setItem("pixel-window place names", JSON.stringify({ "60.39,5.32": name }));
    });
    await reloadPage();
    await answerSearch([TOKYO]);
    await page.waitForFunction(
      () => document.getElementById("place-text").textContent === "Bergen, Norway",
    );
    assert.equal(await page.textContent("#place-home-text"), "You are here");
    assert.equal(await page.getAttribute("#place-home", "aria-current"), "location");
    await page.click("#place");
    await page.keyboard.insertText("Tokyo");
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

describe("the button of my location", () => {
  it("says why when the browser gives no location, and asks again at the next click", async () => {
    await openNoonMenu();
    // A browser that says no until the visitor changes its setting.
    await page.evaluate(() => {
      window.asked = 0;
      navigator.geolocation.getCurrentPosition = (onFound, onError) => {
        window.asked += 1;
        if (window.asked < 3) {
          onError({ code: 1, PERMISSION_DENIED: 1 });
          return;
        }
        onFound({ coords: { latitude: 35.69, longitude: 139.69 } });
      };
    });
    await page.click("#home-button");
    assert.match(await page.textContent("#home-message"), /does not share your location/);
    await page.click("#home-button");
    assert.equal(await page.evaluate(() => window.asked), 2);
    await page.click("#home-button");
    await page.waitForSelector('#home-button[aria-current="location"]');
    assert.equal(await page.textContent("#home-message"), "");
    assert.equal(await importInPage("/src/place/place.js", "return module.place.latitude"), 35.69);
  });

  it("closes its line with Escape, and gives the focus back to the button", async () => {
    await openNoonMenu();
    await page.evaluate(() => {
      navigator.geolocation.getCurrentPosition = (onFound, onError) =>
        onError({ code: 1, PERMISSION_DENIED: 1 });
    });
    await page.click("#home-button");
    await page.focus("#home-message button");
    await page.keyboard.press("Escape");
    assert.equal(await page.textContent("#home-message"), "");
    assert.equal(await page.evaluate(() => document.activeElement.id), "home-button");
  });
});

describe("a bad saved value", () => {
  for (const [key, value] of [
    ["digitalClockPlace", "{}"],
    ["digitalClockPlace", '{"latitude":"59.9","longitude":"10.7"}'],
    ["cellverse-painted", '{"quality":5}'],
  ]) {
    it(`leaves the page working (${key} = ${value})`, async () => {
      await openNoonMenu();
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

describe("the icon of the app", () => {
  // Every icon that a browser or a phone finds: its size as the page says it, its real size, how opaque its corner is, and
  // if there is only one color outside the circle that Android keeps.
  function readIcons() {
    return page.evaluate(async () => {
      const manifest = document.querySelector("link[rel=manifest]").href;
      const { icons } = await (await fetch(manifest)).json();
      const links = ["icon", "apple-touch-icon"].map((rel) => {
        const link = document.querySelector(`link[rel="${rel}"]`);
        return { src: link.href, sizes: link.getAttribute("sizes") ?? "180x180", purpose: rel };
      });
      return Promise.all(
        [...links, ...icons].map(async ({ src, sizes, purpose = "any" }) => {
          const image = new Image();
          image.src = new URL(src, manifest);
          await image.decode();
          const { width, height } = image;
          const canvas = Object.assign(document.createElement("canvas"), { width, height });
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image, 0, 0);
          const { data } = ctx.getImageData(0, 0, width, height);
          const getColor = (x, y) =>
            data.slice((y * width + x) * 4, (y * width + x) * 4 + 4).join();
          let isPlainOutside = true;
          for (let y = 0; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
              const isInside = Math.hypot(x + 0.5 - width / 2, y + 0.5 - height / 2) < width * 0.4;
              isPlainOutside &&= isInside || getColor(x, y) === getColor(0, 0);
            }
          }
          const size = `${width}x${height}`;
          return { purpose, sizes, size, cornerAlpha: data[3], isPlainOutside };
        }),
      );
    });
  }

  it("has its size, a full ground on a phone, and a whole stamp in the circle of Android", async () => {
    await openNoonMenu();
    const icons = await readIcons();
    icons.forEach(({ sizes, size }) => assert.equal(size, sizes));
    const iphone = icons.find(({ purpose }) => purpose === "apple-touch-icon");
    const android = icons.find(({ purpose }) => purpose === "maskable");
    assert.equal(iphone.cornerAlpha, 255);
    assert.equal(android.cornerAlpha, 255);
    assert.ok(android.isPlainOutside, "Android cuts the edge of the stamp");
  });

  it("stays the same in the tab by day and by night", async () => {
    await openNoonMenu();
    const getTabIcon = () => page.getAttribute("link[rel=icon]", "href");
    const byDay = await getTabIcon();
    await openPage("?season=winter&hour=23");
    await openMenu();
    assert.equal(await getTabIcon(), byDay);
    assert.match(byDay, /icons\/favicon-32\.png$/);
  });
});
