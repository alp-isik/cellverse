// The zoom of the Globe view: the wheel, 2 fingers, the keys + and -, and the way down into a city.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { importInPage, openPage, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

describe("the zoom of the globe", () => {
  // Less motion: each scroll has its whole effect at once.
  async function openGlobe(contextOptions = { viewport: DESKTOP, reducedMotion: "reduce" }) {
    await openPage("?city=Oslo&season=summer&hour=12&globe", contextOptions);
    await importInPage("/src/core/time.js", "module.setPageSpeed(0)");
    await importInPage("/src/world/globe/world-map.js", "return module.waitForWorldMap()");
    await waitForFrame();
  }

  function waitForFrame() {
    return page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  }

  function getSpot(latitude, longitude) {
    return importInPage("/src/world/globe/globe.js", "return module.getGlobeSpot(...value)", [
      latitude,
      longitude,
    ]);
  }

  const getRome = () => getSpot(41.89, 12.51);
  const getMadrid = () => getSpot(40.42, -3.7);

  async function getRomeToMadrid() {
    const [rome, madrid] = [await getRome(), await getMadrid()];
    return Math.hypot(rome.x - madrid.x, rome.y - madrid.y);
  }

  function isGlobeInAddress() {
    return page.evaluate(() => /[?&]globe/.test(location.search));
  }

  function isAt(spot, { x, y }) {
    return Math.hypot(spot.x - x, spot.y - y) <= 2;
  }

  async function scroll(pixels, times = 1) {
    for (let i = 0; i < times; i++) {
      await page.mouse.wheel(0, pixels);
      await waitForFrame();
    }
  }

  it("scrolls nearer at the mouse and back out to the whole Earth, and the page stays", async () => {
    await openGlobe();
    const start = await getRome();
    const startApart = await getRomeToMadrid();
    await page.mouse.move(start.x, start.y);
    await scroll(-100, 3);
    assert.ok(isAt(await getRome(), start), "Rome left the mouse");
    // 3 clicks of 0.3 doublings: 1.87 times as big.
    const nearApart = await getRomeToMadrid();
    assert.ok(nearApart > startApart * 1.6 && nearApart < startApart * 2.1, `${nearApart}`);
    assert.deepEqual(await page.evaluate(() => [scrollY, visualViewport.scale]), [0, 1]);

    await scroll(100, 10);
    assert.ok(isAt(await getRome(), start), "Rome is not back");
    assert.ok(Math.abs((await getRomeToMadrid()) - startApart) < 2);
  });

  it("glides to the point under the mouse", async () => {
    await openGlobe({ viewport: DESKTOP });
    const start = await getRome();
    const startApart = await getRomeToMadrid();
    await page.mouse.move(start.x, start.y);
    // The page watches before the scroll comes, so it sees the first frame of the glide.
    const watching = page.evaluate(async () => {
      const { getZoom, isZoomGliding } = await import("/src/world/globe/globe-zoom.js");
      window.isWatching = true;
      while (!isZoomGliding()) {
        await new Promise(requestAnimationFrame);
      }
      const zooms = [];
      while (isZoomGliding()) {
        zooms.push(getZoom());
        await new Promise(requestAnimationFrame);
      }
      return zooms;
    });
    await page.waitForFunction(() => window.isWatching);
    await page.mouse.wheel(0, -200);
    const zooms = await watching;
    assert.ok(
      zooms.some((zoom) => zoom > 1.05 && zoom < 1.45),
      `no step between: ${zooms}`,
    );
    await waitForFrame();
    assert.ok((await getRomeToMadrid()) > startApart * 1.3);
    assert.ok(isAt(await getRome(), start), "Rome left the mouse");
  });

  it("leaves Ctrl and the wheel to the browser, and the wheel over the menu to the menu", async () => {
    await openGlobe();
    const isTaken = (selector, ctrlKey) =>
      page.evaluate(
        ([place, isCtrl]) => {
          const event = new WheelEvent("wheel", {
            deltaY: -100,
            ctrlKey: isCtrl,
            bubbles: true,
            cancelable: true,
          });
          document.querySelector(place).dispatchEvent(event);
          return event.defaultPrevented;
        },
        [selector, ctrlKey],
      );
    const startApart = await getRomeToMadrid();
    assert.equal(await isTaken("body", true), false);
    assert.equal(await isTaken("#menu", false), false);
    await waitForFrame();
    assert.equal(await getRomeToMadrid(), startApart);
    assert.equal(await isTaken("body", false), true);
  });

  it("stops at the nearest after one long scroll, also over a city", async () => {
    await openGlobe();
    const oslo = await getSpot(59.91, 10.75);
    await page.evaluate(({ x, y }) => {
      for (let i = 0; i < 40; i++) {
        document.elementFromPoint(x, y).dispatchEvent(
          new WheelEvent("wheel", {
            deltaY: -100,
            clientX: x,
            clientY: y,
            bubbles: true,
            cancelable: true,
          }),
        );
      }
    }, oslo);
    await waitForFrame();
    assert.equal(await isGlobeInAddress(), true, "one long scroll opened a city");
  });

  it("opens the scene of the city near the mouse, and a scroll in the scene does nothing", async () => {
    await openGlobe();
    const oslo = await getSpot(59.91, 10.75);
    // Beside the city, not on it: the land under the mouse stays, so the city goes away from it a little.
    await page.mouse.move(oslo.x + 8, oslo.y + 8);
    await scroll(-100, 10);
    await page.waitForTimeout(400);
    assert.equal(await isGlobeInAddress(), true);
    await scroll(-100, 2);
    await page.waitForFunction(() => !/[?&]globe/.test(location.search));
    const place = await page.evaluate(() => document.getElementById("place-line").textContent);
    assert.match(place, /Oslo/);
    await scroll(300, 3);
    assert.equal(await isGlobeInAddress(), false);
    // The way back out shows the whole Earth.
    await page.keyboard.press("g");
    await waitForFrame();
    assert.equal(
      await importInPage("/src/world/globe/globe-zoom.js", "return module.getZoom()"),
      1,
    );
  });

  it("opens no city when none is near the mouse", async () => {
    await openGlobe();
    // The Sahara.
    const sahara = await getSpot(23, 8);
    await page.mouse.move(sahara.x, sahara.y);
    await scroll(-100, 10);
    await page.waitForTimeout(400);
    await scroll(-100, 4);
    assert.equal(await isGlobeInAddress(), true);
  });

  it("shows more names from near, off each other and off the time", async () => {
    await openGlobe();
    const getNames = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".globe-city.named:not([hidden], .name-covered)")].map(
          (button) => {
            const { left, right, top, bottom } = button
              .querySelector(".globe-city-name")
              .getBoundingClientRect();
            return { text: button.textContent, left, right, top: top + 6, bottom: bottom - 6 };
          },
        ),
      );
    const farNames = await getNames();
    const rome = await getRome();
    await page.mouse.move(rome.x, rome.y);
    await scroll(-100, 4);
    const names = await getNames();
    assert.ok(names.length > farNames.length + 3, `${farNames.length} to ${names.length}`);
    const title = await page.evaluate(() => {
      const { left, right, top, bottom } = document
        .getElementById("title-text")
        .getBoundingClientRect();
      return { text: "the title", left, right, top, bottom };
    });
    const boxes = [title, ...names];
    const overlaps = boxes.flatMap((a, i) =>
      boxes
        .slice(i + 1)
        .filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
        .map((b) => `${a.text} / ${b.text}`),
    );
    assert.deepEqual(overlaps, []);
  });

  it("keeps the land under the hand in a drag from near", async () => {
    await openGlobe();
    const rome = await getRome();
    await page.mouse.move(rome.x, rome.y);
    await scroll(-100, 5);
    // A drag may start on a city.
    await page.mouse.down();
    await page.mouse.move(rome.x + 150, rome.y + 60, { steps: 8 });
    await page.mouse.up();
    await waitForFrame();
    // The threshold between a click and a drag takes no part of the way.
    assert.ok(isAt(await getRome(), { x: rome.x + 150, y: rome.y + 60 }), "the land slid away");
  });

  it("zooms with the keys + and -", async () => {
    await openGlobe();
    const startApart = await getRomeToMadrid();
    await page.keyboard.press("+");
    await waitForFrame();
    assert.ok((await getRomeToMadrid()) > startApart * 1.2);
    await page.keyboard.press("-");
    await page.keyboard.press("-");
    await waitForFrame();
    assert.ok(Math.abs((await getRomeToMadrid()) - startApart) < 2);
  });

  it("zooms with 2 fingers on a phone, and opens no city at their end", async () => {
    await openGlobe({ viewport: PHONE, hasTouch: true, isMobile: true });
    const rome = await getRome();
    const startApart = await getRomeToMadrid();
    const touch = await page.context().newCDPSession(page);
    const send = (type, apart) =>
      touch.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd"
            ? []
            : [
                { x: rome.x - apart, y: rome.y, id: 1 },
                { x: rome.x + apart, y: rome.y, id: 2 },
              ],
      });
    await send("touchStart", 30);
    for (let apart = 34; apart <= 90; apart += 4) {
      await send("touchMove", apart);
    }
    await send("touchEnd");
    await waitForFrame();
    // The fingers are 3 times as far apart.
    const share = (await getRomeToMadrid()) / startApart;
    assert.ok(share > 2.4 && share < 3.3, `${share} times as big`);
    assert.ok(isAt(await getRome(), rome), "Rome left the fingers");
    assert.equal(await isGlobeInAddress(), true);
    assert.equal(await page.evaluate(() => visualViewport.scale), 1);
  });
});
