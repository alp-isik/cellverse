// Counts all lists and writes src/cameras/counts.json, so the app says the true number before the lists load:
//
//   node tools/count-lists.js
//
// Run it when a list has changed. tests/counts.test.js tells when it was forgotten.
import fs from "node:fs/promises";
import { createServer } from "vite";

const OUT = new URL("../src/cameras/counts.json", import.meta.url);

// The lists are modules of the app, and Vite reads them as the app does.
const vite = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: "custom",
  logLevel: "error",
});
const { countLists } = await vite.ssrLoadModule("/tools/lists.js");
const counts = await countLists();
await vite.close();
await fs.writeFile(OUT, `${JSON.stringify(counts, null, 2)}\n`);
console.log(counts);
