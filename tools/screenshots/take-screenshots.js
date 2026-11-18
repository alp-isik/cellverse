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

function runChrome(chromeArgs) {
  return execFileSync(CHROME_PATH, chromeArgs, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}

// Takes one screenshot. Returns the script error on that page, or null when there is none.
function takeScreenshot(testPageUrl, testCase, screenshotDir, profileDir) {
  const pageUrl = testPageUrl + "?" + new URLSearchParams(testCase.values).toString();
  const chromeArgs = [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
    "--user-data-dir=" + profileDir, "--window-size=1280,720", "--virtual-time-budget=2000",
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
