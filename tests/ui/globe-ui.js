// The Globe view: the drag, the cities, and the way between the globe and the scene.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  START_CITY,
  getServerUrl,
  importInPage,
  openMenu,
  openPage,
  openWindow,
  useTestPage,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

describe("the Globe view", () => {
  // The view that the visitor picked: "globe" or "scene".
  async function getPickedView() {
    const isGlobe = await importInPage(
      "/src/world/globe/globe.js",
      "return module.isGlobeChosen()",
    );
    return isGlobe ? "globe" : "scene";
  }

  function waitForLabel(pattern) {
    return page.waitForFunction(
      (source) =>
        new RegExp(source).test(document.getElementById("background").getAttribute("aria-label")),
      pattern.source,
      { timeout: 3000 },
    );
  }

  // The label of a scene, painted or drawn, at the place. Any place without a name.
  function waitForSceneLabel(placeName = "") {
    return waitForLabel(
      new RegExp(`^(A pixel-art scene for .*${placeName}.*|.*${placeName}.*, in pixel art): `),
    );
  }

  function getAddress() {
    return page.evaluate(() => location.search);
  }

  it("opens with the round button beside the menu button, and goes back into the place with it", async () => {
    await openPage("?hour=12&season=summer");
    const box = await page.locator("#globe-button").boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44, `${box.width} x ${box.height}`);
    await page.getByRole("button", { name: "Up to the globe" }).click();
    assert.match(await getAddress(), /globe/);
    await page.getByRole("button", { name: "Down to the place" }).click();
    await page.getByRole("button", { name: "Up to the globe" }).waitFor();
    await page.waitForFunction(() => !location.search.includes("globe"));
  });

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

  it("shows the Earth with G, and the scene again with its button", async () => {
    await page.keyboard.press("g");
    assert.equal(await getPickedView(), "globe");
    assert.match(await getAddress(), /[?&]globe/);
    await waitForLabel(/^The Earth from space, with a dot on /);

    await page.click("#globe-button");
    assert.equal(await getPickedView(), "scene");
    assert.doesNotMatch(await getAddress(), /[?&]globe/);
    await waitForSceneLabel();
  });

  it("stays after a reload", async () => {
    await page.click("#globe-button");
    await page.reload();
    await openMenu();
    assert.equal(await getPickedView(), "globe");
    await waitForLabel(/^The Earth from space/);
  });

  it("turns with a drag on the Earth, but not with a drag on the menu", async () => {
    // Less motion: no spin after the drag and no turn by itself, so only the drag changes the picture.
    await openPage("?season=winter&hour=12", { reducedMotion: "reduce" });
    await openMenu();
    // A paused clock, so only the drag can change the picture.
    await page.keyboard.press("Space");
    await page.keyboard.press("g");
    // The world map loads after the page. Without it, the globe has no land yet.
    await importInPage("/src/world/globe/world-map.js", "return module.waitForWorldMap()");
    const start = await getStillPicture();

    // The date: no button, so only the menu rule keeps the drag off the globe.
    const date = await page.locator("#menu-date").boundingBox();
    await dragFrom(date.x + 10, date.y + date.height / 2);
    assert.equal(await getStillPicture(), start);

    // The middle of the window is on the Earth.
    await dragFrom(640, 300);
    assert.notEqual(await getStillPicture(), start);
  });

  it("turns with Shift and an arrow key, and the hour stays", async () => {
    await openPage("?season=winter&hour=12", { reducedMotion: "reduce" });
    await openMenu();
    // A paused clock, so only the key can change the picture.
    await page.keyboard.press("Space");
    await page.keyboard.press("g");
    await importInPage("/src/world/globe/world-map.js", "return module.waitForWorldMap()");
    const start = await getStillPicture();
    const hourBefore = await page.getAttribute("#menu-hour", "aria-valuetext");
    await page.keyboard.press("Shift+ArrowRight");
    assert.notEqual(await getStillPicture(), start);
    assert.equal(await page.getAttribute("#menu-hour", "aria-valuetext"), hourBefore);
    // Without Shift, the arrow still moves the hour.
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.getElementById("menu-hour").getAttribute("aria-valuetext").startsWith("13:"),
      null,
      { timeout: 3000 },
    );
  });

  // The button of a city on the globe, by its name.
  function getCity(name) {
    return page.locator(".globe-city", { hasText: name });
  }

  async function openGlobeWithMap(contextOptions) {
    await openPage("?season=winter&hour=12&globe", contextOptions);
    await openMenu();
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
      return {
        isGlobeShown: globeModule.isGlobeShown(),
        isZooming: globeModule.isGlobeZooming(),
        tiltSteps: globeModule.getCameraTiltSteps(),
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
  };
  const GLOBE_AT_REST = {
    isGlobeShown: true,
    isZooming: false,
    tiltSteps: 0,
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
    await waitForSceneLabel("Paris");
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
      // The point of the city is the middle of its button.
      const button = await getCity(city).boundingBox();
      assert.ok(button.width >= 44 && button.height >= 44, `${button.width} x ${button.height}`);
      await page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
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
    // The title shows the city at once, on the globe.
    assert.equal(await page.textContent("#place-text"), "Paris, France");
    assert.equal((await getWayState()).isGlobeShown, true);
    await waitForWayEnd();
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
    // The globe did not jump or turn at the pick, and the scene of Paris faded in.
    const spotAtPick = await page.evaluate(() => window.parisSpotAtPick);
    assert.ok(Math.abs(spotAtPick.x - parisSpot.x) <= 1, `x ${parisSpot.x} to ${spotAtPick.x}`);
    assert.ok(Math.abs(spotAtPick.y - parisSpot.y) <= 1, `y ${parisSpot.y} to ${spotAtPick.y}`);
    assert.equal(await page.evaluate(() => window.nameAtFade), "Paris, France");
    await waitForSceneLabel("Paris");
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
    await waitForSceneLabel(START_CITY.name);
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
    await openMenu();
    await page.keyboard.press("g");
    assert.deepEqual(await getWayState(), GLOBE_AT_REST);
    await page.keyboard.press("g");
    assert.deepEqual(await getWayState(), SCENE_AT_REST);
  });

  it("does not open a city after a drag that starts on it", async () => {
    await openGlobeWithMap({ reducedMotion: "reduce" });
    const box = await getCity("Paris").boundingBox();
    await dragFrom(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(500);
    assert.ok((await page.textContent("#place-text")).startsWith(START_CITY.name));
    await waitForLabel(/^The Earth from space/);
  });

  it("opens a city with the keyboard, at once with less motion", async () => {
    await openGlobeWithMap({ reducedMotion: "reduce" });
    await getCity("Cairo").focus();
    await page.keyboard.press("Enter");
    // No zoom and no sink: the scene shows at once, with the camera at rest.
    const state = await page.evaluate(async () => {
      const globeModule = await import("/src/world/globe/globe.js");
      return { isGlobeShown: globeModule.isGlobeShown(), isZooming: globeModule.isGlobeZooming() };
    });
    assert.deepEqual(state, { isGlobeShown: false, isZooming: false });
    await waitForSceneLabel("Cairo");
    assert.equal(await page.textContent("#place-text"), "Cairo, Egypt");
  });

  it("opens on the globe on a first visit, and does not ask for the location", async () => {
    await openPage("");
    await waitForLabel(/^The Earth from space/);
    // The tools and the tests have values in the address: they open on the scene.
    await page.goto(getServerUrl() + "?hour=12");
    await waitForSceneLabel();
  });

  it("opens a returning visitor on the scene of the saved place", async () => {
    await openPage("");
    await page.evaluate(() =>
      localStorage.setItem("digitalClockPlace", '{"latitude":60.39,"longitude":5.32}'),
    );
    await page.reload();
    await waitForSceneLabel();
    assert.equal(await page.textContent("#place-home-text"), "You are here");
  });

  it("zooms into the visitor's place after a click on Go to my location", async () => {
    await openPage("", { geolocation: { latitude: 35.69, longitude: 139.69 } });
    await waitForLabel(/^The Earth from space/);
    // The visitor says yes to the question of the browser.
    await page.context().grantPermissions(["geolocation"]);
    await page.click("#home-button");
    await waitForSceneLabel();
    await page.waitForSelector('#home-button[aria-current="location"]');
    assert.equal(await getPickedView(), "scene");
    const saved = await page.evaluate(() => localStorage.getItem("digitalClockPlace"));
    assert.deepEqual(JSON.parse(saved), { latitude: 35.69, longitude: 139.69 });
  });

  it("opens the city search beside the round buttons on a phone", async () => {
    await openPage("?globe", { viewport: { width: 390, height: 844 } });
    await page.click("#place");
    const search = await page.locator("#city-search").boundingBox();
    const buttons = await page.locator("#corner").boundingBox();
    assert.ok(search.width > 200, `${search.width} wide`);
    assert.ok(search.x + search.width <= buttons.x, `${search.x + search.width} > ${buttons.x}`);
  });

  // Where Lagos shows now, in CSS pixels.
  function getLagos() {
    return importInPage(
      "/src/world/globe/globe.js",
      "const { x, y } = module.getGlobeSpot(6.45, 3.39); return { x, y }",
    );
  }

  // A fast drag that lets go while it moves. The page makes the events itself, because a busy PC can put any time between 2
  // events of the test browser. busyMs: the page handles the release so much later than it came. Gives if the globe glides
  // on, and where Lagos shows in each frame until it stands still.
  function flick({ right, down, busyMs = 0 }) {
    return page.evaluate(
      async ([moveX, moveY, wait]) => {
        const { getGlobeSpot, isGlobeMoving } = await import("/src/world/globe/globe.js");
        const ball = document.elementFromPoint(640, 330);
        const makeEvent = (type, share) =>
          new PointerEvent(type, {
            pointerId: 1,
            isPrimary: true,
            pointerType: "mouse",
            clientX: 640 + moveX * share,
            clientY: 330 + moveY * share,
            bubbles: true,
          });
        ball.dispatchEvent(makeEvent("pointerdown", 0));
        [0.25, 0.5, 0.75, 1].forEach((share) =>
          ball.dispatchEvent(makeEvent("pointermove", share)),
        );
        const release = makeEvent("pointerup", 1);
        const endMs = performance.now() + wait;
        while (performance.now() < endMs);
        ball.dispatchEvent(release);
        const isGliding = isGlobeMoving();
        const spots = [];
        do {
          // The second frame surely shows the globe as it is after the first one.
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          spots.push(getGlobeSpot(6.45, 3.39));
        } while (isGlobeMoving());
        return { isGliding, spots };
      },
      [right, down, busyMs],
    );
  }

  for (const [when, busyMs] of [
    ["", 0],
    [", also when the page was busy at the release", 300],
  ]) {
    it(`glides on after a drag and never races${when}`, async () => {
      await openGlobeWithMap();
      await page.keyboard.press("Space");
      // One direction at a time: a place that turns far to the side also rises on the screen.
      for (const drag of [
        { right: -80, down: 0 },
        { right: 0, down: 40 },
      ]) {
        const { isGliding, spots } = await flick({ ...drag, busyMs });
        assert.ok(isGliding, "the globe stopped at once");
        const [start, end] = [spots[0], spots.at(-1)];
        const way = `${start.x}, ${start.y} to ${end.x}, ${end.y}`;
        assert.ok(drag.right ? end.x < start.x - 10 : end.y > start.y + 5, way);
        // 60 degrees a second that fall by two thirds in each 0.45 s: 27 degrees at most, 128 pixels on a ball of 272.
        assert.ok(Math.hypot(end.x - start.x, end.y - start.y) < 135, way);
      }
    });
  }

  it("does not glide after a drag with less motion", async () => {
    await openGlobeWithMap({ reducedMotion: "reduce" });
    await page.keyboard.press("Space");
    const start = await getLagos();
    const { isGliding, spots } = await flick({ right: -80, down: 40 });
    assert.ok(spots[0].x < start.x - 40, "the drag did not turn the globe");
    assert.equal(isGliding, false);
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
    await turnAwayAndClick("#menu-now");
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
      () => document.getElementById("menu-hour").getAttribute("aria-valuetext").startsWith("13:"),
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

  // The names of cities that a visitor can see now.
  function getSeenNames() {
    return page.evaluate(async () => {
      const names = [...document.querySelectorAll(".globe-city:not([hidden]) .globe-city-name")];
      await Promise.all(
        names.flatMap((name) => name.getAnimations().map(({ finished }) => finished)),
      );
      return names
        .filter((name) => Number(getComputedStyle(name).opacity) > 0)
        .map((name) => name.textContent)
        .sort();
    });
  }

  function waitForFrame() {
    return page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  }

  it("names the cities with paintings of their own, and another one when the mouse or the focus is on it", async () => {
    await openGlobeWithMap();
    await page.keyboard.press("Space");
    await getStillPicture();
    assert.deepEqual(await getSeenNames(), ["London", "Oslo"]);

    const box = await getCity("Cairo").boundingBox();
    await page.mouse.move(box.x + box.width / 2 + 10, box.y + box.height / 2);
    await waitForFrame();
    assert.deepEqual(await getSeenNames(), ["Cairo", "London", "Oslo"]);
    await page.mouse.move(5, 5);
    await waitForFrame();
    assert.deepEqual(await getSeenNames(), ["London", "Oslo"]);

    await getCity("Madrid").focus();
    await waitForFrame();
    assert.ok((await getSeenNames()).includes("Madrid"));
  });

  it("keeps every name inside the globe and off the other names, all the way around", async () => {
    await openGlobeWithMap({ reducedMotion: "reduce" });
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    // 24 turns of 15 degrees: the whole Earth, so every city passes the edge, where they crowd.
    for (let step = 0; step < 24; step += 1) {
      await page.keyboard.press("Shift+ArrowRight");
      await waitForFrame();
      const wrong = await page.evaluate(async () => {
        const { getGlobeRadius } = await import("/src/world/globe/globe-picture.js");
        const { getCoverScale } = await import("/src/world/drawing/canvas.js");
        // Some room for the padding of a name and for letters that are wider than most.
        const reach = getGlobeRadius() * getCoverScale() + 14;
        const marks = [...document.querySelectorAll(".globe-city:not([hidden])")].map((button) => ({
          button,
          name: button.querySelector(".globe-city-name"),
        }));
        const found = [];
        // Each city in turn is the one with the focus.
        for (const mark of marks) {
          mark.button.focus();
          // The names follow with the next drawing.
          while (!mark.button.classList.contains("pointed")) {
            await new Promise(requestAnimationFrame);
          }
          const seen = marks
            .filter(({ name }) => Number(getComputedStyle(name).opacity) > 0)
            .map(({ name }) => ({ text: name.textContent, box: name.getBoundingClientRect() }));
          if (!seen.some(({ text }) => text === mark.name.textContent)) {
            found.push(`${mark.name.textContent} shows no name`);
          }
          seen.forEach(({ text, box }, index) => {
            const y = (box.top + box.bottom) / 2 - innerHeight / 2;
            const x = Math.max(innerWidth / 2 - box.left, box.right - innerWidth / 2);
            if (Math.hypot(x, y) > reach) {
              found.push(`${text} runs over the edge`);
            }
            for (const other of seen.slice(index + 1)) {
              const isOverlap =
                box.left < other.box.right &&
                other.box.left < box.right &&
                box.top + 6 < other.box.bottom - 6 &&
                other.box.top + 6 < box.bottom - 6;
              if (isOverlap) {
                found.push(`${text} / ${other.text}`);
              }
            }
          });
        }
        return found;
      });
      assert.deepEqual(wrong, [], `after ${step + 1} turns`);
    }
  });

  it("glides to the next step with Shift and an arrow", async () => {
    await openGlobeWithMap();
    await page.keyboard.press("Space");
    await getStillPicture();
    const start = await getLagos();
    // The page watches before the key comes, so it sees the first frame of the turn.
    const watching = page.evaluate(async () => {
      const { getGlobeSpot, isGlobeMoving } = await import("/src/world/globe/globe.js");
      window.isWatching = true;
      while (!isGlobeMoving()) {
        await new Promise(requestAnimationFrame);
      }
      const xs = [];
      while (isGlobeMoving()) {
        xs.push(getGlobeSpot(6.45, 3.39).x);
        await new Promise(requestAnimationFrame);
      }
      return [...xs, getGlobeSpot(6.45, 3.39).x];
    });
    await page.waitForFunction(() => window.isWatching);
    await page.keyboard.press("Shift+ArrowRight");
    const xs = await watching;
    const endX = xs.at(-1);
    assert.ok(endX < start.x - 30, `${start.x} to ${endX}`);
    assert.ok(
      xs.some((x) => x < start.x - 5 && x > endX + 5),
      `it jumped from ${start.x} to ${endX}`,
    );
  });
});

describe("the painted globe", () => {
  // ?webgl=software lets the processor stand in for the graphics card.
  const PAINTED = "?season=winter&hour=12&globe&webgl=software&quality=pixel";

  // Opens the globe, and gives the list of its files that the page asked for. block: a file that does not load.
  async function openPaintedGlobe(block) {
    const files = [];
    await openWindow({ reducedMotion: "reduce" });
    page.on("request", (request) => {
      const file = /\/globe\/([\w-]+\.(?:webp|png))/.exec(request.url());
      if (file !== null) {
        files.push(file[1]);
      }
    });
    await page.route(new RegExp(block ?? "no such file"), (route) => route.abort());
    await page.goto(getServerUrl() + PAINTED);
    return files;
  }

  it("shows over the scene, and goes when a city opens", async () => {
    const files = await openPaintedGlobe();
    await page.waitForSelector(".globe-view:not([hidden])", { state: "attached", timeout: 20000 });
    await importInPage("/src/world/globe/painted-globe.js", "return module.waitForPaintedGlobe()");
    // The map of the coarse globe is not loaded for nothing.
    assert.deepEqual(files.sort(), ["earth.webp", "relief.webp", "seasons.webp"]);
    await page.locator(".globe-city", { hasText: "Oslo" }).press("Enter");
    await page.waitForFunction(() => document.querySelector(".globe-view").hidden);
  });

  it("gives its place to the coarse globe when its maps do not load", async () => {
    const files = await openPaintedGlobe("globe/(first/)?earth\\.webp");
    for (let tries = 0; tries < 100 && !files.includes("world-map.png"); tries++) {
      await page.waitForTimeout(100);
    }
    assert.ok(files.includes("world-map.png"));
    assert.equal(await page.locator(".globe-view:not([hidden])").count(), 0);
  });
});
