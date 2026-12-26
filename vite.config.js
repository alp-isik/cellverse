import { defineConfig, loadEnv } from "vite";
import { savedAnswers } from "./tests/saved-answers/plugin.js";
import { windyService } from "./windy/plugin.js";

const PLUGINS = {
  saved: () => [savedAnswers()],
  // The key stays in the server: it has no name that Vite puts into a page. The server may start in another folder.
  development: () => [
    windyService(loadEnv("development", import.meta.dirname, "WINDY_").WINDY_KEY),
  ],
};

// "npm run dev:saved" shows the app with saved answers, and blocks every other host.
export default defineConfig(({ mode }) => ({
  // The built page uses paths next to it, so it works at every address, also in a folder.
  base: "./",
  plugins: PLUGINS[mode]?.() ?? [],
  // The small places are the largest file (1.9 MB, 0.7 MB on the way), and they load only when they are needed.
  // The MIT license of three.js asks for its notice next to the built code.
  build: { chunkSizeWarningLimit: 2000, license: { fileName: "licenses.md" } },
}));
