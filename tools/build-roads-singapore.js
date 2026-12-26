// Makes src/cameras/roads/singapore.json: the traffic cameras of the Land Transport Authority (Singapore Open Data Licence). It asks
// nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-singapore.js <folder>
//
// list.json: https://api.data.gov.sg/v1/transport/traffic-images
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { readList } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/singapore.json", import.meta.url);

// The list has only numbers. The signs in each picture say what it shows.
const SPOTS = {
  2701: "The Causeway to Johor",
  2702: "Woodlands Checkpoint",
  2704: "Bukit Timah Expressway at Woodlands Avenue 3",
  4703: "Tuas Second Link, the bridge to Johor",
  4712: "Ayer Rajah Expressway at Tuas",
  4713: "Tuas Checkpoint",
  4798: "Sentosa Gateway, looking to Telok Blangah",
  4799: "Sentosa Gateway, looking to Sentosa",
};

const toFour = (degrees) => Number(degrees.toFixed(4));

const [{ cameras }] = (await readList(process.argv[2], "list.json")).items;
const rows = cameras.map(({ camera_id: id, location: { latitude, longitude } }) => [
  id,
  "Singapore",
  SPOTS[id],
  toFour(latitude),
  toFour(longitude),
]);
const kept = await pickRows(OUT, rows, { inTheApp: CAMERAS_OF_THE_WORLD });
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${cameras.length} cameras to ${fileURLToPath(OUT)}`);
