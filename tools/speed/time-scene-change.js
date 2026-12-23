// Times how long the next scene of a city takes after a press on the arrow, and what that time goes to: the built page, on this
// PC with its graphics card. Run npm run build first.
//   node tools/speed/time-scene-change.js               (3 runs, the middle one counts)
//   node tools/speed/time-scene-change.js --runs=5
//   node tools/speed/time-scene-change.js --phone       (a processor that is 4 times slower, Slow 4G, a phone screen)
//   node tools/speed/time-scene-change.js --dist=<folder> (another build, to compare)
// Each run opens the page twice: cold is a new browser, warm is the same one again. It presses the arrow 4 times after a look at the
// scene, then 4 times at once when the scene is sharp, and ends as fast as a person clicks: there only the last press counts. All
// scenes of a cold row are new: Oslo has 9, so its fast presses, only 5, have a browser of their own.
// shows: from the press until the new scene is on the screen. fine: until all of its art is. Times are in ms. longest: the
// longest task, in which the page answers nobody. The other columns are the work between the press and the fine picture.

const { getSceneOrder } = require("../painted-views.js");
const { startChrome } = require("../test-browser.js");
const {
  SLOW_4G,
  answerOutside,
  getMiddle,
  getOption,
  putBrowserFirst,
  startServer,
} = require("./built-page.js");

const HOME_LINE = {
  offline: false,
  latency: 30,
  downloadThroughput: (40 * 1024 * 1024) / 8,
  uploadThroughput: (10 * 1024 * 1024) / 8,
};
const PC = { viewport: { width: 1920, height: 1080 } };
const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};
const OSLO = { latitude: 59.913, longitude: 10.746 };
const PRESSES = 4;
const LOOK_MS = 5000;
const NEW_FAST_PRESSES = 5;
const FAST_PRESSES = 12;
const FAST_MS = 250;
const MOST_MS = 60000;

// Runs in the page before its own code: it counts what the change is made of.
// scenes: the ids of the scenes of the city, in the order of the arrows, to know which one a number means.
function watchPage({ place, scenes }) {
  localStorage.setItem("digitalClockPlace", JSON.stringify(place));
  const work = { load: 0, decode: 0, compile: 0, send: 0, draw: 0, tasks: [] };
  window.sceneWork = work;
  new PerformanceObserver((list) =>
    work.tasks.push(...list.getEntries().map((task) => [task.startTime, task.duration])),
  ).observe({ type: "longtask", buffered: true });
  // Work that runs beside the page counts from the first start to the last end of what overlaps.
  function watchBeside(name) {
    let open = 0;
    let since = 0;
    return (promise) => {
      since = open === 0 ? performance.now() : since;
      open += 1;
      const end = () => {
        open -= 1;
        work[name] += open === 0 ? performance.now() - since : 0;
      };
      promise.then(end, end);
      return promise;
    };
  }
  const watchLoad = watchBeside("load");
  const realFetch = window.fetch;
  window.fetch = (...all) =>
    watchLoad(realFetch(...all).then(async (answer) => new Response(await answer.blob(), answer)));
  const watchDecode = watchBeside("decode");
  const realBitmap = window.createImageBitmap;
  window.createImageBitmap = (...all) => watchDecode(realBitmap(...all));
  const { prototype } = window.WebGL2RenderingContext;
  const onPage = {
    texSubImage2D: "send",
    texSubImage3D: "send",
    generateMipmap: "send",
    drawArrays: "draw",
    drawArraysInstanced: "draw",
    drawElements: "draw",
  };
  for (const [name, part] of Object.entries(onPage)) {
    const real = prototype[name];
    prototype[name] = function (...all) {
      const start = performance.now();
      real.apply(this, all);
      work[part] += performance.now() - start;
    };
  }
  // A program is ready when the page asks for the place of a value for the first time.
  const watchCompile = watchBeside("compile");
  const ready = new WeakMap();
  const link = prototype.linkProgram;
  prototype.linkProgram = function (program) {
    watchCompile(new Promise((resolve) => ready.set(program, resolve)));
    link.call(this, program);
  };
  const ask = prototype.getProgramParameter;
  prototype.getProgramParameter = function (program, name) {
    const answer = ask.call(this, program, name);
    if (name === this.LINK_STATUS) {
      ready.get(program)?.();
    }
    return answer;
  };
  const getShown = () => {
    const canvas = document.querySelector(".painted-view:not([hidden], .is-leaving)");
    return canvas === null ? {} : { view: canvas.dataset.view, art: canvas.dataset.art ?? "fine" };
  };
  window.waitForFine = async () => {
    while (getShown().art !== "fine") {
      await new Promise(requestAnimationFrame);
    }
  };
  window.changeScene = async (presses, gapMs) => {
    const before = getShown().view;
    const name = document.getElementById("scene-count");
    Object.assign(work, { load: 0, decode: 0, compile: 0, send: 0, draw: 0, tasks: [] });
    const firstPress = performance.now();
    let start = 0;
    for (let press = 0; press < presses; press++) {
      start = performance.now();
      document.getElementById("scene-next").click();
      if (press < presses - 1) {
        await new Promise((resolve) => setTimeout(resolve, gapMs));
      }
    }
    const wanted = name.textContent;
    const times = { shows: null, fine: null };
    let last = before;
    while (times.fine === null) {
      await new Promise(requestAnimationFrame);
      const { view, art } = getShown();
      // With fast presses, a scene on the way can show first: only the last change counts.
      if (view !== last) {
        last = view;
        times.shows = performance.now() - start;
      }
      if (view !== before && art === "fine" && window.isSceneOf(wanted, view)) {
        times.fine = performance.now() - start;
      }
    }
    // Long tasks are told a moment later.
    await new Promise((resolve) => setTimeout(resolve, 300));
    const { tasks, ...parts } = work;
    const longest = Math.max(
      0,
      ...tasks.filter(([at]) => at >= firstPress - 5).map(([, ms]) => ms),
    );
    return { ...times, longest, ...parts };
  };
  window.isSceneOf = (text, view) => scenes[parseInt(text) - 1] === view;
}

async function openPage(context, address, isPhone) {
  const page = await context.newPage();
  await page.addInitScript(watchPage, { place: OSLO, scenes: await getSceneOrder("Oslo") });
  page.on("pageerror", (error) => console.log("   error: " + error.message));
  const devTools = await context.newCDPSession(page);
  await answerOutside(devTools);
  await devTools.send("Network.enable");
  await devTools.send("Network.emulateNetworkConditions", isPhone ? SLOW_4G : HOME_LINE);
  await devTools.send("Emulation.setCPUThrottlingRate", { rate: isPhone ? 4 : 1 });
  await page.goto(address, { waitUntil: "commit" });
  await page.waitForFunction(() => document.querySelector(".painted-view:not([hidden])"), null, {
    timeout: MOST_MS,
  });
  await page.evaluate(() => window.waitForFine());
  return page;
}

async function timePresses(page) {
  const changes = { "after a look": [], "at once": [] };
  for (const [name, results] of Object.entries(changes)) {
    for (let press = 0; press < PRESSES; press++) {
      await page.waitForTimeout(name === "at once" ? 0 : LOOK_MS);
      results.push(await page.evaluate(() => window.changeScene(1, 0)));
    }
  }
  return changes;
}

async function timeFastPresses(page, presses) {
  const fast = await page.evaluate(
    ([count, gapMs]) => window.changeScene(count, gapMs),
    [presses, FAST_MS],
  );
  return { [`${presses} fast`]: [fast] };
}

// Opens the page in a new browser, once for each of visits: visit(page) does the presses. The next one has the files of the last.
async function timeBrowser(address, isPhone, visits) {
  const browser = await startChrome({ withGraphicsCard: true, isLikePhone: isPhone });
  const context = await browser.newContext({
    ...(isPhone ? PHONE : PC),
    timezoneId: "Europe/Oslo",
  });
  await putBrowserFirst(browser);
  const results = [];
  for (const visit of visits) {
    const page = await openPage(context, address, isPhone);
    results.push(await visit(page));
    await page.close();
  }
  await browser.close();
  return results;
}

const COLUMNS = ["shows", "fine", "longest", "load", "decode", "compile", "send", "draw"];

function printRow(name, results) {
  const cells = COLUMNS.map((column) => {
    const numbers = results.map((result) => result[column]);
    const [best, middle, worst] = [Math.min, (...all) => getMiddle(all), Math.max].map((pick) =>
      Math.round(pick(...numbers)),
    );
    return `${middle} (${best}-${worst})`.padStart(18);
  });
  console.log(name.padEnd(20) + cells.join(""));
}

async function main() {
  const isPhone = process.argv.includes("--phone");
  const runs = Number(getOption("runs") ?? 3);
  const server = await startServer();
  const visits = { cold: [], warm: [] };
  for (let run = 0; run < runs; run++) {
    const [cold, warm] = await timeBrowser(server.address, isPhone, [
      timePresses,
      async (page) => ({
        ...(await timePresses(page)),
        ...(await timeFastPresses(page, FAST_PRESSES)),
      }),
    ]);
    const [coldFast] = await timeBrowser(server.address, isPhone, [
      (page) => timeFastPresses(page, NEW_FAST_PRESSES),
    ]);
    visits.cold.push({ ...cold, ...coldFast });
    visits.warm.push(warm);
  }
  console.log("the middle one, and (the best and the worst)");
  console.log("".padEnd(20) + COLUMNS.map((column) => column.padStart(18)).join(""));
  for (const [visit, all] of Object.entries(visits)) {
    for (const name of Object.keys(all[0])) {
      printRow(
        `${visit}, ${name}`,
        all.flatMap((changes) => changes[name]),
      );
    }
  }
  server.close();
}

main();
