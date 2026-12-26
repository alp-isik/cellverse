// Makes src/cameras/roads/newfoundland.json: the highway cameras of Newfoundland and Labrador (Open Government Licence - Newfoundland and
// Labrador), for who looks up their own town. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-newfoundland.js <folder>
//
// list.json: https://services8.arcgis.com/aCyQID5qQcyrJMm2/arcgis/rest/services/TI_HighwayCamera/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { readList } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/newfoundland.json", import.meta.url);
// "https://www.gov.nl.ca/ti/highway-cams/cameras/sites/foxtrap/current.jpg"
const PICTURE = /\/sites\/([^/]+)\/current\.jpg$/;
// A sign with the wind, and no view. "Camera is undergoing extended repairs".
const NO_VIEW = /^Wreckhouse DMS|^Flowers Cove$/;
// A name for two places, or for a road.
const NAMES = {
  "Trans Labrador Highway": ["Happy Valley-Goose Bay", "Trans-Labrador Highway"],
  "Happy Valley/Goose Bay": ["Happy Valley-Goose Bay", "highway camera"],
};

function toRow({ geometry, properties: { location, url } }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const [name, spot] = NAMES[location] ?? [location.trim(), "highway camera"];
  return [PICTURE.exec(url)[1], name, spot, latitude, longitude];
}

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const rows = features.filter(({ properties }) => !NO_VIEW.test(properties.location)).map(toRow);
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
