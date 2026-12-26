// Makes src/cameras/roads/london.json: the traffic cameras of Transport for London (its licence for transport data, from version 2.0 of
// the Open Government Licence). It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-london.js <folder>
//
// list.json: https://api.tfl.gov.uk/Place/Type/JamCam
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { APART_IN_STREETS_KM, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/london.json", import.meta.url);

const getId = ({ id }) => id.replace("JamCams_", "");
const getProperty = ({ additionalProperties }, name) =>
  additionalProperties.find(({ key }) => key === name)?.value;
const isLoud = (name) => /[A-Z]{4}/.test(name) && !/[a-z]/.test(name);
// "Old Kent Rd/Glengall Rd" gives "Old Kent Rd / Glengall Rd", but the way "E/B" stays, "Tunnel House (Fixed)" loses its end, and
// "DURSLEY ROAD" gives "Dursley Road".
const nameSpot = (name) =>
  (isLoud(name) ? name.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) : name)
    .replace(/\s*\(fixed\)/i, "")
    .replace(/(?<!\b[NSEW])\s*\/\s*/g, " / ")
    .replace(/\s+/g, " ")
    .trim();
const toRow = (camera) => [
  getId(camera),
  "London",
  nameSpot(camera.commonName),
  Number(camera.lat.toFixed(4)),
  Number(camera.lon.toFixed(4)),
];

const folder = process.argv[2];
const list = await readList(folder, "list.json");
// The others send a grey card: "Camera offline".
const open = list.filter((camera) => getProperty(camera, "available") === "true");
const addresses = open.map((camera) => [getId(camera), getProperty(camera, "imageUrl")]);
const working = findWorking(await readPictures(folder, Object.fromEntries(addresses)));
const getSharp = ([id]) => working.get(id).sharp;
const rows = open
  .map(toRow)
  .filter(([id]) => working.has(id))
  .toSorted((a, b) => getSharp(b) - getSharp(a));
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD, APART_IN_STREETS_KM);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
