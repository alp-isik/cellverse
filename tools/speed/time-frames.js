// Times how long the clock takes to draw one frame, for each season by day, winter by night, and 2 joins.
//   node tools/speed/time-frames.js
// It prints the average and the slowest time in milliseconds. At 12 frames per second,
// a frame has about 83 ms, but a fast frame saves battery and leaves room for the weather.
// It needs Chrome. Set CHROME_PATH if Chrome is not in the usual place on Windows.

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");

const PROJECT_DIR = path.resolve(__dirname, "..", "..");
const CHROME_PATH = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

const CASES = [
  { name: "spring day", values: { season: "spring", hour: 12 } },
  { name: "summer day", values: { season: "summer", hour: 12 } },
  { name: "autumn day", values: { season: "autumn", hour: 12 } },
  { name: "winter day", values: { season: "winter", hour: 12 } },
  { name: "winter night", values: { season: "winter", hour: 23 } },
  // Halfway through a slide: 2 seasons and the join between them are on the screen.
  { name: "join summer-autumn", values: { tour: "paused", cam: 0.5, hour: 12 } },
  { name: "join autumn-winter", values: { tour: "paused", cam: 1.5, hour: 12 } },
];

// Writes a copy of index.html that loads the project's files, with time-in-page.js after them.
function makeTestPage(testPageFile) {
  const projectUrl = pathToFileURL(PROJECT_DIR).href + "/";
  const timingUrl = pathToFileURL(path.join(__dirname, "time-in-page.js")).href;
  let html = fs.readFileSync(path.join(PROJECT_DIR, "index.html"), "utf8");
  html = html.replace(/(src|href)="([^"]+)"/g, (match, attribute, value) => `${attribute}="${projectUrl}${value}"`);
  html = html.replace("</head>", `<script src="${timingUrl}" defer></script>\n</head>`);
  fs.writeFileSync(testPageFile, html);
}

// Returns the title of the page after it loaded, where time-in-page.js put the times.
function readPageTitle(pageUrl, profileDir) {
  const chromeArgs = [
    "--headless=new", "--disable-gpu", "--allow-file-access-from-files",
    "--user-data-dir=" + profileDir, "--window-size=1280,720", "--dump-dom", pageUrl,
  ];
  const pageHtml = execFileSync(CHROME_PATH, chromeArgs, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const title = pageHtml.match(/<title>([^<]*)<\/title>/);
  if (title === null) {
    return "no title";
  }
  return title[1];
}

function main() {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "clock-speed-"));
  const testPageFile = path.join(workDir, "test-page.html");
  makeTestPage(testPageFile);
  const testPageUrl = pathToFileURL(testPageFile).href;

  console.log("case                  average ms  slowest ms");
  for (const testCase of CASES) {
    const pageUrl = testPageUrl + "?" + new URLSearchParams(testCase.values).toString();
    const title = readPageTitle(pageUrl, path.join(workDir, "chrome-profile"));
    const parts = title.split(" ");
    if (parts[0] !== "SPEED") {
      console.log(testCase.name.padEnd(22) + "failed: " + title);
      continue;
    }
    console.log(testCase.name.padEnd(22) + parts[1].padStart(10) + parts[2].padStart(12));
  }
  fs.rmSync(workDir, { recursive: true, force: true });
}

main();
