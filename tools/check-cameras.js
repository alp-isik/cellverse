// Asks each live video and each picture camera once if it still works, and writes the ones that the app leaves out to a file. The job
// in .github/workflows/deploy-pages.yml runs it once a day, and puts the file next to index.html.
//
//   node tools/check-cameras.js <file to write> [address of the last down.json] [--most=20]
//
// --most: only so many cameras of each source, to try it. Live videos need the key YOUTUBE_KEY in the environment.
import fs from "node:fs/promises";
import { parseArgs } from "node:util";
import { createServer } from "vite";
import { checkCameras, loadLast } from "./camera-check.js";

const { values, positionals } = parseArgs({
  options: { most: { type: "string" } },
  allowPositionals: true,
});
const [out, lastAddress] = positionals;
if (out === undefined) {
  throw new Error("Which file? The first lines of this file say how to run it.");
}

// The lists are modules of the app, and Vite reads them as the app does.
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
  appType: "custom",
  logLevel: "error",
});
const { loadAllLists } = await vite.ssrLoadModule("/tools/lists.js");
const lists = await loadAllLists();
await vite.close();

const most = values.most && Number(values.most);
const down = await checkCameras(lists, await loadLast(lastAddress), new Date(), most);
await fs.writeFile(out, `${JSON.stringify(down)}\n`);
