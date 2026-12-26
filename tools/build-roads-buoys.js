// Makes src/cameras/roads/buoys.json: the cameras on the weather buoys of the National Data Buoy Center (NOAA, public domain), far out at
// sea. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-buoys.js <folder>
//
// list.json: https://www.ndbc.noaa.gov/buoycams.php
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { readList } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/buoys.json", import.meta.url);

// The picture of a buoy holds six views side by side. For each buoy: its sea, where it swims, and the number of its best view (1 to 6),
// picked by eye in daylight: no mast, no wet lens, no dead camera. A buoy that is not here had no picture on that day.
const BUOYS = {
  41004: ["Atlantic Ocean", "76 km southeast of Charleston", 4],
  41009: ["Atlantic Ocean", "37 km east of Cape Canaveral", 4],
  41010: ["Atlantic Ocean", "220 km east of Cape Canaveral", 5],
  41025: ["Atlantic Ocean", "Diamond Shoals, off Cape Hatteras", 4],
  41040: ["Atlantic Ocean", "870 km east of Martinique", 6],
  41041: ["Atlantic Ocean", "1,650 km east of Martinique", 2],
  41043: ["Atlantic Ocean", "310 km northeast of San Juan", 4],
  41046: ["Atlantic Ocean", "620 km east of San Salvador Island", 2],
  41047: ["Atlantic Ocean", "650 km northeast of Nassau", 4],
  41049: ["Atlantic Ocean", "560 km southeast of Bermuda", 2],
  42001: ["Gulf of Mexico", "330 km south of the Mississippi", 1],
  42035: ["Gulf of Mexico", "41 km east of Galveston", 6],
  42036: ["Gulf of Mexico", "210 km northwest of Tampa", 4],
  42039: ["Gulf of Mexico", "210 km southeast of Pensacola", 5],
  42055: ["Gulf of Mexico", "400 km northeast of Veracruz", 4],
  42056: ["Caribbean Sea", "220 km southeast of Cozumel", 5],
  42058: ["Caribbean Sea", "390 km southeast of Kingston", 2],
  42060: ["Caribbean Sea", "120 km west of Montserrat", 4],
  44008: ["Atlantic Ocean", "100 km southeast of Nantucket", 3],
  44011: ["Atlantic Ocean", "Georges Bank, 310 km east of Hyannis", 5],
  44013: ["Atlantic Ocean", "30 km east of Boston", 4],
  44014: ["Atlantic Ocean", "120 km east of Virginia Beach", 5],
  44020: ["Nantucket Sound", "between Cape Cod and Nantucket", 4],
  44027: ["Atlantic Ocean", "37 km southeast of Jonesport", 2],
  44065: ["Atlantic Ocean", "the entrance of New York Harbor", 5],
  46002: ["Pacific Ocean", "510 km west of Coos Bay", 4],
  46005: ["Pacific Ocean", "560 km west of Aberdeen", 5],
  46013: ["Pacific Ocean", "off Bodega Bay", 3],
  46014: ["Pacific Ocean", "35 km north of Point Arena", 4],
  46015: ["Pacific Ocean", "28 km west of Port Orford", 5],
  46022: ["Pacific Ocean", "31 km southwest of Eureka", 2],
  46025: ["Pacific Ocean", "61 km southwest of Santa Monica", 5],
  46026: ["Pacific Ocean", "33 km west of San Francisco", 3],
  46027: ["Pacific Ocean", "15 km northwest of Crescent City", 3],
  46029: ["Pacific Ocean", "37 km west of the Columbia River", 5],
  46041: ["Pacific Ocean", "off Cape Elizabeth", 4],
  46042: ["Pacific Ocean", "50 km west of Monterey", 3],
  46047: ["Pacific Ocean", "Tanner Bank, 220 km west of San Diego", 3],
  46050: ["Pacific Ocean", "37 km west of Newport", 4],
  46059: ["Pacific Ocean", "660 km west of San Francisco", 4],
  46066: ["Pacific Ocean", "570 km south of Kodiak", 6],
  46069: ["Pacific Ocean", "26 km southwest of Santa Rosa Island", 5],
  46072: ["Pacific Ocean", "430 km southwest of Dutch Harbor", 1],
  46073: ["Bering Sea", "380 km northwest of Dutch Harbor", 5],
  46075: ["Pacific Ocean", "160 km south of Sand Point", 2],
  46077: ["Shelikof Strait", "between Kodiak Island and Alaska", 5],
  46078: ["Pacific Ocean", "190 km south of Kodiak Island", 6],
  46088: ["Strait of Juan de Fuca", "31 km northeast of Port Angeles", 5],
  46089: ["Pacific Ocean", "160 km northwest of Tillamook", 4],
  51000: ["Pacific Ocean", "450 km northeast of Honolulu", 3],
  51001: ["Pacific Ocean", "350 km northwest of Kauai", 6],
  51002: ["Pacific Ocean", "400 km southwest of Hilo", 5],
  51003: ["Pacific Ocean", "380 km southwest of Honolulu", 1],
  51004: ["Pacific Ocean", "380 km southeast of Hilo", 5],
  51101: ["Pacific Ocean", "340 km northwest of Kauai", 6],
};

const list = await readList(process.argv[2], "list.json");
const rows = list
  .filter(({ id }) => id in BUOYS)
  .map(({ id, lat, lng }) => {
    const [sea, place, view] = BUOYS[id];
    return [id, sea, `buoy ${id}, ${place}`, lat, lng, view];
  });
const kept = await pickRows(OUT, rows, { inTheApp: CAMERAS_OF_THE_WORLD });
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} buoys to ${fileURLToPath(OUT)}`);
