// One picture of a painted view at a real place and moment:
//   node tools/world-check/still.js cases.json out-folder
// cases.json: a list of { name, place, time, weather, address }, see world-page.js.

const fs = require("fs");
const path = require("path");
const { startTestServer, startChrome } = require("../test-browser.js");
const { openWorld } = require("./world-page.js");

async function main() {
  const [casesFile, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const server = await startTestServer();
  const browser = await startChrome({ withGraphicsCard: true });
  for (const { name, ...world } of JSON.parse(fs.readFileSync(casesFile, "utf8"))) {
    const { page, errors, close } = await openWorld(browser, server.url, world);
    await page.screenshot({ path: path.join(outDir, name + ".png") });
    const view = await page.evaluate(
      () => document.querySelector("canvas.painted-view:not([hidden])")?.dataset.view ?? "none",
    );
    console.log(name, view, errors.join(" "));
    await close();
  }
  await browser.close();
  await server.close();
}

main();
