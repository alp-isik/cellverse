// Vite runs the app while you work on it (npm start) and builds it for the web (npm run build).

import { build } from "vite";

// What almost every painting needs, as one file: many small files take longer on a slow line. Not the ones in PLACE_HELPERS: the app
// itself needs those from the start, for the views (views/<view>/view.js).
const PAINTING_PARTS =
  /\/src\/painted\/((whole|birds)\/[^/]+|whole\/shaders\/(harbour|river)|puppets\/(skin|sheet|bones)|lake-engine\/(life\/figures|shadows)|engine\/moments|cities\/(city-life|oslo\/boats))\.js$/;
const PLACE_HELPERS = /\/whole\/(art|floor|strolls)\.js$/;

// The built files that draw a painting: the engine, and all that it imports.
function getEngineFiles(bundle) {
  const files = Object.values(bundle);
  const engine = files.find((file) => file.facadeModuleId?.endsWith("/src/painted/whole/scene.js"));
  const names = new Set([engine.fileName]);
  for (const name of names) {
    bundle[name].imports.forEach((next) => names.add(next));
  }
  // The code of the app is on its way already.
  const app = files.find((file) => file.isEntry);
  return [...names].filter((name) => name !== app.fileName);
}

// Puts src/start.js into index.html as a plain script, with all that it imports. So it runs before any other file is there.
const startScript = {
  name: "start-script",
  transformIndexHtml: {
    order: "post",
    async handler(html, { bundle }) {
      const [{ output }] = await build({
        configFile: false,
        // Vite can start from another folder than this one.
        root: import.meta.dirname,
        publicDir: false,
        logLevel: "error",
        define: { ENGINE_FILES: JSON.stringify(bundle ? getEngineFiles(bundle) : []) },
        build: {
          write: false,
          lib: { entry: "src/start.js", formats: ["iife"], name: "start" },
        },
      });
      return [{ tag: "script", children: output[0].code, injectTo: "head-prepend" }];
    },
  },
};

export default {
  // "./" makes the built page use paths next to it, so it works in any folder, like on GitHub Pages.
  base: "./",
  // A missing file gets a real 404, like on GitHub Pages. With the default ("spa"), the dev server
  // answers with index.html, so a land block that is all sea (no file, see land.js) never showed the sea.
  appType: "mpa",
  plugins: [startScript],
  // A small file of a painting stays a file. In the code it would load with the page, also for the views that never show.
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              name: "painting",
              // What only one view needs stays with it.
              minShareCount: 2,
              test: (id) => PAINTING_PARTS.test(id) && !PLACE_HELPERS.test(id),
            },
          ],
        },
      },
    },
  },
  // The tests (npm test) run in plain Node. A file whose code needs a page says so in its first line, "@vitest-environment jsdom", and
  // gets jsdom, a browser-like page in Node. That takes about half a second for each file.
  test: {
    environment: "node",
    setupFiles: ["tests/setup.js"],
    include: ["tests/**/*.test.js"],
  },
};
