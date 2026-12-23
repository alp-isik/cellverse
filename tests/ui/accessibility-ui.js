// For screen readers, the keyboard, less motion and weak eyes.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  START_CITY,
  importInPage,
  openMenu,
  openMore,
  openPage,
  useTestPage,
  openNoonMenu,
  reloadPage,
} = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

// Turns a CSS color like "rgba(0, 0, 0, 0.78)" into [red, green, blue, alpha], 0 to 255 and 0 to 1.
function parseColor(cssColor) {
  const numbers = cssColor.match(/[\d.]+/g).map(Number);
  if (numbers.length === 3) {
    numbers.push(1);
  }
  return numbers;
}

// Puts a see-through color over a solid one. Both are [red, green, blue, alpha].
function putOver(top, bottom) {
  const alpha = top[3];
  return [0, 1, 2].map((i) => top[i] * alpha + bottom[i] * (1 - alpha)).concat(1);
}

// The relative luminance of a solid color, by the WCAG formula.
function getLuminance(color) {
  const [red, green, blue] = color.slice(0, 3).map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// The WCAG contrast ratio of two solid colors, from 1 to 21.
function getContrast(first, second) {
  const lighter = Math.max(getLuminance(first), getLuminance(second));
  const darker = Math.min(getLuminance(first), getLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

// The text color of an element and the backgrounds behind it, from the element up to the body. The
// body is left out: the scene is behind the menu, and the test puts the brightest sky there.
function getTextAndBackgrounds(selector) {
  return page.$$eval(selector, (elements) =>
    elements
      .filter(
        (element) =>
          element.checkVisibility() &&
          (element.textContent.trim() !== "" || element.id === "menu-button") &&
          !element.disabled,
      )
      .map((element) => {
        const backgrounds = [];
        for (let part = element; part !== document.body; part = part.parentElement) {
          backgrounds.push(getComputedStyle(part).backgroundColor);
        }
        return {
          text: element.textContent.trim(),
          color: getComputedStyle(element).color,
          backgrounds,
        };
      }),
  );
}

// The contrast of a text on its backgrounds, over a white sky: the worst case for light text.
function getContrastOverWhite({ color, backgrounds }) {
  let behind = [255, 255, 255, 1];
  for (const background of [...backgrounds].reverse()) {
    behind = putOver(parseColor(background), behind);
  }
  return getContrast(putOver(parseColor(color), behind), behind);
}

describe("the scene", () => {
  it("has a text for a screen reader with the place and the season", async () => {
    await openNoonMenu();
    await page.waitForFunction(
      () => document.getElementById("background").getAttribute("aria-label") !== null,
    );
    assert.equal(await page.getAttribute("#background", "role"), "img");
    const label = await page.getAttribute("#background", "aria-label");
    assert.match(label, /winter/);
    assert.ok(label.includes(START_CITY.country), label);
  });
});

describe("the place name", () => {
  it("gives the whole of a long name in the tooltip", async () => {
    await openNoonMenu();
    const longName = "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, United Kingdom";
    await importInPage("/src/place/place.js", "module.place.name = value;", longName);
    await page.waitForFunction(
      (name) => document.getElementById("place").title.includes(name),
      longName,
    );
  });
});

describe("less motion (prefers-reduced-motion)", () => {
  it("does not start a tour from the address, until the visitor starts it", async () => {
    await openPage("?tour=slow&hour=12", { reducedMotion: "reduce" });
    await openMenu();
    await openMore();
    assert.equal(await page.getAttribute('[data-tour=""]', "aria-pressed"), "true");
    await page.click('[data-tour="slow"]');
    assert.equal(await page.getAttribute('[data-tour="slow"]', "aria-pressed"), "true");
  });
});

describe("the menu for screen readers and the keyboard", () => {
  it("gives the hour slider its value as a time", async () => {
    await openNoonMenu();
    const valueText = await page.getAttribute("#menu-hour", "aria-valuetext");
    assert.match(valueText ?? "", /^12:\d\d$/);
  });

  it("turns the single-key shortcuts off and on with Keys, and keeps the choice", async () => {
    await openNoonMenu();
    const isGlobeChosen = () =>
      importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()");
    await openMore();
    await page.click("#menu-keys");
    assert.equal(await page.getAttribute("#menu-keys", "aria-pressed"), "false");
    await page.keyboard.press("g");
    assert.equal(await isGlobeChosen(), false);
    await reloadPage();
    await openMenu();
    await page.keyboard.press("g");
    assert.equal(await isGlobeChosen(), false);
    await openMore();
    await page.click("#menu-keys");
    await page.keyboard.press("g");
    assert.equal(await isGlobeChosen(), true);
  });

  it("moves the hour slider 1 minute per arrow key, also from 01:39", async () => {
    // Space pauses the clock, so only the slider moves the time. At 01:39 (hour 1.65) a rounding
    // error showed 01:38, and the slider could not pass that minute while paused.
    await openPage("?season=winter&hour=1.65");
    await openMenu();
    await page.keyboard.press(" ");
    await page.focus("#menu-hour");
    assert.equal(await page.getAttribute("#menu-hour", "aria-valuetext"), "01:39");
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("ArrowRight");
    }
    await page.waitForFunction(
      () => document.getElementById("menu-hour").getAttribute("aria-valuetext") === "01:41",
    );
  });

  it("closes the city search when Tab leaves it", async () => {
    await openNoonMenu();
    await page.click("#place");
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Tab");
    }
    assert.equal(await page.evaluate(() => document.getElementById("city-search").hidden), true);
    assert.equal(await page.getAttribute("#place", "aria-expanded"), "false");
  });

  it("gives the place name of a picked city at once, when the focus goes back to it, and the keys work there", async () => {
    await openNoonMenu();
    const tokyo = { name: "Tokyo", country: "Japan", latitude: 35.69, longitude: 139.69 };
    await page.route(/geocoding-api\.open-meteo\.com/, (route) =>
      route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ results: [{ ...tokyo, timezone: "Asia/Tokyo" }] }),
      }),
    );
    await page.click("#place");
    await page.keyboard.insertText("Tokyo");
    await page.waitForSelector("#city-choices [role=option]");
    await page.keyboard.press("Enter");
    const [focusId, name] = await page.evaluate(() => [
      document.activeElement.id,
      document.getElementById("place-text").textContent,
    ]);
    assert.equal(focusId, "place");
    assert.match(name, /^Tokyo/);
    // The shortcut keys work at once, with the focus still on the place name.
    await page.keyboard.press("h");
    assert.equal(await page.isVisible("#menu"), true);
  });

  it("keeps the top of the menu on a low screen (320 x 256)", async () => {
    await openPage("?season=winter&hour=12", { viewport: { width: 320, height: 256 } });
    await page.waitForSelector("#background[aria-label]", { state: "attached" });
    await openMenu();
    const top = await page.$eval("#menu", (menu) => menu.getBoundingClientRect().top);
    assert.ok(top >= 0, `the menu starts at ${top} px`);
  });

  it("shows a focus ring in Windows High Contrast, where shadows are removed", async () => {
    await openNoonMenu();
    await page.emulateMedia({ forcedColors: "active" });
    await openMore();
    await page.focus("#menu-keys");
    // Outside High Contrast the outline is see-through; there the system gives it a color.
    const [style, color] = await page.$eval("#menu-keys", (button) => {
      const outline = getComputedStyle(button);
      return [outline.outlineStyle, outline.outlineColor];
    });
    assert.equal(style, "solid");
    assert.notEqual(color, "rgba(0, 0, 0, 0)");
  });

  it("does not use a key typed in the city search as a shortcut", async () => {
    await openNoonMenu();
    await page.click("#place");
    // The search box is no part of the menu, so the menu closes. H would open it.
    await page.keyboard.type("hg");
    assert.equal(await page.isVisible("#menu"), false);
    assert.equal(
      await importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()"),
      false,
    );
  });

  it("makes the text twice as big at 200 % browser zoom", async () => {
    // Browser zoom gives a CSS pixel more screen pixels, and the page fewer CSS pixels.
    const getTextSize = async (zoom) => {
      await openPage("?season=winter&hour=12", {
        viewport: { width: 1920 / zoom, height: 1080 / zoom },
        deviceScaleFactor: zoom,
      });
      await openMenu();
      const cssSize = await page.$eval("#menu-date", (date) =>
        parseFloat(getComputedStyle(date).fontSize),
      );
      return cssSize * zoom;
    };
    const normalSize = await getTextSize(1);
    const zoomedSize = await getTextSize(2);
    assert.ok(
      zoomedSize >= normalSize * 1.99,
      `${normalSize} px at 100 %, ${zoomedSize} px at 200 %`,
    );
  });
});

describe("the menu colors", () => {
  it("give every text a contrast of at least 4.5 (WCAG AA), also over a white sky", async () => {
    await openNoonMenu();
    // The first page, More, About with the credits, and the globe.
    for (const button of [null, "#menu-more", "#about-button", "#menu-back", "#globe-button"]) {
      if (button !== null) {
        await page.click(button);
      }
      const texts = await getTextAndBackgrounds(
        "#menu button, #menu .key, #menu .menu-hint, #menu .menu-label, #menu-date, .menu-credits li",
      );
      const weak = texts
        .map((text) => ({ text: text.text, contrast: getContrastOverWhite(text) }))
        .filter((text) => text.contrast < 4.5);
      assert.deepEqual(weak, [], `${button}: text with too little contrast`);
    }
  });

  it("keep a button that is not picked, and the menu button, readable under the mouse", async () => {
    await openNoonMenu();
    for (const selector of ['[data-jump="dusk"]', "#menu-button"]) {
      if (selector === "#menu-button") {
        await page.keyboard.press("h");
      }
      await page.hover(selector);
      const [text] = await getTextAndBackgrounds(selector);
      assert.ok(getContrastOverWhite(text) >= 4.5, `${selector}: ${getContrastOverWhite(text)}`);
    }
  });
});
