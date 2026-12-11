import js from "@eslint/js";
import globals from "globals";

// ESLint finds likely bugs, such as a name that is used but never imported, and unused code.
// Prettier does the formatting, so no style rules here. Run it with npm run lint.
export default [
  // .claude/ holds the worktrees of Claude helpers: copies of this repo with their own changes.
  { ignores: ["dist/", "node_modules/", "tools/screenshots/out/", "inspo/", ".claude/"] },

  js.configs.recommended,

  // The app runs in the browser, as ES modules. So do the scripts the tools add to the page.
  {
    files: ["src/**/*.js", "tools/screenshots/after-load.js", "tools/speed/time-in-page.js"],
    languageOptions: { globals: globals.browser },
  },
  // freeze.js is added to the page before any module, as a plain script.
  {
    files: ["tools/screenshots/freeze.js"],
    languageOptions: { sourceType: "script", globals: globals.browser },
  },

  // The unit tests run in Node with jsdom, so they have both.
  {
    files: ["tests/**/*.js"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },

  // The tools and the UI tests are Node scripts with require(). The code inside their page.evaluate()
  // runs in the browser, so they get the browser names too.
  {
    files: ["tools/**/*.js", "tests/ui/**/*.js"],
    ignores: [
      "tools/screenshots/after-load.js",
      "tools/screenshots/freeze.js",
      "tools/speed/time-in-page.js",
    ],
    languageOptions: { sourceType: "commonjs", globals: { ...globals.node, ...globals.browser } },
  },

  // The config files run in Node.
  {
    files: ["*.mjs"],
    languageOptions: { globals: globals.node },
  },
];
