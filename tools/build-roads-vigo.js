// Makes src/cameras/roads/vigo.json: the traffic cameras of the city of Vigo (ODC-By 1.0). It asks nobody: load the list into the folder
// first, one time, with the address below.
//
//   node tools/build-roads-vigo.js <folder>
//
// list.json: https://datos.vigo.org/data/trafico/camaras-trafico.json
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/vigo.json", import.meta.url);
// "Imagen no disponible". One camera has the same width, so it stays out too.
const CARD_WIDTH = 352;
// Homes close by, half a picture, and one of 176 px.
const LEFT_OUT = new Set(["09", "14", "15", "45", "47", "25"]);

const toRow = ({ id, nombre, lat, lon }) => [
  id,
  "Vigo",
  nombre.trim(),
  Number(lat.toFixed(4)),
  Number(lon.toFixed(4)),
];

const folder = process.argv[2];
const list = await readList(folder, "list.json");
const addresses = list.map(({ id, url }) => [id, url.replace("http:", "https:")]);
const pictures = await readPictures(folder, Object.fromEntries(addresses));
const working = findWorking(pictures, ({ width }) => width === CARD_WIDTH);
const rows = list
  .filter(({ id }) => working.has(id) && !LEFT_OUT.has(id))
  .map(toRow)
  .toSorted(([a], [b]) => working.get(b).width - working.get(a).width);
const kept = await pickRows(OUT, rows, { inTheApp: CAMERAS_OF_THE_WORLD });
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
