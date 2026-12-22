// Vite runs the clock while you work on it (npm start) and builds it for the web (npm run build).
// "./" makes the built page use paths next to it, so it works in any folder, like on GitHub Pages.
// The tests (npm test) run in jsdom, a browser-like page in Node, so the modules can load.
export default {
  base: "./",
  // A missing file gets a real 404, like on GitHub Pages. With the default ("spa"), the dev server
  // answers with index.html, so a land block that is all sea (no file, see land.js) never showed the sea.
  appType: "mpa",
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.js"],
    include: ["tests/**/*.test.js"],
    // Some tests watch a painted view for a whole day: 3 seconds alone, and more on a busy PC.
    testTimeout: 20000,
  },
};
