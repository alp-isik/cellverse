// For screen readers, the keyboard, less motion and weak eyes.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getOpenTab, importInPage, openPage, useTestPage } = require("./test-page.js");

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
// body is left out: the scene is behind the panel, and the test puts the brightest sky there.
function getTextAndBackgrounds(selector) {
  return page.$$eval(selector, (elements) =>
    elements
      .filter(
        (element) =>
          element.checkVisibility() && element.textContent.trim() !== "" && !element.disabled,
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
    await page.waitForFunction(
      () => document.getElementById("background").getAttribute("aria-label") !== null,
    );
    assert.equal(await page.getAttribute("#background", "role"), "img");
    const label = await page.getAttribute("#background", "aria-label");
    assert.match(label, /winter/);
    assert.match(label, /Norway/);
    assert.equal(await page.getAttribute("#cells", "aria-hidden"), "true");
  });
});

describe("the place name", () => {
  it("is easy to read on a bright sky: a dark outline around every lit pixel", async () => {
    const pixels = await page.evaluate(() => {
      const canvas = document.getElementById("place-pixels");
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      return { width: canvas.width, height: canvas.height, data: Array.from(data) };
    });
    const getPixel = (x, y) => {
      if (x < 0 || y < 0 || x >= pixels.width || y >= pixels.height) {
        return [0, 0, 0, 0];
      }
      const start = (y * pixels.width + x) * 4;
      return pixels.data.slice(start, start + 4);
    };
    const isLit = (pixel) => pixel[0] > 200 && pixel[3] === 255;
    let weakEdges = 0;
    let litPixels = 0;
    for (let y = 0; y < pixels.height; y += 1) {
      for (let x = 0; x < pixels.width; x += 1) {
        if (!isLit(getPixel(x, y))) {
          continue;
        }
        litPixels += 1;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const next = getPixel(x + dx, y + dy);
          if (isLit(next)) {
            continue;
          }
          // The pixel next to the text, over a white sky, against the white text.
          const edge = putOver([next[0], next[1], next[2], next[3] / 255], [255, 255, 255, 1]);
          if (getContrast(edge, [255, 255, 255, 1]) < 4.5) {
            weakEdges += 1;
          }
        }
      }
    }
    assert.ok(litPixels > 0, "no text drawn");
    assert.equal(weakEdges, 0, "edges of the text with too little contrast on a white sky");
  });

  it("gives the whole of a long name in the tooltip", async () => {
    const longName = "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, United Kingdom";
    await importInPage("/src/place/place.js", "module.place.name = value;", longName);
    await page.waitForFunction(
      (name) => document.getElementById("place").title.includes(name),
      longName,
    );
  });
});

describe("less motion (prefers-reduced-motion)", () => {
  // Rain, people and the clock still move: the scene is a living clock. Only the camera stands still.
  it("does not start a tour from the address, and the tour the visitor starts jumps from scene to scene", async () => {
    await openPage("?tour=slow&hour=12", { reducedMotion: "reduce" });
    await page.waitForSelector("#panel:not([hidden])");
    assert.equal(await page.getAttribute('[data-tour="paused"]', "aria-pressed"), "true");
    await page.click('[data-tour="slow"]');
    const positions = [];
    for (let sample = 0; sample < 10; sample += 1) {
      positions.push(await importInPage("/src/world/camera.js", "return module.camera.position;"));
      await page.waitForTimeout(100);
    }
    assert.deepEqual(
      positions.filter((position) => !Number.isInteger(position)),
      [],
      "the camera glided",
    );
  });
});

describe("the panel for screen readers and the keyboard", () => {
  it("gives the hour slider its value as a time", async () => {
    const valueText = await page.getAttribute("#panel-hour", "aria-valuetext");
    assert.match(valueText ?? "", /^12:\d\d$/);
  });

  it("moves the focus between the tabs with the arrow keys, opens one with Enter, and only the open tab is in the Tab order", async () => {
    const getFocusId = () => page.evaluate(() => document.activeElement.id);
    // A still clock, so the status changes only when a key moves the hour. The test opens the globe,
    // which takes a few seconds, and the running clock could pass a 10-minute mark meanwhile.
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    const statusBefore = await page.textContent("#panel-status");
    assert.equal(await page.getAttribute("#tab-globe", "tabindex"), "-1");
    assert.equal(await page.getAttribute("#tab-scene", "tabindex"), "0");
    assert.equal(await page.getAttribute("#tab-mode", "tabindex"), "-1");
    assert.equal(await page.getAttribute("#tab-settings", "tabindex"), "-1");
    await page.focus("#tab-scene");
    // An arrow only moves the focus: the Mode tab does not open, and from Scene to Globe the view
    // does not change.
    await page.keyboard.press("ArrowRight");
    assert.equal(await getFocusId(), "tab-mode");
    assert.equal(await getOpenTab(), "tab-scene");
    await page.keyboard.press("ArrowRight");
    assert.equal(await getFocusId(), "tab-settings");
    // Around at the end: the first tab.
    await page.keyboard.press("ArrowRight");
    assert.equal(await getFocusId(), "tab-globe");
    assert.equal(await getOpenTab(), "tab-scene");
    await page.waitForFunction(() => !document.documentElement.classList.contains("globe-shown"));
    await page.keyboard.press("End");
    assert.equal(await getFocusId(), "tab-settings");
    await page.keyboard.press("Home");
    assert.equal(await getFocusId(), "tab-globe");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await getFocusId(), "tab-settings");
    await page.keyboard.press("Enter");
    assert.equal(await getOpenTab(), "tab-settings");
    assert.equal(await page.getAttribute("#tab-settings", "tabindex"), "0");
    assert.equal(await page.getAttribute("#tab-scene", "tabindex"), "-1");
    // Space on the Globe tab opens it, and the globe with it.
    await page.keyboard.press("Home");
    await page.keyboard.press(" ");
    assert.equal(await getOpenTab(), "tab-globe");
    assert.equal(
      await importInPage("/src/world/globe/globe.js", "return module.isGlobeChosen()"),
      true,
    );
    // The arrow keys on a tab do not move the hour.
    assert.equal(await page.textContent("#panel-status"), statusBefore);
  });

  it("turns the single-key shortcuts off and on with Keys in the settings tab, and keeps the choice", async () => {
    await page.click("#tab-settings");
    await page.click("#panel-keys");
    assert.equal(await page.getAttribute("#panel-keys", "aria-pressed"), "false");
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-settings");
    await page.reload();
    await page.waitForSelector("#panel:not([hidden])");
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-scene");
    await page.click("#tab-settings");
    await page.click("#panel-keys");
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-mode");
  });

  it("moves the hour slider 1 minute per arrow key, also from 01:39", async () => {
    // Space pauses the clock, so only the slider moves the time. At 01:39 (hour 1.65) a rounding
    // error showed 01:38, and the slider could not pass that minute while paused.
    await openPage("?season=winter&hour=1.65");
    await page.waitForSelector("#panel:not([hidden])");
    await page.keyboard.press(" ");
    await page.focus("#panel-hour");
    assert.equal(await page.getAttribute("#panel-hour", "aria-valuetext"), "01:39");
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("ArrowRight");
    }
    await page.waitForFunction(
      () => document.getElementById("panel-hour").getAttribute("aria-valuetext") === "01:41",
    );
  });

  it("moves the focus to the open tab when M hides the button it was on", async () => {
    await page.focus("#world-rows button[data-jump=dusk]");
    await page.keyboard.press("m");
    assert.equal(await page.evaluate(() => document.activeElement.id), "tab-mode");
  });

  it("closes the city search when Tab leaves it", async () => {
    await page.click("#place");
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Tab");
    }
    assert.equal(await page.evaluate(() => document.getElementById("city-search").hidden), true);
    assert.equal(await page.getAttribute("#place", "aria-expanded"), "false");
  });

  it("gives the place name of a picked city at once, when the focus goes back to it, and the keys work there", async () => {
    const tokyo = { name: "Tokyo", country: "Japan", latitude: 35.69, longitude: 139.69 };
    await page.route(/geocoding-api\.open-meteo\.com/, (route) =>
      route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ results: [{ ...tokyo, timezone: "Asia/Tokyo" }] }),
      }),
    );
    await page.click("#place");
    await page.keyboard.type("Tokyo");
    await page.waitForSelector("#city-choices [role=option]");
    await page.keyboard.press("Enter");
    const [focusId, name] = await page.evaluate(() => [
      document.activeElement.id,
      document.getElementById("place-text").textContent,
    ]);
    assert.equal(focusId, "place");
    assert.match(name, /^Tokyo/);
    // The shortcut keys work at once, with the focus still on the place name.
    await page.keyboard.press("m");
    assert.equal(await getOpenTab(), "tab-mode");
  });

  it("keeps the top of the panel on a low screen (320 x 256)", async () => {
    await openPage("?season=winter&hour=12", { viewport: { width: 320, height: 256 } });
    await page.waitForSelector("#background[aria-label]", { state: "attached" });
    await page.keyboard.press("s");
    await page.waitForSelector("#panel:not([hidden])");
    const top = await page.$eval("#panel", (panel) => panel.getBoundingClientRect().top);
    assert.ok(top >= 0, `the panel starts at ${top} px`);
  });

  it("shows a focus ring in Windows High Contrast, where shadows are removed", async () => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.keyboard.press("o");
    await page.focus("#panel-keys");
    // Outside High Contrast the outline is see-through; there the system gives it a color.
    const [style, color] = await page.$eval("#panel-keys", (button) => {
      const outline = getComputedStyle(button);
      return [outline.outlineStyle, outline.outlineColor];
    });
    assert.equal(style, "solid");
    assert.notEqual(color, "rgba(0, 0, 0, 0)");
  });

  it("does not use a key typed in the city search as a shortcut", async () => {
    await page.click("#place");
    await page.keyboard.type("m");
    assert.equal(await getOpenTab(), "tab-scene");
  });

  it("makes the text twice as big at 200 % browser zoom", async () => {
    // Browser zoom gives a CSS pixel more screen pixels, and the page fewer CSS pixels.
    const getTextSize = async (zoom) => {
      await openPage("?season=winter&hour=12", {
        viewport: { width: 1920 / zoom, height: 1080 / zoom },
        deviceScaleFactor: zoom,
      });
      await page.waitForSelector("#panel:not([hidden])");
      const cssSize = await page.$eval("#panel-status", (status) =>
        parseFloat(getComputedStyle(status).fontSize),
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

describe("the panel colors", () => {
  it("give every text a contrast of at least 4.5 (WCAG AA), also over a white sky", async () => {
    // The last click opens About, so the credits are checked too.
    for (const button of [
      "#tab-globe",
      "#tab-scene",
      "#tab-mode",
      "#tab-settings",
      "#about-button",
    ]) {
      await page.click(button);
      const texts = await getTextAndBackgrounds(
        "#panel .panel-tab, #panel .key, #panel .panel-hint, #panel .panel-label, " +
          "#panel-status, .panel-hour-marks span, .panel-credits li",
      );
      const weak = texts
        .map((text) => ({ text: text.text, contrast: getContrastOverWhite(text) }))
        .filter((text) => text.contrast < 4.5);
      assert.deepEqual(weak, [], `${button}: text with too little contrast`);
    }
  });

  it("keep a tab that is not open solid and readable under the mouse", async () => {
    for (const selector of ["#tab-mode", "#panel-show"]) {
      if (selector === "#panel-show") {
        await page.keyboard.press("h");
      }
      await page.hover(selector);
      const [text] = await getTextAndBackgrounds(selector);
      const background = parseColor(text.backgrounds[0]);
      assert.equal(background[3], 1, `${selector} is see-through under the mouse`);
      assert.ok(getContrastOverWhite(text) >= 4.5, `${selector}: ${getContrastOverWhite(text)}`);
    }
  });
});
