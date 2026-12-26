// Makes src/cameras/roads/vitoria.json: the traffic cameras of the city of Vitoria-Gasteiz (CC BY 4.0). It asks nobody: load the list into
// the folder first, one time, with the address below.
//
//   node tools/build-roads-vitoria.js <folder>
//
// list.json: https://www.vitoria-gasteiz.org/c11-01w/cameras?action=list&format=GEOJSON
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/vitoria.json", import.meta.url);
// "Fuera de servicio" on the day of the look, and two between the windows of homes.
const LEFT_OUT = new Set(["CM02", "CM12", "CM23"]);

// The name in Spanish stands before the one in Basque: "Honduras#Honduras".
const nameSpot = (name) =>
  name
    .split("#")[0]
    .replace(/\s*[–-]\s*/g, " - ")
    .replace(/\s+/g, " ")
    .trim();

function toRow({ id, geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  return [id, "Vitoria-Gasteiz", nameSpot(properties.nombre), latitude, longitude];
}

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const addresses = features.map(({ id, properties }) => [id, properties.imagen]);
const working = findWorking(await readPictures(folder, Object.fromEntries(addresses)));
const rows = features.filter(({ id }) => working.has(id) && !LEFT_OUT.has(id)).map(toRow);
const kept = await pickRows(OUT, rows, { inTheApp: CAMERAS_OF_THE_WORLD });
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
