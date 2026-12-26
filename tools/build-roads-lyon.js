// Makes src/cameras/roads/lyon.json: the traffic cameras of the Lyon Metropolis (Licence Ouverte 2.0). It asks nobody: load the list
// into the folder first, one time, with the address below.
//
//   node tools/build-roads-lyon.js <folder>
//
// list.json: the GeoJSON of https://www.data.gouv.fr/datasets/cameras-web-criter-de-la-metropole-de-lyon
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { APART_IN_STREETS_KM, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/lyon.json", import.meta.url);
// "Image indisponible".
const CARD_WIDTH = 300;

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const addresses = features.map(({ properties }) => [properties.numeromaintenance, properties.url]);
const pictures = await readPictures(folder, Object.fromEntries(addresses));
const working = findWorking(pictures, ({ width }) => width === CARD_WIDTH, true);

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  return [properties.numeromaintenance, "Lyon", properties.libellelong, latitude, longitude];
}

const rows = features.map(toRow).filter(([id]) => working.has(id));
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD, APART_IN_STREETS_KM);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
