// The menu: its rows, the keys, More and About, and how it opens, closes and rests.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  getServerUrl,
  importInPage,
  openMenu,
  openMore,
  openPage,
  openWindow,
  useTestPage,
  waitForMenu,
  waitForWinterDate,
  openNoonMenu,
  reloadPage,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const isGlobeChosen = () =>
  importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()");
const getPicked = (name) =>
  page.getAttribute(`#menu [data-${name}][aria-pressed="true"]`, `data-${name}`);

describe("the keys", () => {
  it("go up to the globe and back down with G", async () => {
    await openNoonMenu();
    await page.keyboard.press("g");
    assert.equal(await isGlobeChosen(), true);
    await page.keyboard.press("g");
    assert.equal(await isGlobeChosen(), false);
  });

  it("moves 1 hour with Left and Right on the globe, and does nothing with Up and Down there", async () => {
    await openNoonMenu();
    await page.keyboard.press("Space");
    await page.keyboard.press("g");
    await page.keyboard.press("ArrowDown");
    assert.equal(await getPicked("weather"), "");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      () => document.getElementById("menu-hour").getAttribute("aria-valuetext").startsWith("13:"),
      null,
      { timeout: 3000 },
    );
  });

  it("does nothing with the keys of the seasons and the tour on the globe", async () => {
    await openNoonMenu();
    await page.keyboard.press("g");
    const seasonBefore = await importInPage(
      "/src/core/test-values.js",
      'return module.getTestValue("season")',
    );
    await page.keyboard.press("2");
    await page.keyboard.press("t");
    assert.equal(
      await importInPage("/src/core/test-values.js", 'return module.getTestValue("season")'),
      seasonBefore,
    );
    assert.equal(await page.getAttribute('[data-tour=""]', "aria-pressed"), "true");
  });

  it("steps the weather with Up and Down, and the hour stays", async () => {
    await openNoonMenu();
    const hourBefore = await page.getAttribute("#menu-hour", "aria-valuetext");
    assert.equal(await getPicked("weather"), "");
    await page.keyboard.press("ArrowDown");
    assert.equal(await getPicked("weather"), "clear");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    // Around at the start: the last weather button the place has.
    const lastWeather = await page.$$eval("[data-weather]:not([hidden])", (buttons) =>
      buttons.at(-1).getAttribute("data-weather"),
    );
    assert.equal(await getPicked("weather"), lastWeather);
    assert.equal(await page.getAttribute("#menu-hour", "aria-valuetext"), hourBefore);
  });

  it("moves the hour with Right", async () => {
    await openNoonMenu();
    assert.match(await page.textContent("#clock-text"), /^12:/);
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() =>
      document.getElementById("clock-text").textContent.startsWith("13:"),
    );
  });
});

describe("the page of the menu", () => {
  const getShown = (...selectors) =>
    Promise.all(selectors.map((selector) => page.isVisible(selector)));

  it("makes a snowy night in 3 clicks, and Back to now takes all of it back", async () => {
    await openPage("?city=Oslo");
    await openMenu();
    assert.equal(await page.isVisible("#menu-now"), false);
    await page.click('[data-jump="night"]');
    await page.click('[data-season="winter"]');
    await page.click('[data-weather="snow"]');
    assert.equal(await getPicked("jump"), "night");
    assert.equal(await getPicked("season"), "winter");
    await page.waitForFunction(
      () =>
        document.getElementById("weather-text").textContent.startsWith("Snow") &&
        document.getElementById("clock-text").textContent.startsWith("01:"),
    );
    await page.click("#menu-now");
    assert.equal(await page.isVisible("#menu-now"), false);
    assert.equal(await getPicked("jump"), "now");
    assert.equal(await getPicked("weather"), "");
    assert.equal(
      await importInPage(
        "/src/core/test-values.js",
        'return module.getTestValue("season") ?? module.getTestValue("weather")',
      ),
      null,
    );
  });

  it("copies the link of the place, and opens the phone's own list of apps", async () => {
    const CAIRO = `{ name: "Cairo", country: "Egypt", latitude: 30.06, longitude: 31.25, timezone: "Africa/Cairo" }`;
    const pickCairo = () => importInPage("/src/ui/city-search.js", `module.pickCity(${CAIRO})`);
    const link = "?city=Cairo&near=30.06,31.25";
    await openPage("?quality=pixel", { permissions: ["clipboard-read", "clipboard-write"] });
    await openMenu();
    assert.equal((await page.textContent("#menu-share")).trim(), "Share");
    await pickCairo();
    await page.click("#menu-share >> text=Share Cairo");
    await page.waitForSelector("#menu-share >> text=Link copied");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(copied, getServerUrl() + link);
    await page.waitForSelector("#menu-share >> text=Share Cairo", { timeout: 5000 });

    await openWindow({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await page.addInitScript(() => {
      navigator.share = async (data) => {
        window.shared = data;
      };
    });
    await page.goto(getServerUrl() + "?hour=12");
    await openMenu();
    await pickCairo();
    await page.click("#menu-share >> text=Share Cairo");
    const shared = await page.evaluate(() => window.shared);
    assert.equal(shared.url, getServerUrl() + link);
    assert.match(shared.title, /^Cairo, Egypt/);
  });

  it("offers Back to now after a change of each kind, and the row does not move", async () => {
    await openPage("?city=Oslo");
    await openMenu();
    const getRowTop = async () => (await page.locator("#time-row").boundingBox()).y;
    const top = await getRowTop();
    const changes = [
      () => page.click('[data-jump="day"]'),
      () => page.click('[data-season="summer"]'),
      () => page.click('[data-weather="rain"]'),
      () => page.keyboard.press("t"),
      () => page.keyboard.press("ArrowRight"),
    ];
    for (const [i, change] of changes.entries()) {
      await change();
      await page.waitForSelector("#menu-now", { timeout: 2000 });
      assert.equal(await getRowTop(), top, `change ${i}`);
      await page.click("#menu-now");
      await page.waitForSelector("#menu-now", { state: "hidden", timeout: 2000 });
    }
  });

  it("has no button for a season or a weather that the place never has", async () => {
    await openNoonMenu();
    await importInPage(
      "/src/ui/city-search.js",
      `module.pickCity({ name: "Singapore", country: "Singapore", country_code: "SG", latitude: 1.29,
        longitude: 103.85, population: 5638700, timezone: "Asia/Singapore" })`,
    );
    await page.waitForSelector('[data-weather="snow"]', { state: "hidden", timeout: 5000 });
    assert.deepEqual(await getShown('[data-weather="rain"]', '[data-season="winter"]'), [
      true,
      false,
    ]);
  });

  it("hides the season and the weather on the globe, and says how to turn it", async () => {
    await openNoonMenu();
    const parts = ['[data-season="winter"]', '[data-weather=""]', ".globe-only", "#day-line"];
    assert.deepEqual(await getShown(...parts), [true, true, false, true]);
    await page.click("#globe-button");
    await page.waitForSelector(".globe-only");
    assert.deepEqual(await getShown(...parts), [false, false, true, true]);
  });

  it("ends the tour when the globe opens", async () => {
    await openNoonMenu();
    await page.keyboard.press("t");
    assert.equal(await getPicked("tour"), "slow");
    await page.click("#globe-button");
    await page.waitForFunction(
      () => document.querySelector('[data-tour=""]').getAttribute("aria-pressed") === "true",
    );
  });

  it("opens More and goes back, with the focus on the button of the other page", async () => {
    await openNoonMenu();
    const getFocusId = () => page.evaluate(() => document.activeElement.id);
    assert.deepEqual(await getShown("#menu-keys", "#day-line"), [false, true]);
    await page.focus("#menu-more");
    await page.keyboard.press("Enter");
    assert.deepEqual(await getShown("#menu-keys", "#day-line"), [true, false]);
    assert.equal(await getFocusId(), "menu-back");
    await page.keyboard.press("Enter");
    assert.deepEqual(await getShown("#menu-keys", "#day-line"), [false, true]);
    assert.equal(await getFocusId(), "menu-more");
  });

  it("keeps its height on both pages, also with About open, so nothing jumps", async () => {
    await openNoonMenu();
    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 1280, height: 720 },
      { width: 844, height: 390 },
      { width: 390, height: 844 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(viewport);
      const heights = [];
      for (const button of ["#menu-more", "#about-button", "#about-button", "#menu-back"]) {
        await page.click(button);
        heights.push((await page.locator("#menu").boundingBox()).height);
      }
      assert.equal(new Set(heights).size, 1, `${viewport.width} wide: ${heights.join(", ")}`);
    }
  });

  it("starts and ends every row at the same edges, on a desktop and on a phone", async () => {
    await openNoonMenu();
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
      { width: 320, height: 640 },
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(300);
      const { lefts, rights } = await page.evaluate(() => {
        const getBox = (selector) =>
          document.querySelector(`#menu ${selector}`).getBoundingClientRect();
        return {
          lefts: ["#menu-date", ".night", '[data-jump="now"]', '[data-season="spring"]']
            .concat('[data-weather=""]')
            .map((selector) => getBox(selector).left),
          rights: ["#menu-now", ".night", '[data-jump="night"]', '[data-season="winter"]'].map(
            (selector) => getBox(selector).right,
          ),
        };
      });
      for (const edges of [lefts, rights]) {
        const away = Math.max(...edges) - Math.min(...edges);
        assert.ok(away < 1, `${viewport.width} wide: ${edges.join(", ")}`);
      }
    }
  });

  it("shows every row without a scroll on a laptop, a phone and a phone on its side", async () => {
    await openNoonMenu();
    for (const viewport of [
      { width: 1366, height: 768 },
      { width: 1280, height: 600 },
      { width: 390, height: 844 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(viewport);
      const hidden = await page.$eval("#menu", (menu) => menu.scrollHeight - menu.clientHeight);
      assert.ok(hidden <= 0, `${viewport.width} wide: ${hidden} pixels are cut off`);
    }
  });
});

describe("the round buttons", () => {
  it("each have a name, room for a finger, and their word on focus", async () => {
    await openNoonMenu();
    await page.keyboard.press("h");
    for (const name of ["Go to my location", "Up to the globe", "Sound", "Menu"]) {
      const button = page.getByRole("button", { name, exact: true });
      const { width, height } = await button.boundingBox();
      assert.ok(width >= 44 && height >= 44, `${name}: ${width} x ${height}`);
      await button.focus();
      const word = await button.evaluate((element) => {
        const { content, visibility } = getComputedStyle(element, "::after");
        return { content, visibility };
      });
      assert.deepEqual(word, { content: `"${name}"`, visibility: "visible" });
    }
  });

  it("stay on the screen under the open menu on a phone", async () => {
    await openNoonMenu();
    await page.setViewportSize({ width: 320, height: 640 });
    for (const id of ["home-button", "globe-button", "sound-button", "menu-button"]) {
      const isOnTop = await page.evaluate((buttonId) => {
        const button = document.getElementById(buttonId);
        const { x, y, width, height } = button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      }, id);
      assert.equal(isOnTop, true, id);
    }
  });
});

describe("the time format", () => {
  it("writes the clock and the menu in 12 or 24 hours at once, and keeps the pick after a reload", async () => {
    await openNoonMenu();
    // A still clock, so a new minute cannot change the texts between the reads.
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    await openMore();
    assert.equal(await page.getAttribute('[data-time-format="auto"]', "aria-pressed"), "true");
    await page.click('[data-time-format="12h"]');
    assert.equal(await page.getAttribute('[data-time-format="12h"]', "aria-pressed"), "true");
    await page.waitForFunction(() =>
      / [AP]M$/.test(document.getElementById("clock-text").textContent),
    );
    assert.match(await page.textContent("#clock-text"), /^12:\d\d:\d\d PM$/);
    assert.match(
      await page.textContent("#menu-sun-times"),
      /^sunrise \d+:\d\d AM, sunset \d+:\d\d PM$/,
    );
    assert.match(await page.getAttribute("#menu-hour", "aria-valuetext"), /^12:\d\d PM$/);
    assert.match(await page.textContent("#day-line"), /12 AM.*12 PM.*12 AM/);

    await page.click('[data-time-format="24h"]');
    await page.waitForFunction(() => !/M$/.test(document.getElementById("clock-text").textContent));
    assert.match(await page.textContent("#clock-text"), /^12:\d\d:\d\d$/);
    assert.doesNotMatch(await page.textContent("#day-line"), /[AP]M/);

    await page.click('[data-time-format="12h"]');
    await reloadPage();
    await openMenu();
    await page.waitForFunction(() =>
      / [AP]M$/.test(document.getElementById("clock-text").textContent),
    );
    assert.equal(await page.getAttribute('[data-time-format="12h"]', "aria-pressed"), "true");
  });

  it("follows the browser language with Auto in a time zone with no country, and picks with Enter and Space", async () => {
    await openPage("?season=winter&hour=15.75", { locale: "en-US", timezoneId: "UTC" });
    await openMenu();
    await page.waitForFunction(() =>
      / PM$/.test(document.getElementById("clock-text").textContent),
    );
    await openMore();
    await page.focus('[data-time-format="24h"]');
    await page.keyboard.press("Enter");
    await page.waitForFunction(() =>
      /^15:/.test(document.getElementById("clock-text").textContent),
    );
    // Tab goes from 24 h to 12 h, and Space picks it.
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.timeFormat), "12h");
    await page.keyboard.press(" ");
    assert.equal(await page.getAttribute('[data-time-format="12h"]', "aria-pressed"), "true");
    await page.click('[data-time-format="auto"]');
    await page.waitForFunction(() =>
      / PM$/.test(document.getElementById("clock-text").textContent),
    );
  });

  it("starts with Auto when the saved pick has a wrong shape", async () => {
    await openNoonMenu();
    await page.evaluate(() => localStorage.setItem("pixel-window-time-format", '"13h"'));
    await reloadPage();
    await openMenu();
    assert.equal(await page.getAttribute('[data-time-format="auto"]', "aria-pressed"), "true");
    assert.match(await page.textContent("#clock-text"), /^\d\d:\d\d:\d\d$/);
  });

  it("fits, with every other row, on a small phone", async () => {
    await openNoonMenu();
    await page.setViewportSize({ width: 320, height: 568 });
    // The last click opens About, so the credits are checked too.
    for (const button of ["#menu-back", "#menu-more", "#about-button"]) {
      if (await page.isVisible(button)) {
        await page.click(button);
      }
      const { boxRight, widestRight } = await page.evaluate(() => {
        const parts = [
          ...document.querySelectorAll(
            ".menu-page:not([hidden]) :is(.menu-choices > *, #weather-row > *, .menu-row > *, .credit)",
          ),
        ];
        return {
          boxRight: document.querySelector("#menu").getBoundingClientRect().right,
          widestRight: Math.max(...parts.map((part) => part.getBoundingClientRect().right)),
        };
      });
      assert.ok(
        widestRight <= boxRight,
        `${button}: a row ends at ${widestRight}, the box at ${boxRight}`,
      );
    }
  });
});

describe("About", () => {
  it("shows the credits in place of the rows, and About stays in its place", async () => {
    await openNoonMenu();
    await openMore();
    const getAboutTop = () =>
      page.evaluate(() => document.getElementById("about-button").getBoundingClientRect().top);
    const topClosed = await getAboutTop();
    // Enter on About opens it, and the focus stays on it.
    await page.focus("#about-button");
    await page.keyboard.press("Enter");
    assert.equal(await page.getAttribute("#about-button", "aria-expanded"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "about-button");
    assert.equal(await page.isVisible("#menu-keys"), false);
    assert.match(await page.textContent("#about-credits"), /OpenStreetMap/);
    assert.equal(await getAboutTop(), topClosed);
    // The credits link to their sources.
    const links = await page.$$eval("#about-credits a", (anchors) => anchors.length);
    assert.equal(links, 10);
    await page.keyboard.press("Enter");
    assert.equal(await page.isVisible("#menu-keys"), true);
    assert.equal(await page.isVisible("#about-credits"), false);
  });
});

describe("the menu while the time runs", () => {
  // The 12 h pick gives the longest times ("12:57 AM").
  it("keeps its place and its rows, on a laptop and on a phone", async () => {
    await openPage("?climate=tropical&season=summer&scene=rainforest&hour=12", {
      timezoneId: "Europe/Oslo",
    });
    await openMenu();
    await importInPage("/src/ui/visitor-format.js", 'module.setTimeFormat("12h")');
    // 1 and 2 digit days and hours, and every time of day.
    const moments = [];
    for (const day of ["2026-04-28", "2026-05-01", "2026-09-30"]) {
      for (const time of ["00:30", "04:30", "06:40", "12:10", "21:00", "23:40"]) {
        moments.push(`${day}T${time}:00+02:00`);
      }
    }
    for (const viewport of [
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(viewport);
      const results = await page.evaluate(async (times) => {
        const time = await import("/src/core/time.js");
        const { showTimeRow } = await import("/src/ui/menu/time-row.js");
        time.setPageSpeed(0);
        return times.map((moment) => {
          time.setPageTime(new Date(moment));
          showTimeRow();
          return {
            text:
              document.getElementById("menu-date").textContent +
              document.getElementById("menu-hour").getAttribute("aria-valuetext"),
            tops: ["menu", "time-row", "weather-row"]
              .map((id) => document.getElementById(id).getBoundingClientRect().top)
              .join(),
          };
        });
      }, moments);
      assert.equal(new Set(results.map(({ text }) => text)).size, moments.length);
      assert.equal(
        new Set(results.map(({ tops }) => tops)).size,
        1,
        `${viewport.width} wide: ${results.map(({ text, tops }) => `${text} ${tops}`).join("\n")}`,
      );
    }
  });
});

// After 5 seconds with no mouse, touch or key, the button of the closed menu fades out of sight. The open menu closes
// after 15 seconds (see menu-rest.js).
describe("the menu at rest", () => {
  function isResting() {
    return page.evaluate(() => document.body.classList.contains("resting"));
  }

  function waitForRest() {
    return page.waitForFunction(() => document.body.classList.contains("resting"), null, {
      timeout: 8000,
    });
  }

  it("closes with no input, then its button fades out, and a mouse move brings the button back", async () => {
    await openNoonMenu();
    await page.mouse.move(100, 100);
    await page.waitForFunction(() => document.getElementById("menu").hidden, null, {
      timeout: 18000,
    });
    await waitForRest();
    await page.mouse.move(200, 200);
    assert.equal(await isResting(), false);
    assert.equal(await page.isVisible("#menu"), false);
  });

  it("opens with one tap on its faded button", async () => {
    await openPage("?season=winter&hour=12", { hasTouch: true });
    await waitForRest();
    const box = await page.locator("#menu-button").boundingBox();
    const middle = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(...middle);
    assert.equal(await isResting(), false);
    assert.equal(await page.isVisible("#menu"), true);
  });

  it("starts at rest in an installed app (full screen, no browser bars)", async () => {
    await openWindow();
    // Chrome cannot emulate the display mode of an installed app, so the page is told it runs as one.
    await page.addInitScript(() => {
      const realMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        if (query.includes("display-mode: fullscreen")) {
          return { matches: true };
        }
        return realMatchMedia(query);
      };
    });
    await page.goto(getServerUrl() + "?season=winter&hour=12");
    await waitForMenu();
    assert.equal(await isResting(), true);
  });

  it("stays while the keyboard focus is in it", async () => {
    await openNoonMenu();
    await page.focus('[data-jump="day"]');
    await page.keyboard.press("Tab");
    const isFocusInMenu = await page.evaluate(() =>
      document.getElementById("menu").contains(document.activeElement),
    );
    assert.equal(isFocusInMenu, true);
    await page.waitForTimeout(16500);
    assert.equal(await page.isVisible("#menu"), true);
    assert.equal(await isResting(), false);
  });
});

describe("opening and closing the menu", () => {
  it("starts closed, and H and Escape close it, with the focus on its button", async () => {
    await openNoonMenu();
    await reloadPage();
    await waitForMenu();
    assert.equal(await page.isVisible("#menu"), false);
    await page.keyboard.press("h");
    assert.equal(await page.isVisible("#menu"), true);
    assert.equal(await page.getAttribute("#menu-button", "aria-expanded"), "true");
    await page.focus('[data-jump="day"]');
    await page.keyboard.press("Escape");
    assert.equal(await page.isVisible("#menu"), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), "menu-button");
    await page.keyboard.press("h");
    await page.keyboard.press("h");
    assert.equal(await page.isVisible("#menu"), false);
  });

  it("closes with a press on the picture", async () => {
    await openNoonMenu();
    await page.mouse.click(500, 200);
    assert.equal(await page.isVisible("#menu"), false);
  });
});

describe("an old link", () => {
  it("with a display mode, a cell size, a camera or the drawn world changes nothing", async () => {
    await openNoonMenu();
    const errors = [];
    const getPage = () =>
      page.evaluate(() => ({
        menu: document.getElementById("menu").innerText.replace(/\d\d:\d\d/g, ""),
        canvases: [...document.querySelectorAll("canvas")].map(({ id }) => id),
      }));
    const before = await getPage();
    await openPage(
      "?season=winter&hour=12&mode=ascii&cell=3&frame=off&painted=off&cam=1.5&camera=drift&life=all",
    );
    page.on("pageerror", (error) => errors.push(error.message));
    await openMenu();
    await waitForWinterDate();
    assert.deepEqual(await getPage(), before);
    assert.deepEqual(errors, []);
  });
});

describe("the row of the quality", () => {
  // The tests run without the graphics card.
  it("says when only the coarse picture is there", async () => {
    await openNoonMenu();
    await openMore();
    assert.equal(await page.getAttribute('[data-quality="pixel"]', "aria-pressed"), "true");
    assert.equal(await page.isDisabled('[data-quality="fine"]'), true);
  });
});

describe("the sound button", () => {
  const isOn = async () => (await page.getAttribute("#sound-button", "aria-pressed")) === "true";

  it("turns the sound on and off with a click or with A, and is off at every start", async () => {
    await openNoonMenu();
    assert.equal(await isOn(), false);
    await page.click("#sound-button");
    assert.equal(await isOn(), true);
    await page.keyboard.press("a");
    assert.equal(await isOn(), false);
    await page.keyboard.press("a");
    assert.equal(await isOn(), true);
    await reloadPage();
    assert.equal(await isOn(), false);
  });

  it("has a name, and room for a finger", async () => {
    await openNoonMenu();
    const button = page.getByRole("button", { name: "Sound", exact: true });
    const { width, height } = await button.boundingBox();
    assert.ok(width >= 44 && height >= 44, `${width} x ${height}`);
  });

  it("fades out with the menu button", async () => {
    await openNoonMenu();
    const waitForOpacity = (opacity) =>
      page.waitForFunction(
        (value) => getComputedStyle(document.getElementById("corner")).opacity === value,
        opacity,
        { timeout: 9000 },
      );
    // A click on the picture closes the menu. Escape would leave the focus on its button, which keeps the buttons there.
    await page.mouse.click(500, 200);
    await waitForOpacity("0");
    await page.mouse.move(200, 200);
    await waitForOpacity("1");
  });
});
