// The painted views, as the tools need them: read from the app, so a new view or a new scene of a city needs no list here.

const fs = require("fs");
const path = require("path");

const PROJECT_DIR = path.resolve(__dirname, "..");
const VIEWS_DIR = path.join(PROJECT_DIR, "src/painted/views");

function getViewNames() {
  return fs.readdirSync(VIEWS_DIR);
}

// One plain case for each view that no case shows yet: a summer day. cases: [{ name, values }], values are for the address.
function getCasesOfNewViews(cases) {
  const shown = new Set(cases.map(({ values }) => values.view));
  return getViewNames()
    .filter((view) => !shown.has(view))
    .map((view) => ({
      name: `painted-${view}`,
      values: { view, season: "summer", hour: 12, weather: "clear" },
    }));
}

// The ids of the scenes of a city in the order of the arrows, like getSceneOrder("Oslo"). Vite reads the file, because plain
// Node cannot load the .json lists that the views import.
async function getSceneOrder(cityName) {
  const { runnerImport } = await import("vite");
  const { module } = await runnerImport("/src/painted/cities/cities.js", {
    root: PROJECT_DIR,
    configFile: false,
    logLevel: "error",
  });
  return module.CITIES.find(({ name }) => name === cityName).views.map(({ view }) => view.id);
}

module.exports = { VIEWS_DIR, getViewNames, getCasesOfNewViews, getSceneOrder };
