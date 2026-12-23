// The way to the finished picture: a small copy of the art comes first, and the fine art takes its place. The last test opens
// the built app, like a visitor.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { getServerUrl, importInPage, openWindow, useTestPage } = require("./test-page.js");

let page;
useTestPage((newPage) => {
  page = newPage;
});

const FJORD = "?season=summer&hour=12&view=fjord&webgl=software";

const isFile = (request) => request.resourceType() === "fetch";

function waitForArt(view, art) {
  return page.waitForSelector(`[data-view=${view}][data-art=${art}]:not([hidden])`, {
    state: "attached",
  });
}

// Holds a file of the fjord until the test lets it go, so the test sees the picture before it. isFailing(): true for a question
// that gets no file. Gives the function that lets it go.
async function holdFile(file, isFailing = () => false) {
  let letGo;
  const held = new Promise((resolve) => (letGo = resolve));
  await page.route(`**/views/fjord/${file}`, async (route) => {
    if (!isFile(route.request())) {
      await route.continue();
      return;
    }
    if (isFailing()) {
      await route.abort();
      return;
    }
    await held;
    await route.continue();
  });
  return letGo;
}

describe("the first picture", () => {
  it("shows with the small art, on the same canvas that gets the fine art later", async () => {
    await openWindow({ withPaintedViews: "small" });
    const letGo = await holdFile("fine/mask.webp");
    await page.goto(getServerUrl() + FJORD);
    await waitForArt("fjord", "first");
    letGo();
    await waitForArt("fjord", "fine");
    assert.equal(await page.locator(".painted-view").count(), 1);
  });

  it("stays when the fine art fails, and gets it a moment later", async () => {
    await openWindow({ withPaintedViews: "small" });
    let fails = 1;
    const letGo = await holdFile("fine/painting.webp", () => fails-- > 0);
    await page.goto(getServerUrl() + FJORD);
    await waitForArt("fjord", "first");
    letGo();
    await waitForArt("fjord", "fine");
    assert.ok(fails < 0);
  });

  it("waits for the fine art when the small art does not come", async () => {
    await openWindow({ withPaintedViews: "small" });
    await page.route(/views\/fjord\/first\//, (route) =>
      isFile(route.request()) ? route.abort() : route.continue(),
    );
    await page.goto(getServerUrl() + FJORD);
    await waitForArt("fjord", "fine");
  });

  it("stops loading when the visitor goes to another place", async () => {
    await openWindow({ withPaintedViews: "small" });
    // The fine art of the fjord never comes.
    await page.route(/views\/fjord\/fine\/.*webp/, (route) =>
      isFile(route.request()) ? undefined : route.continue(),
    );
    await page.goto(getServerUrl() + FJORD);
    await waitForArt("fjord", "first");
    const stopped = page.waitForEvent("requestfailed", (request) =>
      request.url().includes("views/fjord/fine/mask.webp"),
    );
    // Not the valley: it is beside the fjord in the menu, so the fjord would load on.
    await importInPage("/src/core/test-values.js", 'module.setTestValue("view", "steppe")');
    await page.waitForSelector("[data-view=steppe]:not([hidden])", { state: "attached" });
    assert.match((await stopped).failure().errorText, /ABORTED/);
    await page.waitForSelector("[data-view=fjord]", { state: "detached" });
  });

  it("shows in the built app too", async () => {
    const { build, preview } = await import("vite");
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "postcard-earth-"));
    await build({ logLevel: "error", build: { outDir, emptyOutDir: true } });
    const server = await preview({ logLevel: "error", build: { outDir } });
    try {
      await openWindow({ withPaintedViews: "small" });
      // The lists of the fjord are big files. Those of Ekeberg are small, and the build puts small files inside the code.
      for (const view of ["fjord", "ekeberg"]) {
        await page.goto(server.resolvedUrls.local[0] + FJORD.replace("fjord", view));
        await waitForArt(view, "fine");
      }
    } finally {
      await server.close();
      fs.rmSync(outDir, { recursive: true });
    }
  });
});
