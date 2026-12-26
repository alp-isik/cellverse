// Makes src/cameras/roads/catalonia.json: the road cameras of the Government of Catalonia (its open licence for information). It asks
// nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-catalonia.js <folder>
//
// list.xml: https://www.gencat.cat/transit/opendata/cameres.xml, of https://analisi.transparenciacatalunya.cat/d/3tzz-6b9y
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readPictures } from "./road-pictures.js";
import { APART_IN_STREETS_KM, nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/catalonia.json", import.meta.url);
// "Imatges no disponibles" is a small file, and "Servei no disponible" a small picture. A real picture has over 100 KB.
const LEAST_BYTES = 20_000;
const LEAST_WIDTH = 704;
// The camera in Andorra has another owner, and no such address.
const CAMERA =
  /<gml:coordinates[^>]*>([\d.]+),([\d.]+)<(?:(?!<\/gml:featureMember).)*?<cite:carretera>(.*?)<.*?<cite:pk>([\d.]+)<.*?<cite:link>(?:http:\/\/mct\.gencat\.cat\/\S*?sctidcam=(\w+)\.gif)?/gs;

const folder = process.argv[2];
const list = [...(await fs.readFile(`${folder}/list.xml`, "utf8")).matchAll(CAMERA)].filter(
  ([, , , , , id]) => id !== undefined,
);
const addresses = list.map(([, , , , , id]) => [
  id,
  `https://mct.gencat.cat/mct2bo/RenderService?sctidcam=${id}.gif`,
]);
const pictures = await readPictures(folder, Object.fromEntries(addresses));
const isCard = ({ bytes, width }) => bytes < LEAST_BYTES || width < LEAST_WIDTH;
const working = findWorking(pictures, isCard, true);

function toRow([, east, north, road, km, id]) {
  const [latitude, longitude] = [north, east].map((degrees) => Number(Number(degrees).toFixed(4)));
  const spot = `Road ${road}, km ${Math.round(Number(km))}`;
  return [id, nameTown({ latitude, longitude }), spot, latitude, longitude];
}

const rows = list.filter(([, , , , , id]) => working.has(id)).map(toRow);
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD, APART_IN_STREETS_KM);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
