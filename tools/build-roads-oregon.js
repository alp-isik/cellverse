// Makes src/cameras/roads/oregon.json: the road cameras of Oregon (its Department of Transportation lets everybody use them, with credit),
// for who looks up their own town. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-oregon.js <folder>
//
// list.json: https://tripcheck.com/Scripts/map/data/cctvinventory.js
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/oregon.json", import.meta.url);
const PICTURES = "https://tripcheck.com/RoadCams/cams/";
// The site also shows some cameras of its neighbors, and these have rules of their own.
const OF_OTHERS = /\b(California|Idaho|Washington) (?!County|Co\b)/;
const SOUTH = 41.99;
// "Portland - NE Airport Way at 138th", "Clackamas Co - Stafford at Boeckman Rd".
const WITH_OWNER = /^([A-Z][\w. ]+?) - (.+)$/;
const COUNTY = /\b(Co|Cnty|County)$/;
// "This image is currently unavailable", in black, blue or red on white.
const isCard = ({ bright }) => bright > 192;

// "US20 at Santiam Pass" gives "Santiam Pass", for a place that no list of towns holds.
const nameAfter = (spot) => /(?:\bat|@) (.+?)(?: - .+)?$/.exec(spot)?.[1] ?? "Oregon";

function toRow({ filename, title, latitude, longitude }) {
  const place = [latitude, longitude].map((degrees) => Number(degrees.toFixed(4)));
  const whole = title.replace("Portand", "Portland").replace(/\s+/g, " ").trim();
  const [, owner, rest] = WITH_OWNER.exec(whole) ?? [null, null, whole];
  const isTown = owner !== null && !COUNTY.test(owner) && !/\d/.test(owner);
  const spot = isTown || COUNTY.test(owner ?? "") ? rest : whole;
  const town = isTown ? owner : nameTown({ latitude, longitude });
  return [filename, town ?? nameAfter(spot), spot, ...place];
}

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const cameras = features
  .map(({ attributes }) => attributes)
  .filter(({ title, latitude }) => latitude > SOUTH && !OF_OTHERS.test(title));
const addresses = cameras.map(({ filename }) => [
  filename,
  PICTURES + encodeURIComponent(filename),
]);
const working = findWorking(await readPictures(folder, Object.fromEntries(addresses)), isCard);
const rows = cameras.map(toRow).filter(([id]) => working.has(id));
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
