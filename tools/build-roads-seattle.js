// Makes src/cameras/roads/seattle.json: the traffic cameras of the City of Seattle (open data), for who looks up their own town. It asks
// nobody: load the two lists into the folder first, one time, with the addresses below.
//
//   node tools/build-roads-seattle.js <folder>
//
// list.json, the open data, with the cameras that the city owns:
//   https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/SDOT_Traffic_Cameras/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=2000
// map.json, the name of the picture of each one: https://web.seattle.gov/Travelers/api/Map/Data?zoomId=17&type=2
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/seattle.json", import.meta.url);
const PICTURES = "https://www.seattle.gov/trafficcams/images/";

// "Camera under maintenance".
const CARD_WIDTH = 352;
// It stands somewhere else after each road work.
const PORTABLE = /^SDOT_Portable/;
// Homes close by, or a pole or branches right in front.
const BAD_VIEWS = new Set([
  "15_NE_Northgate_EW.jpg",
  "18_NE_65_SEC.jpg",
  "24_NW_Market_EW.jpg",
  "Delridge_SW_Juneau_NEC.jpg",
  "Greenwood_N_117_NS.jpg",
  "MLK_E_Yesler_NS.jpg",
  "23_Alder_NS.jpg",
  "Montlake_SR520_WB-Ramp.jpg",
  "University_NE_43_SEC.jpg",
]);
// What a name says too: the way a camera looks ("NS", "EW"), its corner ("NEC") or its number.
const VIEW = / (NS|EW|[NS][EW]C?|\d)(?: ?- ?(NS|EW))?$/;

// Its list has the name of the file here.
const NAMES = { Delridge_SW_Juneau_NEC: "Delridge Way SW & SW Juneau St" };

// "15th Ave NW & NW 65th St NS" gives "15th Ave NW at NW 65th St".
const nameSpot = (text) =>
  (NAMES[text] ?? text)
    .trim()
    .replace(VIEW, "")
    .replace(/\bWy\b/g, "Way")
    .replace(/ ?[&@] ?/g, " at ")
    .replace(/\s+/g, " ")
    // One name has a loose dash where its view was.
    .replace(/ -$/, "");

function toRow({ id, text, coordinates }) {
  const [longitude, latitude] = coordinates.map((degrees) => Number(degrees.toFixed(4)));
  return [id, "Seattle", nameSpot(text), latitude, longitude];
}

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const map = await readList(folder, "map.json");
const files = new Map(
  map.Features.flatMap(({ Cameras }) => Cameras).map(({ Id, ImageUrl }) => [Id, ImageUrl]),
);
const cameras = features
  .map(({ geometry, properties }) => ({
    id: files.get(properties.UNITID),
    text: properties.LOCATION,
    coordinates: geometry.coordinates,
  }))
  .filter(({ id }) => id && !PORTABLE.test(id) && !BAD_VIEWS.has(id));
const addresses = Object.fromEntries(cameras.map(({ id }) => [id, PICTURES + id]));
const working = findWorking(
  await readPictures(folder, addresses),
  ({ width }) => width === CARD_WIDTH,
);
const rows = cameras
  .filter(({ id }) => working.has(id))
  .toSorted((a, b) => working.get(b.id).sharp - working.get(a.id).sharp)
  .map(toRow);
const kept = await pickRows(OUT, rows, { inTheApp: CAMERAS_OF_THE_WORLD });
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
