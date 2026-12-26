// Makes src/cameras/roads/spain.json: one view at each place of the road cameras of Spain (Dirección General de Tráfico, CC BY), for who
// looks up their own town. The Basque Country and Catalonia have their own road offices, and are not in it. It asks nobody: load the
// list into the folder first, one time, with the address below.
//
//   node tools/build-roads-spain.js <folder>
//
// list.xml: https://nap.dgt.es/datex2/v3/dgt/DevicePublication/camaras_datex2_v36.xml
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readPictures } from "./road-pictures.js";
import { nameTown, pickRows, readPlacesOf, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/spain.json", import.meta.url);
// The city has its own list, and some cameras stand in both.
const MALAGA = new URL("../src/cameras/roads/malaga.json", import.meta.url);
// A grey card, and a black one with "No video".
const CARD_WIDTHS = [639, 587];

const readValue = (entry, name) => new RegExp(`<\\w+:${name}>([^<]+)<`).exec(entry)?.[1].trim();

function toRow(entry) {
  const id = /^ [^>]*\bid="(\d+)"/.exec(entry)[1];
  const [latitude, longitude] = ["latitude", "longitude"].map((name) =>
    Number(Number(readValue(entry, name)).toFixed(4)),
  );
  const road = readValue(entry, "roadName");
  const km = Math.round(Number(readValue(entry, "kilometerPoint")));
  return [id, nameTown({ latitude, longitude }) ?? road, `${road}, km ${km}`, latitude, longitude];
}

const folder = process.argv[2];
const list = await fs.readFile(`${folder}/list.xml`, "utf8");
const cameras = list.split("<ns2:device").filter((entry) => entry.includes("deviceUrl>"));
const addresses = cameras.map((entry) => [toRow(entry)[0], readValue(entry, "deviceUrl")]);
const working = findWorking(
  await readPictures(folder, Object.fromEntries(addresses)),
  ({ width }) => CARD_WIDTHS.includes(width),
);
const getSharp = ([id]) => working.get(id).sharp;
const rows = cameras
  .map(toRow)
  .filter(([id]) => working.has(id))
  .toSorted((a, b) => getSharp(b) - getSharp(a));
const kept = await pickRows(OUT, rows, {
  inTheApp: CAMERAS_OF_THE_WORLD,
  otherList: await readPlacesOf(MALAGA),
});
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${cameras.length} cameras to ${fileURLToPath(OUT)}`);
