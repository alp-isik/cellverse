// Makes src/cameras/roads/ohio.json: the road cameras of Ohio (public domain), for who looks up their own town. It asks nobody: load the
// list into the folder first, one time, with the address below.
//
//   node tools/build-roads-ohio.js <folder>
//
// list.json: https://api.ohgo.com/roadmarkers/cameras, what the map of https://www.ohgo.com/ shows
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/ohio.json", import.meta.url);
// The map also shows some cameras of Kentucky, and they stand on another server.
const PICTURE = /^https:\/\/itscameras\.dot\.state\.oh\.us(?::443)?\/images\/(.+)$/;
const FOLDER = "https://itscameras.dot.state.oh.us/images/";
// "(City of Columbus) High St at Goodale St", "SR-159 at Delano Rd, D09-013".
const CITY = /^\(City of (\w+)\) /;
const OWNER = /^\([^)]+\) /;
// The nearest towns of some cameras stand across the river, in Kentucky.
const ACROSS_THE_RIVER = new Set(["Newport", "Fort Thomas"]);
const NUMBER = /, [A-Z\d-]*\d$/;

function toRow({ Location, Latitude, Longitude, Cameras }) {
  const id = PICTURE.exec(Cameras[0].LargeURL)[1];
  const [latitude, longitude] = [Latitude, Longitude].map((degrees) => Number(degrees.toFixed(4)));
  const nearest = nameTown({ latitude, longitude });
  const town = CITY.exec(Location)?.[1] ?? (ACROSS_THE_RIVER.has(nearest) ? "Cincinnati" : nearest);
  const spot = Location.replace(OWNER, "").replace(NUMBER, "").replace(/\s+/g, " ").trim();
  return [id, town ?? "Ohio", spot, latitude, longitude];
}

const folder = process.argv[2];
const list = await readList(folder, "list.json");
const cameras = list.filter(({ Cameras }) => PICTURE.test(Cameras[0]?.LargeURL));
const rows = cameras.map(toRow);
const addresses = Object.fromEntries(rows.map(([id]) => [id, FOLDER + encodeURI(id)]));
const working = findWorking(await readPictures(folder, addresses));
const views = rows.filter(([id]) => working.has(id)).map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
