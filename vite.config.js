import { defineConfig } from "vite";
import { savedAnswers } from "./tests/saved/plugin.js";

// "npm run dev:saved" shows the app with saved answers, and blocks every other host.
export default defineConfig(({ mode }) => ({
  plugins: mode === "saved" ? [savedAnswers()] : [],
  // three.js alone is larger than the limit of the warning.
  build: { chunkSizeWarningLimit: 700 },
}));
