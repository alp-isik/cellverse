// Makes src/cameras/roads/calgary.json: the traffic cameras of the City of Calgary (Open Government Licence - City of Calgary), for who
// looks up their own street. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-calgary.js <folder>
//
// list.json: https://data.calgary.ca/resource/k7p9-kppz.json?$limit=1000
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/calgary.json", import.meta.url);

const readId = ({ camera_url: { url } }) => /\/loc(\d+)\.jpg$/.exec(url)[1];

function toRow(camera) {
  const [longitude, latitude] = camera.point.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const spot = camera.camera_location.trim().replace(/ *[/&] */g, " at ");
  return [readId(camera), "Calgary", spot, latitude, longitude];
}

const folder = process.argv[2];
const cameras = await readList(folder, "list.json");
const addresses = cameras.map((camera) => [readId(camera), camera.camera_url.url]);
const working = findWorking(await readPictures(folder, Object.fromEntries(addresses)));
const getSharp = ([id]) => working.get(id).sharp;
const rows = cameras
  .map(toRow)
  .filter(([id]) => working.has(id))
  .toSorted((a, b) => getSharp(b) - getSharp(a));
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${cameras.length} cameras to ${fileURLToPath(OUT)}`);
