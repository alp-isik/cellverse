// Makes src/cameras/roads/british-columbia.json: the road cameras of DriveBC (Open Government Licence -
// British Columbia), for who looks up their own town. It asks nobody: load both lists into the folder first, one time.
//
//   node tools/build-roads-british-columbia.js <folder>
//
// webcams.csv: the open list, https://catalogue.data.gov.bc.ca/dataset/bc-highway-cams
// now.json: which cameras are on, and the time of their last picture, https://www.drivebc.ca/api/webcams/
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/british-columbia.json", import.meta.url);
const DAY_MS = 24 * 3600 * 1000;

// The license covers what the province owns, so the cameras of a partner stay out. A credit can also be a note on the ferry or the view.
const PARTNER = /courtesy|provided|co-?operation|installed and maintained/i;
// The line of cars at a ferry, or the road that crosses: after the other views of its place.
const SIDE_VIEW = /lineup|parking|onto|on-ramp|off-ramp/i;
// A view of a lake, a river or the sea: it goes before the other views of its place.
const WATER_VIEWS = "140 198 860 1030 1031 1049 1117 1150".split(" ");
// A cracked or colored lens, one that sees nothing but a blur or the water, or a pole right in front.
const BAD_VIEWS = "101 353 463 488 491 493 784 592 979 1076 1094".split(" ");
const WAYS = {
  N: "north",
  NE: "northeast",
  E: "east",
  SE: "southeast",
  S: "south",
  SW: "southwest",
  W: "west",
  NW: "northwest",
};

// Each value of the list stands in quotes, and "" is a quote in a text.
function readCsv(text) {
  const [head, ...lines] = text
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n(?=")/)
    .map((line) => [...line.matchAll(/"((?:[^"]|"")*)"/g)].map(([, value]) => value));
  return lines.map((line) =>
    Object.fromEntries(head.map((name, index) => [name, line[index].replaceAll('""', '"').trim()])),
  );
}

// The nearest town can lie on the other side of the border, or of the water north of Vancouver.
function nameTownHere(spot) {
  const town = nameTown(spot);
  if (town === "Blaine") {
    return "Surrey";
  }
  const isSouthOfWater = /^(West|North) Vancouver$/.test(town) && spot.latitude < 49.3;
  return isSouthOfWater ? "Vancouver" : town;
}

// "Hwy 17 at Saanich Road 1 - S" gives "Highway 17 at Saanich Road 1", and the way comes from the caption.
const nameSpot = (name) =>
  name
    .replace(/ ?- ?(N|S|E|W|NE|NW|SE|SW)$/, "")
    .replace(/ (north|south|east|west)(bound|ound)?$/i, "")
    .replace(/\bHwy\b/g, "Highway");

function toRow({ id, camName, caption, highway_number: highway, orientation, ...camera }) {
  const [latitude, longitude] = [camera.latitude, camera.longitude].map((degrees) =>
    Number(Number(degrees).toFixed(4)),
  );
  const place = nameSpot(camName);
  const town = nameTownHere({ latitude, longitude }) ?? place;
  const road = /^\d+\w?$/.test(highway) ? `highway ${highway}` : highway.replace(/ Rd$/, " Road");
  const way = /looking (?:at|toward)/i.test(caption) ? "" : ` looking ${WAYS[orientation]}`;
  const isSaid = place === town || place.toLowerCase().includes(road.toLowerCase());
  const spot = place === town ? `${road}${way}` : `${place}${isSaid ? "" : `, ${road}`}${way}`;
  return [id, town, spot, latitude, longitude];
}

const folder = process.argv[2];
const list = readCsv(await fs.readFile(`${folder}/webcams.csv`, "utf8"));
const now = new Map(
  (await readList(folder, "now.json")).map((camera) => [String(camera.id), camera]),
);
const newest = Math.max(
  ...[...now.values()].map((camera) => Date.parse(camera.last_update_modified)),
);
const isOn = ({ id }) =>
  now.get(id)?.is_on && newest - Date.parse(now.get(id).last_update_modified) < DAY_MS;

const cameras = list.filter((camera) => isOn(camera) && !PARTNER.test(camera.credit));
const addresses = cameras.map(({ id }) => [id, `https://www.drivebc.ca/images/${id}.jpg`]);
const working = findWorking(await readPictures(folder, Object.fromEntries(addresses)));
const getOrder = ({ id, caption }) =>
  WATER_VIEWS.includes(id) ? 0 : SIDE_VIEW.test(caption) ? 2 : 1;
const rows = cameras
  .filter(({ id }) => working.has(id) && !BAD_VIEWS.includes(id))
  .toSorted(
    (a, b) => getOrder(a) - getOrder(b) || working.get(b.id).sharp - working.get(a.id).sharp,
  )
  .map(toRow);
const kept = await pickRows(OUT, rows, { inTheApp: CAMERAS_OF_THE_WORLD });
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
