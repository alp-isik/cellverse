// The way from one scene of a city to the next one with the arrows: something of the new scene shows at once, and only the scene
// that the visitor stops at is loaded.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { getServerUrl, openWindow, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const OSLO = "?season=summer&hour=12&weather=clear&webgl=software";
// The scenes of Oslo, in the order of the arrows (src/painted/cities/cities.js).
const SCENES = [
  "ekeberg",
  "holmenkollen",
  "sognsvann",
  "dyna",
  "akerselva",
  "bjorvika",
  "karljohan",
  "damstredet",
  "akerbrygge",
];
const getScene = (from, steps) => SCENES[(SCENES.indexOf(from) + steps) % SCENES.length];

// Opens Oslo, and gives its files that the page asks for. The page keeps its place from the last visit.
async function openOslo(query = "") {
  const files = [];
  page.on("request", (request) => {
    const file = /painted\/views\/(\w+)\/(first|fine)\/(\w+)\.webp/.exec(request.url());
    if (file !== null && request.resourceType() === "fetch") {
      files.push({ view: file[1], art: file[2], name: file[3] });
    }
  });
  await page.addInitScript(() => {
    localStorage.setItem("digitalClockPlace", '{"latitude":59.913,"longitude":10.746}');
  });
  await page.goto(getServerUrl() + OSLO + query);
  await page.waitForSelector("[data-view]:not([hidden])", { state: "attached" });
  return files;
}

const getShownScene = () => page.getAttribute(".painted-view:not([hidden])", "data-view");
const waitForScene = (view, art) =>
  page.waitForSelector(`[data-view=${view}]${art ? `[data-art=${art}]` : ""}:not([hidden])`, {
    state: "attached",
  });

async function waitForFile(files, isIt) {
  for (let tries = 0; tries < 300 && !files.some(isIt); tries++) {
    await page.waitForTimeout(100);
  }
  assert.ok(files.some(isIt));
}

describe("the next scene of a city", () => {
  it("is ready on both sides before the click", async () => {
    await openWindow({ withPaintedViews: true });
    const files = await openOslo();
    const shown = await getShownScene();
    for (const beside of [getScene(shown, 1), getScene(shown, SCENES.length - 1)]) {
      await waitForFile(files, ({ view, art }) => view === beside && art === "fine");
    }
    // The small pictures of both come before the fine ones of one.
    const order = [...new Set(files.map(({ view, art }) => `${view} ${art}`))];
    const others = order.filter((one) => !one.startsWith(shown));
    assert.deepEqual(
      others.slice(0, 2).map((one) => one.split(" ")[1]),
      ["first", "first"],
    );
    files.length = 0;
    await page.click("#scene-next");
    await waitForScene(getScene(shown, 1));
    assert.deepEqual(
      files.filter(({ view }) => view === getScene(shown, 1)),
      [],
    );
  });

  it("shows before the graphics card is done with the program of its water", async () => {
    await openWindow({ withPaintedViews: true });
    // The card never gets done with the water of a new scene, until the test says so.
    await page.addInitScript(() => {
      const { prototype } = WebGL2RenderingContext;
      const COMPLETION_STATUS = 0x91b1;
      const waters = new WeakSet();
      const { getExtension, getProgramParameter, attachShader } = prototype;
      prototype.getExtension = function (name) {
        return name === "KHR_parallel_shader_compile"
          ? { COMPLETION_STATUS_KHR: COMPLETION_STATUS }
          : getExtension.call(this, name);
      };
      prototype.attachShader = function (program, shader) {
        if (this.getShaderSource(shader).includes("#define IS_WATER 1")) {
          waters.add(program);
        }
        attachShader.call(this, program, shader);
      };
      prototype.getProgramParameter = function (program, name) {
        return name === COMPLETION_STATUS
          ? !waters.has(program) || window.isWaterDone === true
          : getProgramParameter.call(this, program, name);
      };
    });
    await openOslo();
    const shown = await getShownScene();
    await waitForScene(shown, "first");
    await page.click("#scene-next");
    await waitForScene(getScene(shown, 1), "first");
    await page.evaluate(() => (window.isWaterDone = true));
    await waitForScene(getScene(shown, 1), "fine");
  });

  it("gets the whole line: the scene before it loads no more", async () => {
    await openWindow({ withPaintedViews: true });
    // The line is so slow that the fine art of the first scene and all of the next one do not come.
    let isSlow = false;
    await page.route(/painted\/views\/\w+\/(first|fine)\/\w+\.webp/, (route) => {
      const request = route.request();
      // The dev server also gives the address of a picture as a script.
      const isPicture = request.resourceType() === "fetch";
      if (!isPicture || (!isSlow && request.url().includes("/first/"))) {
        return route.continue();
      }
      return null;
    });
    const files = await openOslo();
    const shown = await getShownScene();
    await waitForScene(shown, "first");
    isSlow = true;
    files.length = 0;
    await page.click("#scene-next");
    await waitForFile(files, ({ view }) => view === getScene(shown, 1));
    await page.waitForTimeout(500);
    assert.deepEqual(
      files.filter(({ view }) => view === shown),
      [],
    );
  });

  it("shows at once after the way back from the globe", async () => {
    await openWindow({ withPaintedViews: true });
    await openOslo("&quality=pixel");
    const shown = await getShownScene();
    await page.click("#globe-button");
    await page.waitForSelector(".globe-view:not([hidden])", { state: "attached" });
    await page.waitForSelector(".painted-view:not([hidden])", { state: "detached" });
    await page.click("#globe-button");
    await waitForScene(shown);
    await page.waitForSelector(".globe-view:not([hidden])", { state: "detached" });
    await page.click("#scene-next");
    await waitForScene(getScene(shown, 1), "fine");
    assert.equal(await page.locator(".painted-view:not([hidden])").count(), 1);
  });

  it("is the last one after some fast clicks, and the ones between load no fine art", async () => {
    await openWindow({ withPaintedViews: true });
    const files = await openOslo();
    const shown = await getShownScene();
    for (let click = 0; click < 4; click++) {
      await page.evaluate(() => document.getElementById("scene-next").click());
    }
    await waitForScene(getScene(shown, 4), "fine");
    const fine = new Set(files.filter(({ art }) => art === "fine").map(({ view }) => view));
    assert.equal(fine.has(getScene(shown, 1)), false);
    assert.equal(fine.has(getScene(shown, 2)), false);
  });

  it("takes no more of the graphics card after all of them than after some", async () => {
    await openWindow({ withPaintedViews: true });
    await page.addInitScript(() => {
      const { prototype } = WebGL2RenderingContext;
      const { createTexture, deleteTexture } = prototype;
      const textures = new Set();
      window.countTextures = () => textures.size;
      prototype.createTexture = function () {
        const texture = createTexture.call(this);
        textures.add(texture);
        return texture;
      };
      prototype.deleteTexture = function (texture) {
        textures.delete(texture);
        deleteTexture.call(this, texture);
      };
    });
    await openOslo("&quality=pixel");
    const shown = await getShownScene();
    const counts = [];
    for (let step = 1; step <= SCENES.length * 2; step++) {
      await page.click("#scene-next");
      await waitForScene(getScene(shown, step));
      counts.push(await page.evaluate(() => window.countTextures()));
    }
    const most = (some) => Math.max(...some);
    // The second round finds the same room as the first one.
    assert.ok(most(counts.slice(SCENES.length)) <= most(counts.slice(0, SCENES.length)) + 5);
    assert.equal(await page.locator(".painted-view").count(), 1);
  });
});
