// Makes src/cameras/roads/malaga.json: the traffic cameras of the city of Málaga (Ayuntamiento de Málaga, CC BY-SA), for who looks up
// their own street. It asks nobody: load the list into the folder first, one time, with the address below. Run build-roads-spain.js
// before it: the cameras of the large roads around the city are in that list.
//
//   node tools/build-roads-malaga.js <folder>
//
// list.csv: https://datosabiertos.malaga.eu/recursos/transporte/trafico/da_camarasTrafico-4326.csv
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readPictures } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/malaga.json", import.meta.url);
const SPAIN = new URL("../src/cameras/roads/spain.json", import.meta.url);
// The streets, the address, the place and the picture. A text in quotes can hold a new line.
const CAMERA =
  /,\d+,TV\d+-([^,]*),("[^"]*"|[^,]*),(?:"[^"]*"|[^,]*),POINT \((\S+) (\S+)\),[^\n]*\/(TV-\d+)\.jpg/g;

const nameSpot = (streets) =>
  streets
    .replace(/"|^Situación: /g, "")
    .replace(/\s+/g, " ")
    .replace(/ [–-] /g, " at ")
    .trim()
    .replace(/\.$/, "");

const toRow = ([, name, streets, longitude, latitude, id]) => [
  id,
  "Málaga",
  nameSpot(streets) || nameSpot(name),
  Number(Number(latitude).toFixed(4)),
  Number(Number(longitude).toFixed(4)),
];

const folder = process.argv[2];
const cameras = [...(await fs.readFile(`${folder}/list.csv`, "utf8")).matchAll(CAMERA)].map(toRow);
const addresses = cameras.map(([id]) => [
  id,
  `https://ctraficomovilidad.malaga.eu/recursos/movilidad/camaras_trafico/${id}.jpg`,
]);
const working = findWorking(await readPictures(folder, Object.fromEntries(addresses)));
const getSharp = ([id]) => working.get(id).sharp;
const rows = cameras
  .filter(([id]) => working.has(id))
  .toSorted((a, b) => getSharp(b) - getSharp(a));
const roads = JSON.parse(await fs.readFile(SPAIN, "utf8")).map(([, , , latitude, longitude]) => ({
  latitude,
  longitude,
}));
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, [...CAMERAS_OF_THE_WORLD, ...roads]);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${cameras.length} cameras to ${fileURLToPath(OUT)}`);
