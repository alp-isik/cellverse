// Makes src/cameras/roads/luxembourg.json: the cameras of the motorways of Luxembourg (CC0). It asks nobody: load the list into the
// folder first, one time, with the address below.
//
//   node tools/build-roads-luxembourg.js <folder>
//
// list.kml: https://www.cita.lu/kml/cameras.kml, of https://data.public.lu/fr/datasets/cita-cameras-autoroute/
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readPictures } from "./road-pictures.js";
import { APART_IN_STREETS_KM, nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/luxembourg.json", import.meta.url);
// "Cette caméra est momentanément indisponible".
const CARD_WIDTH = 159;
const PLACEMARK =
  /<Placemark id="camera_(\d+)">\s*<name>(A\d+) - .*?<coordinates>([\d.]+),([\d.]+)/gs;

const folder = process.argv[2];
const list = [...(await fs.readFile(`${folder}/list.kml`, "utf8")).matchAll(PLACEMARK)];
const addresses = list.map(([, id]) => [
  id,
  `https://www.cita.lu/info_trafic/cameras/images/cccam_${id}.jpg`,
]);
const pictures = await readPictures(folder, Object.fromEntries(addresses));
const working = findWorking(pictures, ({ width }) => width === CARD_WIDTH, true);

function toRow([, id, road, east, north]) {
  const [latitude, longitude] = [north, east].map((degrees) => Number(Number(degrees).toFixed(4)));
  return [id, nameTown({ latitude, longitude }), `Motorway ${road}`, latitude, longitude];
}

const rows = list.filter(([, id]) => working.has(id)).map(toRow);
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD, APART_IN_STREETS_KM);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
