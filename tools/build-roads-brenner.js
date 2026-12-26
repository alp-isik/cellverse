// Makes src/cameras/roads/brenner.json: the cameras of the Brenner motorway in Italy (CC0). It asks nobody: load the list into the
// folder first, one time, with the address below.
//
//   node tools/build-roads-brenner.js <folder>
//
// list.json: https://tourism.api.opendatahub.com/v1/WebcamInfo?pagesize=200&source=a22
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { APART_IN_STREETS_KM, nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/brenner.json", import.meta.url);
// "TVCC attualmente non disponibile" is white and orange. No road is so bright at night.
const CARD_BRIGHT = 200;

const folder = process.argv[2];
const list = (await readList(folder, "list.json")).Items;
const getId = ({ Webcamurl }) => /(km\d+)\.jpg$/.exec(Webcamurl)[1];
const addresses = list.map((camera) => [getId(camera), camera.Webcamurl]);
const pictures = await readPictures(folder, Object.fromEntries(addresses));
const working = findWorking(pictures, ({ bright }) => bright > CARD_BRIGHT, true);

function toRow(camera) {
  const [{ Latitude: latitude, Longitude: longitude }] = camera.GpsInfo;
  const id = getId(camera);
  const spot = `Brenner motorway A22, km ${id.replace("km", "")}`;
  return [id, nameTown({ latitude, longitude }), spot, latitude, longitude];
}

const rows = list.filter((camera) => working.has(getId(camera))).map(toRow);
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD, APART_IN_STREETS_KM);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
