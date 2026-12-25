import { defineConfig } from "vite";
import { savedAnswers } from "./tests/saved/plugin.js";

// "npm run dev:saved" shows the app with saved answers, and blocks every other host.
export default defineConfig(({ mode }) => ({
  plugins: mode === "saved" ? [savedAnswers()] : [],
  // The small places are the largest file (1.9 MB, 0.7 MB on the way), and they load only when they are needed.
  build: { chunkSizeWarningLimit: 2000 },
}));
