// Makes src/cameras/roads/ontario.json: the highway cameras of Ontario (Open Government Licence - Ontario), for who looks up their own
// town. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-ontario.js <folder>
//
// list.json: https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/Ontario_511/FeatureServer/2/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=json, the open copy of the list of Ontario 511
// still.json: the ids of the cameras that still showed an old date at a second look, such as all of the roads of Ottawa in December 2026.
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/ontario.json", import.meta.url);

const TORONTO = new URL("../src/cameras/roads/toronto.json", import.meta.url);
// "Image Unavailable" and "Camera view currently not available" always have the same size.
const CARD_BYTES = new Set([20955, 30135, 50046]);

function toRow({ Id, Location, Roadway, Latitude, Longitude }) {
  const [latitude, longitude] = [Latitude, Longitude].map((degrees) =>
    Number(Number(degrees).toFixed(4)),
  );
  const spot = (Location || Roadway).replace(/\s+/g, " ").trim();
  return [Id, nameTown({ latitude, longitude }) ?? nameAfter(spot), spot, latitude, longitude];
}

// "Highway 11 near Marten River" gives "Marten River", for a place that no list of towns holds.
const nameAfter = (spot) => /.*(?:\bat|\bnear|@) (.+)$/i.exec(spot)?.[1] ?? "Ontario";

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const cameras = features.map(({ attributes }) => attributes);
const addresses = Object.fromEntries(cameras.map(({ Id, Url }) => [Id, Url]));
const still = new Set(await readList(folder, "still.json"));
const working = findWorking(await readPictures(folder, addresses), ({ bytes }) =>
  CARD_BYTES.has(bytes),
);
const rows = cameras.filter(({ Id }) => working.has(Id) && !still.has(Id)).map(toRow);
// The city has its own list, and some of its cameras stand in both.
const ofToronto = JSON.parse(await fs.readFile(TORONTO, "utf8")).map(
  ([, , , latitude, longitude]) => ({ latitude, longitude }),
);
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, [...CAMERAS_OF_THE_WORLD, ...ofToronto]);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
