// Takes screenshots of the clock with the time and the random numbers frozen, so two runs of the
// same code give the same pixels. Use it to prove that a change did not change the look:
//   node tools/screenshots/take-screenshots.js before
//   (make the change)
//   node tools/screenshots/take-screenshots.js after
//   node tools/screenshots/compare-screenshots.js before after
// The screenshots go to tools/screenshots/out/<name>/. That folder is not in git.
// It needs Chrome. Set CHROME_PATH if Chrome is not in the usual place on Windows.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");

const PROJECT_DIR = path.resolve(__dirname, "..", "..");
const OUT_DIR = path.join(__dirname, "out");
const CHROME_PATH = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

// An hour in each time of day, for a day in the middle of each season in Oslo.
const SEASON_HOURS = {
  spring: { dawn: 6.5, day: 12, dusk: 20, night: 23 },
  summer: { dawn: 4.5, day: 12, dusk: 22, night: 1 },
  autumn: { dawn: 8.3, day: 12, dusk: 17.5, night: 23 },
  winter: { dawn: 9.5, day: 12, dusk: 15, night: 23 },
};

// The camera position in the middle of each join (see camera.js).
const JOIN_POSITIONS = {
  "summer-autumn": 0.5,
  "autumn-winter": 1.5,
  "winter-spring": 2.5,
  "spring-summer": 3.5,
};

// Returns the list of screenshots to take: a name, and the test values for the address.
function getCases() {
  const cases = [];
  for (const [season, hours] of Object.entries(SEASON_HOURS)) {
    for (const [timeOfDay, hour] of Object.entries(hours)) {
      cases.push({ name: `${season}-${timeOfDay}`, values: { season: season, hour: hour } });
    }
  }
  for (const [join, position] of Object.entries(JOIN_POSITIONS)) {
    cases.push({ name: `join-${join}-day`, values: { tour: "paused", cam: position, hour: 12 } });
    cases.push({ name: `join-${join}-night`, values: { tour: "paused", cam: position, hour: 23 } });
  }
  // The demo panel, also after key presses: a season, 1 hour on, pause, and the tour.
  cases.push({ name: "demo-winter", values: { season: "winter", hour: 12, demo: "" } });
  cases.push({ name: "demo-keys-autumn", values: { hour: 12, demo: "", keys: "3,ArrowRight,ArrowRight" } });
  cases.push({ name: "demo-keys-pause-tour", values: { hour: 9, demo: "", keys: "2,ArrowLeft, ,t" } });
  cases.push({ name: "demo-hidden", values: { hour: 12, demo: "", keys: "h" } });
  // The edit mode: the boxes of the models, the bench dragged to the left and up, a copy of it,
  // and Reset after both. The Reset shot must have the same pixels as "edit-autumn".
  const benchDrag = { season: "autumn", hour: 12, edit: "", drag: "160,160,120,150" };
  cases.push({ name: "edit-autumn", values: { season: "autumn", hour: 12, edit: "" } });
  cases.push({ name: "edit-autumn-drag", values: benchDrag });
  cases.push({ name: "edit-autumn-duplicate", values: { ...benchDrag, click: "edit-duplicate" } });
  cases.push({ name: "edit-autumn-reset", values: { ...benchDrag, click: "edit-duplicate,edit-reset" } });
  // A copy of a tree and of a pine, picked with a drag that does not move them. Each copy must
  // have its own look.
  const pickYellowTree = { season: "autumn", hour: 12, edit: "", drag: "62,130,62,130" };
  const pickWinterPine = { season: "winter", hour: 12, edit: "", drag: "50,150,50,150" };
  cases.push({ name: "edit-autumn-tree-copy", values: { ...pickYellowTree, click: "edit-duplicate" } });
  cases.push({ name: "edit-winter-pine-copy", values: { ...pickWinterPine, click: "edit-duplicate" } });
  // Other screens: an upright phone (with the rotate hint), an upright tablet, and a phone on its side
  // with the demo panel and the edit bar.
  // Headless Chrome keeps a page at least 512 wide, so the upright phone is 512 x 1108:
  // the shape of a 390 x 844 phone.
  cases.push({ name: "phone-upright", size: "512,1108", values: { season: "autumn", hour: 12 } });
  cases.push({ name: "tablet-upright", size: "820,1180", values: { season: "winter", hour: 12, demo: "" } });
  cases.push({ name: "phone-sideways", size: "844,390", values: { season: "spring", hour: 12, demo: "", edit: "" } });
  // The boat on its trip (see boat.js): sailing in summer, and waiting at the pier on the cape in the
  // join between spring and summer. And the lighthouse flash at night, with its streak on the sea.
  cases.push({ name: "boat-sailing", values: { season: "summer", hour: 12, seconds: 60 } });
  cases.push({ name: "boat-at-pier", values: { tour: "paused", cam: 3.5, hour: 12, seconds: 115 } });
  cases.push({ name: "lighthouse-flash", values: { season: "summer", hour: 23, seconds: 4 } });
  // The weather: rain in autumn, snow in spring, an overcast summer day, and a storm at night.
  cases.push({ name: "weather-rain", values: { season: "autumn", hour: 12, weather: "rain" } });
  cases.push({ name: "weather-snow", values: { season: "spring", hour: 12, weather: "snow" } });
  cases.push({ name: "weather-overcast", values: { season: "summer", hour: 12, weather: "overcast" } });
  cases.push({ name: "weather-storm-night", values: { season: "winter", hour: 23, weather: "storm" } });
  // Fog, and a lightning strike (it strikes when the animation clock is a multiple of 7 seconds).
  cases.push({ name: "weather-fog", values: { season: "autumn", hour: 12, weather: "fog" } });
  cases.push({ name: "weather-lightning", values: { season: "summer", hour: 22, weather: "storm", seconds: 7.05 } });
  // Rain rings in the joins: on open water on both sides, and fading out toward the winter ice.
  cases.push({ name: "join-summer-autumn-rain", values: { tour: "paused", cam: 0.5, hour: 12, weather: "rain" } });
  cases.push({ name: "join-autumn-winter-rain", values: { tour: "paused", cam: 1.5, hour: 12, weather: "rain" } });
  // The moon phases in November and December 2026, on an autumn night (see freeze.js for ?date=).
  const moonDates = {
    new: "2026-11-09",
    "waxing-crescent": "2026-11-12",
    "first-quarter": "2026-11-17",
    full: "2026-11-24",
    "last-quarter": "2026-12-01",
    "waning-crescent": "2026-12-05",
  };
  for (const [phase, date] of Object.entries(moonDates)) {
    cases.push({ name: `moon-${phase}`, values: { season: "autumn", hour: 23, date: date } });
  }
  return cases;
}

// Writes a copy of index.html that loads the project's files, with freeze.js before them
// and after-load.js after them.
function makeTestPage(testPageFile) {
  const projectUrl = pathToFileURL(PROJECT_DIR).href + "/";
  const freezeUrl = pathToFileURL(path.join(__dirname, "freeze.js")).href;
  const afterLoadUrl = pathToFileURL(path.join(__dirname, "after-load.js")).href;

  let html = fs.readFileSync(path.join(PROJECT_DIR, "index.html"), "utf8");
  html = html.replace(/(src|href)="([^"]+)"/g, (match, attribute, value) => `${attribute}="${projectUrl}${value}"`);
  html = html.replace("<head>", `<head>\n<script src="${freezeUrl}"></script>`);
  html = html.replace("</head>", `<script src="${afterLoadUrl}" defer></script>\n</head>`);
  fs.writeFileSync(testPageFile, html);
}

// How many old runs stay in OUT_DIR when a new run starts. A run takes about 2.5 MB.
const RUNS_TO_KEEP = 3;

// Returns the time of the newest file in a run folder. The folder's own time does not change
// when a run with the same name writes over its files, so the files tell when it last ran.
function getRunTime(runDir) {
  let newestTime = 0;
  for (const fileName of fs.readdirSync(runDir)) {
    const fileTime = fs.statSync(path.join(runDir, fileName)).mtimeMs;
    if (fileTime > newestTime) {
      newestTime = fileTime;
    }
  }
  return newestTime;
}

// Deletes the oldest runs, so only the newest RUNS_TO_KEEP stay, plus the new run.
// A run is a folder of screenshots. The Chrome profile is a folder too, but not a run, so it stays.
function deleteOldRuns(newRunName) {
  if (!fs.existsSync(OUT_DIR)) {
    return;
  }
  const oldRuns = [];
  for (const entry of fs.readdirSync(OUT_DIR, { withFileTypes: true })) {
    const isOldRun = entry.isDirectory() && entry.name !== "chrome-profile" && entry.name !== newRunName;
    if (isOldRun) {
      oldRuns.push({ name: entry.name, time: getRunTime(path.join(OUT_DIR, entry.name)) });
    }
  }
  // Newest first, so the runs after the first RUNS_TO_KEEP are the old ones.
  oldRuns.sort((a, b) => b.time - a.time);
  for (const run of oldRuns.slice(RUNS_TO_KEEP)) {
    fs.rmSync(path.join(OUT_DIR, run.name), { recursive: true, force: true });
    console.log("Deleted old run: " + run.name);
  }
}

function runChrome(chromeArgs) {
  return execFileSync(CHROME_PATH, chromeArgs, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

// Takes one screenshot. Returns the script error on that page, or null when there is none.
function takeScreenshot(testPageUrl, testCase, screenshotDir, profileDir) {
  const pageUrl = testPageUrl + "?" + new URLSearchParams(testCase.values).toString();
  // A case can have its own screen size, like a phone: "390,844". The others are 1280 x 720.
  let windowSize = "1280,720";
  if (testCase.size !== undefined) {
    windowSize = testCase.size;
  }
  const chromeArgs = [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
    "--user-data-dir=" + profileDir, "--window-size=" + windowSize, "--virtual-time-budget=2000",
  ];
  runChrome([...chromeArgs, "--screenshot=" + path.join(screenshotDir, testCase.name + ".png"), pageUrl]);

  // freeze.js puts a script error in the title. Read it from the page.
  const pageHtml = runChrome([...chromeArgs, "--dump-dom", pageUrl]);
  const title = pageHtml.match(/<title>([^<]*)<\/title>/);
  if (title !== null && title[1].startsWith("ERROR")) {
    return title[1];
  }
  return null;
}

function main() {
  const runName = process.argv[2];
  if (runName === undefined) {
    console.log("Give the run a name, for example: node tools/screenshots/take-screenshots.js before");
    process.exit(1);
  }
  if (!fs.existsSync(CHROME_PATH)) {
    console.log("Chrome not found at " + CHROME_PATH + ". Set CHROME_PATH.");
    process.exit(1);
  }

  const screenshotDir = path.join(OUT_DIR, runName);
  const profileDir = path.join(OUT_DIR, "chrome-profile");
  const testPageFile = path.join(OUT_DIR, "test-page.html");
  deleteOldRuns(runName);
  fs.mkdirSync(screenshotDir, { recursive: true });
  makeTestPage(testPageFile);

  let errorCount = 0;
  for (const testCase of getCases()) {
    const error = takeScreenshot(pathToFileURL(testPageFile).href, testCase, screenshotDir, profileDir);
    if (error === null) {
      console.log("ok     " + testCase.name);
    } else {
      console.log("ERROR  " + testCase.name + ": " + error);
      errorCount++;
    }
  }
  console.log(`Screenshots in ${screenshotDir}. Script errors: ${errorCount}.`);
  if (errorCount > 0) {
    process.exit(1);
  }
}

main();
