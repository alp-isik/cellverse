// Makes src/cameras/roads/new-south-wales.json: the traffic cameras of New South Wales in Australia (Transport for NSW, CC BY), for who
// looks up their own street. It asks nobody: load the list into the folder first, one time, with the address below. The source refuses
// a script that calls itself Python, and a browser without a window.
//
//   node tools/build-roads-new-south-wales.js <folder>
//
// list.json: https://data.livetraffic.com/cameras/traffic-cam.json
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/new-south-wales.json", import.meta.url);
const PICTURE = /\/livetraffic-webcams\/cameras\/([\w-]+)\.jpeg$/;
// "This webcam is currently offline".
const isCard = ({ bright, contrast }) => bright === 164 && contrast === 79;

// "Kent Street (Sydney)" has the street and the place, and "Wisemans ferry (North)" only the side.
const TITLE = /^(.*?) \((?!(?:North|South|East|West)\b)(.*)\)$/;

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const [, street, place] = TITLE.exec(properties.title.trim()) ?? [];
  const way = / (?:looking|facing) (?:directly )?((?:north|south)?(?:east|west)?)\b/i.exec(
    properties.view,
  )?.[1];
  const spot = [street ?? properties.title.trim(), way && `looking ${way.toLowerCase()}`].filter(
    Boolean,
  );
  const name = place ?? nameTown({ latitude, longitude }) ?? properties.title.trim();
  return [PICTURE.exec(properties.href)[1], name, spot.join(", "), latitude, longitude];
}

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const cameras = features.filter(({ properties }) => PICTURE.test(properties.href));
const addresses = cameras.map(({ properties: { href } }) => [PICTURE.exec(href)[1], href]);
const working = findWorking(await readPictures(folder, Object.fromEntries(addresses)), isCard);
const getSharp = ([id]) => working.get(id).sharp;
const rows = cameras
  .map(toRow)
  .filter(([id]) => working.has(id))
  .toSorted((a, b) => getSharp(b) - getSharp(a));
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
