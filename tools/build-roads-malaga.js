// Makes src/cameras/roads/malaga.json: the traffic cameras of the City of Málaga (CC BY 4.0). It asks nobody: load the list into the
// folder first, one time, with the address below.
//
//   node tools/build-roads-malaga.js <folder>
//
// list.csv: "da_camarasTrafico-4326.csv" of https://datosabiertos.malaga.eu/dataset/camaras-de-trafico
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readPictures } from "./road-pictures.js";
import { keepEachCorner, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/malaga.json", import.meta.url);
// FID, ID, name, what it shows, then its place and its picture. Only what it shows and the street may stand in quotes.
const CAMERA =
  /^da_camaras[^,]*,\d+,("[^"]*"|[^,]*),("[^"]*"|[^,]*),.*?POINT \((\S+) (\S+)\).*\/([\w-]+)\.jpg\s*$/gm;

const folder = process.argv[2];
const list = [...(await fs.readFile(`${folder}/list.csv`, "utf8")).matchAll(CAMERA)];
const addresses = list.map(([, , , , , id]) => [
  id,
  `https://ctraficomovilidad.malaga.eu/recursos/movilidad/camaras_trafico/${id}.jpg`,
]);
const pictures = await readPictures(folder, Object.fromEntries(addresses));
const working = findWorking(pictures, () => false, true);

const tidy = (words) =>
  words
    .replace(/"/g, "")
    .replace(/\s+/g, " ")
    .replace(/\.? ?$/, "");
// One camera has only a name: "TV09-MANUEL AZAÑA" gives "Manuel Azaña".
const readName = (name) =>
  tidy(name)
    .replace(/^TV\W?\d+\W+/, "")
    .toLowerCase()
    .replace(/(?<!\p{L})\p{L}/gu, (letter) => letter.toUpperCase());

function toRow([, name, shows, east, north, id]) {
  const [latitude, longitude] = [north, east].map((degrees) => Number(Number(degrees).toFixed(4)));
  const spot = tidy(shows) || readName(name);
  return [id, "Málaga", spot, latitude, longitude];
}

const rows = list.filter(([, , , , , id]) => working.has(id)).map(toRow);
const kept = keepEachCorner(rows, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
