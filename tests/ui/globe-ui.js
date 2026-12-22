// The Globe view: the drag, the place card, the cities, and the way between the globe and the scene.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  getOpenTab,
  getServerUrl,
  importInPage,
  openPage,
  useTestPage,
  waitForOpenTab,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

describe("the Globe view", () => {
  // The lit view tab of the panel: "globe" or "scene".
  async function getPickedView() {
    return (await getOpenTab()).replace("tab-", "");
  }

  function waitForLabel(pattern) {
    return page.waitForFunction(
      (source) =>
        new RegExp(source).test(document.getElementById("background").getAttribute("aria-label")),
      pattern.source,
      { timeout: 3000 },
    );
  }

  function getAddress() {
    return page.evaluate(() => location.search);
  }

  // The picture on the canvas, once it has stopped changing.
  async function getStillPicture() {
    let before = null;
    for (let tries = 0; tries < 20; tries++) {
      const picture = await page.evaluate(() => document.getElementById("background").toDataURL());
      if (picture === before) {
        return picture;
      }
      before = picture;
      await page.waitForTimeout(250);
    }
    throw new Error("The globe did not stop changing.");
  }

  async function dragFrom(x, y) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 120, y + 30, { steps: 5 });
    await page.mouse.up();
  }

  it("shows the Earth with G, and the scene again with the Scene tab", async () => {
    await page.keyboard.press("g");
    assert.equal(await getPickedView(), "globe");
    assert.match(await getAddress(), /[?&]globe/);
    await waitForLabel(/^The Earth from space, with a dot on /);

    await page.click("#tab-scene");
    assert.equal(await getPickedView(), "scene");
    assert.doesNotMatch(await getAddress(), /[?&]globe/);
    await waitForLabel(/^A pixel-art scene of /);
  });

  it("stays after a reload", async () => {
    await page.click("#tab-globe");
    await page.reload();
    await page.waitForSelector("#panel:not([hidden])");
    assert.equal(await getPickedView(), "globe");
    await waitForLabel(/^The Earth from space/);
  });

  it("turns with a drag on the Earth, but not with a drag on the panel or the card", async () => {
    // Less motion: no spin after the drag and no turn by itself, so only the drag changes the picture.
    await openPage("?season=winter&hour=12", { reducedMotion: "reduce" });
    await page.waitForSelector("#panel:not([hidden])");
    // A paused clock, so only the drag can change the picture.
    await page.keyboard.press("Space");
    await page.keyboard.press("g");
    // The world map loads after the page. Without it, the globe has no land yet.
    await importInPage("/src/world/globe/world-map.js", "return module.waitForWorldMap()");
    const start = await getStillPicture();

    // The status line: no button, so only the panel rule keeps the drag off the globe.
    const status = await page.locator("#panel-status").boundingBox();
    await dragFrom(status.x + 10, status.y + status.height / 2);
    assert.equal(await getStillPicture(), start);

    // The place card is a box of its own.
    const card = await page.locator("#clock-container").boundingBox();
    await dragFrom(card.x + 4, card.y + card.height / 2);
    assert.equal(await getStillPicture(), start);

    // The middle of the window is on the Earth.
    await dragFrom(640, 300);
    assert.notEqual(await getStillPicture(), start);
  });

  it("turns with Shift and an arrow key, and the hour stays", async () => {
    await openPage("?season=winter&hour=12", { reducedMotion: "reduce" });
    await page.waitForSelector("#panel:not([hidden])");
    // A paused clock, so only the key can change the picture.
    await page.keyboard.press("Space");
    await page.keyboard.press("g");
    await importInPage("/src/world/globe/world-map.js", "return module.waitForWorldMap()");
    const start = await getStillPicture();
    const hourBefore = await page.getAttribute("#panel-hour", "aria-valuetext");
    await page.keyboard.press("Shift+ArrowRight");
    assert.notEqual(await getStillPicture(), start);
    assert.equal(await page.getAttribute("#panel-hour", "aria-valuetext"), hourBefore);
    // Without Shift, the arrow still moves the hour.
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.getElementById("panel-hour").getAttribute("aria-valuetext").startsWith("13:"),
      null,
      { timeout: 3000 },
    );
  });

  // The box of the place card.
  function getCard() {
    return page.evaluate(() => {
      const box = document.getElementById("clock-container").getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    });
  }

  it("moves the clock into the place card in the top right corner, and back in the scene", async () => {
    await page.keyboard.press("g");
    await waitForLabel(/^The Earth from space/);
    const card = await getCard();
    assert.ok(card.right >= 1280 - 40, `the card ends at ${card.right}`);
    assert.ok(card.top <= 40, `the card starts at ${card.top}`);
    assert.ok(card.left > 640, `the card starts at x ${card.left}, in the middle`);

    await page.keyboard.press("g");
    await waitForLabel(/^A pixel-art scene of /);
    const scene = await getCard();
    // In the scene the clock stands in the middle again.
    assert.ok(Math.abs((scene.left + scene.right) / 2 - 640) < 2);
  });

  // The place row above the clock, in the scene or in the card: the buttons and icons that show, in
  // their order, the place name, and the house button with its name for a screen reader, its title,
  // whether it marks the current location, and its background.
  function getPlaceRow() {
    return page.evaluate(() => {
      const house = document.getElementById("place-home");
      return {
        parts: [...document.querySelectorAll("#place-row button, #place-row canvas")]
          .filter((part) => part.checkVisibility())
          .map((part) => part.id),
        placeName: document.getElementById("place-text").textContent,
        house: {
          name: house.querySelector(".visually-hidden").textContent,
          title: house.title,
          current: house.getAttribute("aria-current"),
          background: getComputedStyle(house).backgroundColor,
        },
      };
    });
  }

  // The parts of the place row, the same in the scene and in the card, on every place.
  const PLACE_ROW_PARTS = [
    "place",
    "place-pixels",
    "place-search-icon",
    "place-home",
    "place-home-icon",
  ];
  // The house on another place: its normal look, with no background.
  const GO_HOME = {
    name: "Go to my location",
    title: "Go to my location",
    current: null,
    background: "rgba(0, 0, 0, 0)",
  };
  // The house at home: lit like a picked panel button.
  const YOU_ARE_HERE = {
    name: "You are here",
    title: "You are here",
    current: "location",
    background: "rgb(255, 255, 255)",
  };

  // The middle of the place row from the left, and the top of the clock, in CSS pixels.
  function getRowMiddleAndClockTop() {
    return page.evaluate(() => {
      const row = document.getElementById("place-row").getBoundingClientRect();
      const clock = document.getElementById("clock-pixels").getBoundingClientRect();
      return { rowMiddle: (row.left + row.right) / 2, clockTop: clock.top };
    });
  }

  // Searches Tokyo with the city search and shows it. The geocoding API knows only Tokyo, so the name
  // lookup of the own place after the way home finds nothing and keeps its name.
  async function searchTokyo() {
    const tokyo = { name: "Tokyo", country: "Japan", latitude: 35.69, longitude: 139.69 };
    await page.route(/geocoding-api\.open-meteo\.com/, (route) => {
      const results = route.request().url().includes("Tokyo")
        ? [{ ...tokyo, timezone: "Asia/Tokyo" }]
        : [];
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ results }) });
    });
    await page.click("#place");
    await page.keyboard.type("Tokyo");
    await page.waitForSelector("#city-choices [role=option]");
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => document.getElementById("place-home").title !== "You are here",
    );
    // The mouse leaves the house, so it shows no hover box.
    await page.mouse.move(0, 0);
  }

  // A visitor whose browser gave the location of Bergen, on the scene.
  async function openAtHome() {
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
    await waitForLabel(/^A pixel-art scene of /);
    await page.waitForFunction(
      () => document.getElementById("place-text").textContent === "Bergen, Norway",
    );
  }

  it("shows the house after the place name in the scene, lit with You are here at home", async () => {
    await openAtHome();
    const home = await getPlaceRow();
    assert.deepEqual(home, {
      parts: PLACE_ROW_PARTS,
      placeName: "Bergen, Norway",
      house: YOU_ARE_HERE,
    });
    const homeSpots = await getRowMiddleAndClockTop();
    // A click at home does nothing.
    await page.click("#place-home");
    await page.mouse.move(0, 0);
    assert.deepEqual(await getPlaceRow(), home);

    // On a searched city the house goes home, and the row and the clock stay on their spots.
    await searchTokyo();
    assert.deepEqual(await getPlaceRow(), {
      parts: PLACE_ROW_PARTS,
      placeName: "Tokyo, Japan",
      house: GO_HOME,
    });
    const citySpots = await getRowMiddleAndClockTop();
    assert.ok(
      Math.abs(citySpots.rowMiddle - homeSpots.rowMiddle) <= 0.5,
      JSON.stringify(citySpots),
    );
    assert.equal(citySpots.clockTop, homeSpots.clockTop);
    await page.click("#place-home");
    await page.waitForFunction(
      () => document.getElementById("place-home").title === "You are here",
    );
    assert.equal(await page.textContent("#place-text"), "Bergen, Norway");
  });

  it("shows the same place row in the card as in the scene, at home and on a searched city", async () => {
    await openAtHome();
    await page.mouse.move(0, 0);
    const sceneHome = await getPlaceRow();
    await page.keyboard.press("g");
    await waitForLabel(/^The Earth from space/);
    assert.deepEqual(await getPlaceRow(), sceneHome);
    // A click at home does nothing: the page stays on the globe, on the same place.
    await page.click("#place-home");
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    assert.equal(
      await page.evaluate(() => document.documentElement.classList.contains("globe-shown")),
      true,
    );
    assert.deepEqual(await getPlaceRow(), sceneHome);

    await searchTokyo();
    const cardCity = await getPlaceRow();
    assert.equal(cardCity.placeName, "Tokyo, Japan");
    assert.deepEqual(cardCity.house, GO_HOME);
    // The focus is on the place name after the search, where G is not a key, so the tab switches.
    await page.click("#tab-scene");
    await page.mouse.move(0, 0);
    await waitForLabel(/^A pixel-art scene of /);
    assert.deepEqual(await getPlaceRow(), cardCity);
  });

  it("says Go to my location on the start place of a first visit, in the card", async () => {
    await openPage("?season=winter&hour=12&globe");
    await waitForLabel(/^The Earth from space/);
    assert.deepEqual(await getPlaceRow(), {
      parts: PLACE_ROW_PARTS,
      placeName: "Oslo, Norway",
      house: GO_HOME,
    });
  });

  it("keeps the card at the top on a phone, above the open panel", async () => {
    await openPage("?season=winter&hour=12&globe", { viewport: { width: 390, height: 844 } });
    await page.click("#panel-show");
    const card = await getCard();
    const panelTop = await page.$eval("#panel", (panel) => panel.getBoundingClientRect().top);
    assert.ok(card.top <= 40, `the card starts at ${card.top}`);
    assert.ok(card.bottom <= panelTop, `the card ends at ${card.bottom}, the panel at ${panelTop}`);
    assert.ok(card.left >= 0 && card.right <= 390, `the card is ${card.left} to ${card.right}`);
  });

  // The middle of each line of the card, from left to right in CSS pixels, and the box of the card.
  function getCardLines() {
    return page.evaluate(() => {
      const getMiddle = (id) => {
        const box = document.getElementById(id).getBoundingClientRect();
        return (box.left + box.right) / 2;
      };
      const card = document.getElementById("clock-container").getBoundingClientRect();
      return {
        placeRow: getMiddle("place-row"),
        time: getMiddle("clock-pixels"),
        weather: getMiddle("weather-widget"),
        card: { left: card.left, right: card.right, top: card.top, bottom: card.bottom },
      };
    });
  }

  it("centers every line of the card, and keeps the card on a narrow phone", async () => {
    for (const viewport of [
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
      { width: 320, height: 568 },
    ]) {
      // The longest weather words, so the weather line is the widest line.
      await openPage("?season=winter&hour=12&globe&weather=cloudy&temperature=-10", { viewport });
      await page.waitForSelector("#weather-widget:not([hidden])");
      const lines = await getCardLines();
      const where = `${viewport.width} wide: ${JSON.stringify(lines)}`;
      for (const middle of [lines.time, lines.weather]) {
        assert.ok(Math.abs(middle - lines.placeRow) <= 1, where);
      }
      assert.ok(lines.card.left >= 0 && lines.card.right <= viewport.width, where);
      assert.ok(lines.card.top >= 0 && lines.card.bottom <= viewport.height, where);
    }
  });

  // The middle of the capitals of each canvas in the place row of the card, from the top in CSS
  // pixels. An icon is as high as a capital, with 1 pixel of outline above and below. A text canvas
  // also has the rows of its accents above and its descenders below (see pixel-font.js).
  function getPlaceRowMiddles() {
    return page.evaluate(() => {
      const middles = {};
      for (const id of ["place-pixels", "place-search-icon", "place-home-icon"]) {
        const canvas = document.getElementById(id);
        if (!canvas.checkVisibility()) {
          continue;
        }
        const box = canvas.getBoundingClientRect();
        const pixel = box.height / canvas.height;
        const rowsAbove = Number(canvas.style.getPropertyValue("--rows-above-capitals"));
        middles[id] = box.top + (1 + rowsAbove + 3.5) * pixel;
      }
      return middles;
    });
  }

  it("lines up the icons of the place row with the capitals of the name", async () => {
    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 390, height: 844 },
    ]) {
      // Another place: the name, the search icon and the house button. The own place has the same row.
      await openPage("?season=winter&hour=12&globe", { viewport });
      await waitForLabel(/^The Earth from space/);
      const other = await getPlaceRowMiddles();
      // The visitor's own place, with an accent above a capital, and the lit house.
      await page.route(/bigdatacloud/, (route) =>
        route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ city: "\u00c5s", countryName: "Norway", countryCode: "NO" }),
        }),
      );
      await page.evaluate(() =>
        localStorage.setItem("digitalClockPlace", '{"latitude":59.66,"longitude":10.79}'),
      );
      await page.reload();
      await page.waitForFunction(
        () => document.getElementById("place-text").textContent === "\u00c5s, Norway",
      );
      const own = await getPlaceRowMiddles();
      assert.deepEqual(Object.keys(other), [
        "place-pixels",
        "place-search-icon",
        "place-home-icon",
      ]);
      assert.deepEqual(Object.keys(own), Object.keys(other));
      for (const middles of [other, own]) {
        for (const middle of Object.values(middles)) {
          const where = `${viewport.width} wide: ${JSON.stringify(middles)}`;
          assert.ok(Math.abs(middle - middles["place-pixels"]) <= 0.5, where);
        }
      }
      // The accent of "Ås" does not move the row: the capitals are as high in both cards.
      assert.ok(Math.abs(own["place-pixels"] - other["place-pixels"]) <= 0.5);
    }
  });

  // The room in the box of the place-name button and of the house button, in fine pixels: from each
  // edge of the box to the ink of the name, the magnifier and the house. The ink is the white pixels
  // of each canvas, without the dark outline, so a margin that is off shows here. The first letter
  // stands for the name: a capital with no accent and no descender.
  function getPlaceBoxRooms() {
    return page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.width = "var(--fine-pixel)";
      document.body.append(probe);
      const finePixel = probe.getBoundingClientRect().width;
      probe.remove();

      // The box of the ink of a canvas, on the page. The ink of the first letter ends at the first
      // column with no ink.
      function getInk(canvasId, firstLetterOnly) {
        const canvas = document.getElementById(canvasId);
        const box = canvas.getBoundingClientRect();
        const pixel = box.width / canvas.width;
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        const isInk = (x, y) => {
          const start = (y * canvas.width + x) * 4;
          return data[start] > 200 && data[start + 3] === 255;
        };
        const columns = [...Array(canvas.width).keys()];
        const rows = [...Array(canvas.height).keys()];
        const hasInk = (x) => rows.some((y) => isInk(x, y));
        const left = columns.findIndex(hasInk);
        const right = firstLetterOnly
          ? columns.findIndex((x) => x > left && !hasInk(x))
          : columns.findLastIndex(hasInk) + 1;
        const inkRows = rows.filter((y) => columns.slice(left, right).some((x) => isInk(x, y)));
        return {
          left: box.left + left * pixel,
          right: box.left + right * pixel,
          top: box.top + inkRows[0] * pixel,
          bottom: box.top + (inkRows.at(-1) + 1) * pixel,
        };
      }

      function getRooms(buttonId, ink) {
        const box = document.getElementById(buttonId).getBoundingClientRect();
        return {
          left: (ink.left - box.left) / finePixel,
          right: (box.right - ink.right) / finePixel,
          above: (ink.top - box.top) / finePixel,
          below: (box.bottom - ink.bottom) / finePixel,
        };
      }

      // The name and the magnifier share a box: the name is at its left edge, the magnifier at its
      // right edge.
      const name = getRooms("place", getInk("place-pixels", true));
      const magnifier = getRooms("place", getInk("place-search-icon", false));
      return {
        name: { left: name.left, above: name.above, below: name.below },
        magnifier: { right: magnifier.right, above: magnifier.above, below: magnifier.below },
        house: getRooms("place-home", getInk("place-home-icon", false)),
      };
    });
  }

  it("leaves 3 fine pixels of room around the name, the magnifier and the house in their boxes", async () => {
    // A fine pixel is 3 CSS pixels at 1920 x 1080. At 1366 x 768 it is 2.134, and the browser rounds
    // each box to 1/64 of a CSS pixel, so the room is a little off 3.
    const wrongRooms = [];
    for (const { viewport, tolerance } of [
      { viewport: { width: 1920, height: 1080 }, tolerance: 0.001 },
      { viewport: { width: 1366, height: 768 }, tolerance: 0.05 },
    ]) {
      for (const view of ["scene", "globe"]) {
        await openPage("?season=winter&hour=12" + (view === "globe" ? "&globe" : ""), { viewport });
        await waitForLabel(view === "globe" ? /^The Earth from space/ : /^A pixel-art scene of /);
        const rooms = await getPlaceBoxRooms();
        for (const [part, sides] of Object.entries(rooms)) {
          for (const [side, room] of Object.entries(sides)) {
            if (Math.abs(room - 3) > tolerance) {
              wrongRooms.push(`${view}, ${viewport.width} wide, the ${part}, ${side}: ${room}`);
            }
          }
        }
      }
    }
    assert.deepEqual(wrongRooms, []);
  });

  // The button of a city on the globe, by its name.
  function getCity(name) {
    return page.locator(".globe-city", { hasText: name });
  }

  async function openGlobeWithMap(contextOptions) {
    await openPage("?season=winter&hour=12&globe", contextOptions);
    await page.waitForSelector("#panel:not([hidden])");
    await importInPage("/src/world/globe/world-map.js", "return module.waitForWorldMap()");
  }

  // Notes in the page what the way between the globe and the scene shows in each frame (see
  // globe-transition.js): window.sawFade when the globe and the scene showed together, and
  // window.mostSceneTilt, the most grid steps the camera looked up while the scene was the main picture.
  function watchTheWay() {
    return page.evaluate(async () => {
      const globeModule = await import("/src/world/globe/globe.js");
      window.sawFade = false;
      window.mostSceneTilt = 0;
      const watch = () => {
        const globeShare = globeModule.getGlobeShareOnScreen();
        if (globeShare > 0 && globeShare < 1) {
          window.sawFade = true;
        }
        if (!globeModule.isGlobeShown()) {
          window.mostSceneTilt = Math.max(window.mostSceneTilt, globeModule.getCameraTiltSteps());
        }
        requestAnimationFrame(watch);
      };
      watch();
    });
  }

  // What the page shows of the way between the globe and the scene now.
  function getWayState() {
    return page.evaluate(async () => {
      const globeModule = await import("/src/world/globe/globe.js");
      const cameraModule = await import("/src/world/camera.js");
      return {
        isGlobeShown: globeModule.isGlobeShown(),
        isZooming: globeModule.isGlobeZooming(),
        tiltSteps: globeModule.getCameraTiltSteps(),
        isCameraMoving: cameraModule.isCameraMoving(),
      };
    });
  }

  // waitForFunction does not wait for an async check, so the page waits in a loop of its own.
  function waitForWayEnd() {
    return page.evaluate(async () => {
      const globeModule = await import("/src/world/globe/globe.js");
      const endMs = performance.now() + 5000;
      while (globeModule.isGlobeZooming()) {
        if (performance.now() > endMs) {
          throw new Error("The way between the globe and the scene did not end.");
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    });
  }

  const SCENE_AT_REST = {
    isGlobeShown: false,
    isZooming: false,
    tiltSteps: 0,
    isCameraMoving: false,
  };
  const GLOBE_AT_REST = {
    isGlobeShown: true,
    isZooming: false,
    tiltSteps: 0,
    isCameraMoving: false,
  };

  it("opens the scene of a city after a click on it, with a zoom, a fade and a sink", async () => {
    await openGlobeWithMap();
    await watchTheWay();
    const paris = getCity("Paris");
    await paris.click();
    // The way takes about 2.7 seconds: the globe shows while it zooms.
    const start = await getWayState();
    assert.equal(start.isZooming, true);
    assert.equal(start.isGlobeShown, true);
    await waitForLabel(/^A pixel-art scene of .*Paris/);
    assert.equal(await page.textContent("#place-text"), "Paris, France");
    assert.equal(await getPickedView(), "scene");
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
    // The scene faded in over the globe with the camera up at the sky, and sank down to the normal view.
    assert.equal(await page.evaluate(() => window.sawFade), true);
    assert.ok((await page.evaluate(() => window.mostSceneTilt)) > 30);
  });

  // On a phone the touch areas of near cities overlap: London and Paris are about 8 pixels apart.
  it("opens the city whose dot is nearest to the tap, where touch areas overlap", async () => {
    const taps = [
      { city: "London", place: "London, United Kingdom", width: 390, height: 844 },
      { city: "Paris", place: "Paris, France", width: 390, height: 844 },
      { city: "São Paulo", place: "São Paulo, Brazil", width: 390, height: 844 },
      { city: "Istanbul", place: "Istanbul, Turkey", width: 844, height: 390 },
    ];
    for (const { city, place, width, height } of taps) {
      await openPage("?season=winter&hour=12&globe&city=Oslo", {
        viewport: { width, height },
        hasTouch: true,
      });
      await importInPage("/src/world/globe/world-map.js", "return module.waitForWorldMap()");
      await getCity(city).waitFor();
      const dot = await getCity(city).locator(".globe-city-dot").boundingBox();
      await page.touchscreen.tap(dot.x + dot.width / 2, dot.y + dot.height / 2);
      assert.equal(await page.textContent("#place-text"), place);
    }
  });

  it("picks the city at the click, while the globe stands still, before the scene fades in", async () => {
    await openGlobeWithMap();
    // A paused clock and a still globe, so only the pick could move the globe.
    await page.keyboard.press("Space");
    await getStillPicture();
    // Notes where Paris shows in the first frame after the click, and the place name in the first
    // frame of the fade.
    await page.evaluate(async () => {
      const globeModule = await import("/src/world/globe/globe.js");
      const placeModule = await import("/src/place/place.js");
      window.parisSpotAtPick = null;
      window.nameAtFade = null;
      const watch = () => {
        if (window.parisSpotAtPick === null && placeModule.place.city?.name === "Paris") {
          window.parisSpotAtPick = globeModule.getGlobeSpot(48.85, 2.35);
        }
        if (window.nameAtFade === null && globeModule.getGlobeShareOnScreen() < 1) {
          window.nameAtFade = document.getElementById("place-text").textContent;
        }
        requestAnimationFrame(watch);
      };
      watch();
    });
    const parisSpot = await importInPage(
      "/src/world/globe/globe.js",
      "return module.getGlobeSpot(48.85, 2.35)",
    );
    await getCity("Paris").click();
    // The card shows the city at once, on the globe.
    assert.equal(await page.textContent("#place-text"), "Paris, France");
    assert.equal((await getWayState()).isGlobeShown, true);
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
    // The globe did not jump or turn at the pick, and the scene of Paris faded in.
    const spotAtPick = await page.evaluate(() => window.parisSpotAtPick);
    assert.ok(Math.abs(spotAtPick.x - parisSpot.x) <= 1, `x ${parisSpot.x} to ${spotAtPick.x}`);
    assert.ok(Math.abs(spotAtPick.y - parisSpot.y) <= 1, `y ${parisSpot.y} to ${spotAtPick.y}`);
    assert.equal(await page.evaluate(() => window.nameAtFade), "Paris, France");
    await waitForLabel(/^A pixel-art scene of .*Paris/);
  });

  it("rises out of the scene after G, and zooms out to the globe with the camera still", async () => {
    await importInPage("/src/world/globe/world-map.js", "return module.waitForWorldMap()");
    await watchTheWay();
    await page.keyboard.press("g");
    // The View row follows the press at once. First the camera rises in the scene.
    assert.equal(await getPickedView(), "globe");
    const start = await getWayState();
    assert.equal(start.isZooming, true);
    assert.equal(start.isGlobeShown, false);
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), GLOBE_AT_REST);
    assert.equal(await page.evaluate(() => window.sawFade), true);
    assert.ok((await page.evaluate(() => window.mostSceneTilt)) > 30);
    await waitForLabel(/^The Earth from space/);
    // The city buttons hide on the way, and show again on the still globe.
    assert.equal(await getCity("Paris").isVisible(), true);
  });

  it("zooms into the shown place after G on the globe, and ends in the scene", async () => {
    await openGlobeWithMap();
    await watchTheWay();
    await page.keyboard.press("g");
    assert.equal(await getPickedView(), "scene");
    assert.equal((await getWayState()).isZooming, true);
    // No city button shows while the globe zooms. The buttons hide at the next drawing, which on a slow
    // machine comes after this line, so the test waits for a frame of the zoom with no button.
    await page.waitForFunction(
      async () => {
        const globeModule = await import("/src/world/globe/globe.js");
        const shownButtons = document.querySelectorAll(".globe-city:not([hidden])").length;
        return globeModule.isGlobeZooming() && shownButtons === 0;
      },
      null,
      { timeout: 1000 },
    );
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
    assert.equal(await page.evaluate(() => window.sawFade), true);
    await waitForLabel(/^A pixel-art scene of .*Oslo/);
  });

  it("turns the way back from where it is after a second G", async () => {
    await page.keyboard.press("g");
    await page.waitForTimeout(300);
    await page.keyboard.press("g");
    assert.equal(await getPickedView(), "scene");
    assert.doesNotMatch(await getAddress(), /[?&]globe/);
    // The way back is as long as the way out so far, not a whole new way of 2.7 seconds.
    const backStart = Date.now();
    await waitForWayEnd();
    assert.ok(Date.now() - backStart < 1500, `the way back took ${Date.now() - backStart} ms`);
    assert.deepEqual(await getWayState(), SCENE_AT_REST);

    // 3 presses fast end on the globe.
    await page.keyboard.press("g");
    await page.keyboard.press("g");
    await page.keyboard.press("g");
    await waitForWayEnd();
    assert.equal(await getPickedView(), "globe");
    assert.deepEqual(await getWayState(), GLOBE_AT_REST);
  });

  it("switches the view at once with less motion", async () => {
    await openPage("?season=winter&hour=12", { reducedMotion: "reduce" });
    await page.waitForSelector("#panel:not([hidden])");
    await page.keyboard.press("g");
    assert.deepEqual(await getWayState(), GLOBE_AT_REST);
    await page.keyboard.press("g");
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
  });

  it("does not open a city after a drag that starts on it", async () => {
    await openGlobeWithMap({ reducedMotion: "reduce" });
    const box = await getCity("Paris").boundingBox();
    await dragFrom(box.x + 6, box.y + box.height / 2);
    await page.waitForTimeout(500);
    assert.match(await page.textContent("#place-text"), /^Oslo/);
    await waitForLabel(/^The Earth from space/);
  });

  it("opens a city with the keyboard, at once with less motion", async () => {
    await openGlobeWithMap({ reducedMotion: "reduce" });
    await getCity("Cairo").focus();
    await page.keyboard.press("Enter");
    // No zoom and no sink: the scene shows at once, with the camera at rest.
    const state = await page.evaluate(async () => {
      const cameraModule = await import("/src/world/camera.js");
      const globeModule = await import("/src/world/globe/globe.js");
      return { isGlobeShown: globeModule.isGlobeShown(), isMoving: cameraModule.isCameraMoving() };
    });
    assert.deepEqual(state, { isGlobeShown: false, isMoving: false });
    await waitForLabel(/^A pixel-art scene of .*Cairo/);
    assert.equal(await page.textContent("#place-text"), "Cairo, Egypt");
  });

  it("opens on the globe on a first visit, and does not ask for the location", async () => {
    await openPage("");
    await waitForLabel(/^The Earth from space/);
    // The house after the place name asks for the location.
    assert.equal(await page.isVisible("#place-home"), true);
    // The tools and the tests have values in the address: they open on the scene.
    await page.goto(getServerUrl() + "?hour=12");
    await waitForLabel(/^A pixel-art scene of /);
  });

  it("opens a returning visitor on the scene of the saved place", async () => {
    await openPage("");
    await page.evaluate(() =>
      localStorage.setItem("digitalClockPlace", '{"latitude":60.39,"longitude":5.32}'),
    );
    await page.reload();
    await waitForLabel(/^A pixel-art scene of /);
    assert.equal(await page.isVisible("#place-home"), true);
    assert.equal(await page.getAttribute("#place-home", "title"), "You are here");
  });

  it("zooms into the visitor's place after a click on the house in the card", async () => {
    await openPage("", { geolocation: { latitude: 35.69, longitude: 139.69 } });
    await waitForLabel(/^The Earth from space/);
    // The visitor says yes to the question of the browser.
    await page.context().grantPermissions(["geolocation"]);
    await page.click("#place-home");
    await waitForLabel(/^A pixel-art scene of /);
    await waitForOpenTab("tab-scene");
    const saved = await page.evaluate(() => localStorage.getItem("digitalClockPlace"));
    assert.deepEqual(JSON.parse(saved), { latitude: 35.69, longitude: 139.69 });
  });

  it("spins on a little after a drag, but not with less motion", async () => {
    // A fast drag and a release, then 2 pictures 200 ms apart.
    const getPicturesAfterDrag = async () => {
      await page.keyboard.press("Space");
      const box = { x: 640, y: 300 };
      await page.mouse.move(box.x, box.y);
      await page.mouse.down();
      await page.mouse.move(box.x + 150, box.y, { steps: 3 });
      await page.mouse.up();
      // A few frames, so the last move of the drag is on the canvas.
      await page.waitForTimeout(100);
      const first = await page.evaluate(() => document.getElementById("background").toDataURL());
      await page.waitForTimeout(200);
      const second = await page.evaluate(() => document.getElementById("background").toDataURL());
      return [first, second];
    };
    await openGlobeWithMap();
    const [first, second] = await getPicturesAfterDrag();
    assert.notEqual(first, second, "the globe stopped at once after the drag");

    await openGlobeWithMap({ reducedMotion: "reduce" });
    const [still, stillLater] = await getPicturesAfterDrag();
    assert.equal(still, stillLater, "the globe spun on with less motion");
  });

  // The left edge of the button of a city, in CSS pixels.
  async function getCityX(name) {
    const box = await getCity(name).boundingBox();
    return box.x;
  }

  it("turns back to the place after a jump in time: a time of day and Now", async () => {
    await openGlobeWithMap();
    await page.keyboard.press("Space");
    // ?season= moves the date after the page loads, so the first view is not exactly on the place. A
    // jump to Day gives the view on the place.
    await page.evaluate(() => document.querySelector('[data-jump="day"]').click());
    await getStillPicture();
    const parisX = await getCityX("Paris");
    const turnAwayAndClick = async (selector) => {
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      await getStillPicture();
      assert.notEqual(await getCityX("Paris"), parisX);
      await page.evaluate(
        (buttonSelector) => document.querySelector(buttonSelector).click(),
        selector,
      );
      await page.waitForFunction(
        (startX) => {
          const button = [...document.querySelectorAll(".globe-city")].find((city) =>
            city.textContent.includes("Paris"),
          );
          return Math.abs(button.getBoundingClientRect().x - startX) <= 1;
        },
        parisX,
        { timeout: 3000 },
      );
    };
    // Night is about 12 hours later: without the turn back, the place would be on the far side.
    await turnAwayAndClick('[data-jump="night"]');
    await turnAwayAndClick("#panel-now");
  });

  it("does not turn by itself while the day is paused", async () => {
    await openGlobeWithMap();
    await page.keyboard.press("Space");
    const start = await getStillPicture();
    const parisX = await getCityX("Paris");
    // The old globe turned by itself after 5 seconds with no input.
    await page.waitForTimeout(6000);
    assert.equal(await getStillPicture(), start);
    assert.equal(await getCityX("Paris"), parisX);
  });

  it("turns with the hour: an hour later the land has moved east", async () => {
    await openGlobeWithMap();
    await page.keyboard.press("Space");
    await getStillPicture();
    const parisX = await getCityX("Paris");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.getElementById("panel-hour").getAttribute("aria-valuetext").startsWith("13:"),
      null,
      { timeout: 3000 },
    );
    // 15 degrees of longitude at Paris on a disc of 300 CSS pixels: about 50 pixels to the right.
    await page.waitForFunction(
      (startX) => {
        const button = [...document.querySelectorAll(".globe-city")].find((city) =>
          city.textContent.includes("Paris"),
        );
        return button.getBoundingClientRect().x > startX + 30;
      },
      parisX,
      { timeout: 3000 },
    );
    // An hour back, the globe turns back.
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(
      (startX) => {
        const button = [...document.querySelectorAll(".globe-city")].find((city) =>
          city.textContent.includes("Paris"),
        );
        return Math.abs(button.getBoundingClientRect().x - startX) <= 1;
      },
      parisX,
      { timeout: 3000 },
    );
  });

  it("never lets two city names cover each other, all the way around", async () => {
    await openGlobeWithMap();
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    // 24 turns of 15 degrees: the whole Earth, so every city passes the edge, where they crowd.
    for (let step = 0; step < 24; step += 1) {
      await page.keyboard.press("Shift+ArrowRight");
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      const overlaps = await page.evaluate(() => {
        const names = [...document.querySelectorAll(".globe-city:not([hidden]) .pixel-text")]
          .filter((name) => getComputedStyle(name).visibility !== "hidden")
          .map((name) => ({ city: name.parentElement.title, box: name.getBoundingClientRect() }));
        const found = [];
        names.forEach((a, index) => {
          names.slice(index + 1).forEach((b) => {
            const isOverlap =
              a.box.left < b.box.right &&
              b.box.left < a.box.right &&
              a.box.top < b.box.bottom &&
              b.box.top < a.box.bottom;
            if (isOverlap) {
              found.push(`${a.city} / ${b.city}`);
            }
          });
        });
        return found;
      });
      assert.deepEqual(overlaps, [], `after ${step + 1} turns`);
    }
  });
});
