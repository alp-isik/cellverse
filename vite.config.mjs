// Vite runs the clock while you work on it (npm run dev) and builds it for the web (npm run build).
// "./" makes the built page use paths next to it, so it works in any folder, like on GitHub Pages.
// The tests (npm test) run in jsdom, a browser-like page in Node, so the modules can load.
export default {
  base: "./",
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.js"],
    include: ["tests/**/*.test.js"],
  },
};
