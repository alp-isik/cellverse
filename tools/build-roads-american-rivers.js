// Makes src/cameras/roads/american-rivers.json: the cameras at the rivers of the United States (U.S. Geological Survey, public domain),
// for who looks up their own town. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-american-rivers.js <folder>
//
// list.json: https://api.waterdata.usgs.gov/nims/v0/cameras
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { readList } from "./road-pictures.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/american-rivers.json", import.meta.url);
const CHOSEN = new URL("../src/cameras/america/cameras.json", import.meta.url);
const DAY_MS = 24 * 3600 * 1000;
// A ruler in the water, a pipe, a ditch at a field, and a camera under water or for warmth.
const NO_VIEW =
  /staff|flume|agridrain|bioreactor|overland flow|waterway number|edge of field|\bweir\b|\btile\b|fish camera|thermal|storm sewer|\binlet\b|outlet flume/i;
// A lens that shows one pink color.
const DEAD = new Set(["WI_Ashland_Breakwater_Lighthouse_Chequamegon_Bay_LIGHTHOUSE"]);
const ZONES = {
  "US/Eastern": "America/New_York",
  "US/East-Indiana": "America/Indiana/Indianapolis",
  "US/Central": "America/Chicago",
  "US/Mountain": "America/Denver",
  "US/Arizona": "America/Phoenix",
  "US/Alaska": "America/Anchorage",
};
// The list gives a wrong time zone for these.
const RIGHT_ZONES = {
  ID_Clearwater_River_at_Orofino: "America/Los_Angeles",
  ID_Clearwater_River_at_Spalding: "America/Los_Angeles",
  ID_South_Fork_Coeur_d_Alene_River_above_Placer_Creek_at_Wallace: "America/Los_Angeles",
  IN_Kankakee_River_at_Shelby: "America/Chicago",
  IN_Spillway_Downstream_of_Dunns_Bridge: "America/Chicago",
  MI_East_Branch_St_Joseph_River_at_Territorial_Road_near_Waldron: "America/New_York",
  ND_Crooked_Creek_near_Emerson: "America/Denver",
  ND_Little_Missouri_River_at_Marmarth: "America/Denver",
  NY_East_Branch_Ausable_River_at_Au_Sable_Forks: "America/New_York",
  SD_Cheyenne_River_near_Wasta: "America/Denver",
  SD_Rapid_Creek_above_Canyon_Lake_near_Rapid_City: "America/Denver",
  SD_Rapid_Creek_at_Rapid_City: "America/Denver",
  SD_Spearfish_Creek_at_Spearfish: "America/Denver",
  TX_Blanco_River_at_Wimberley: "America/Chicago",
};
// How the list shortens its words.
const LONG = [
  [/\bnr\b/gi, "near"],
  [/\babv\b/gi, "above"],
  [/\bblw\b/gi, "below"],
  [/\b(Rv|Riv|R)\b\.?/g, "River"],
  [/\b(Ck|Cr|C)\b\.?/g, "Creek"],
  [/\bFk\b/g, "Fork"],
  [/\bLk\b/g, "Lake"],
  [/\bBr\b/g, "Bridge"],
  [/\b(HWY|Hwy)\b/g, "Highway"],
];
const SMALL = /^(at|near|above|below|of|the|in|on|and|from|to)$/i;

// "RIO RUIDOSO ABOVE RUIDOSO" gives "Rio Ruidoso above Ruidoso".
const isLoud = (name) => !/[a-z]{2}/.test(name.replace(/\b(near|above|below|at|of|the)\b/g, ""));
const quieten = (name, loud) =>
  name
    .split(" ")
    .map((word, i) => {
      if (i > 0 && SMALL.test(word)) {
        return word.toLowerCase();
      }
      return (loud ? /^[A-Z]{2,}$/ : /^[A-Z]{4,}$/).test(word)
        ? word[0] + word.slice(1).toLowerCase()
        : word;
    })
    .join(" ");

// "Sacramento R A Rio Vista" of California: an A alone is "at" there. The name of the state at the end goes.
function nameSpot(state, name) {
  const long = LONG.reduce((text, [short, word]) => text.replace(short, word), name);
  const whole = state === "CA" ? long.replace(/ A (?=\w{2})/g, " at ") : long;
  const plain = whole.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  return quieten(plain.replace(new RegExp(`,? ${state}$`), ""), isLoud(name));
}

// "Kickapoo River at La Farge" gives "La Farge", for a place that no list of towns holds.
const nameAfter = (spot) => / (?:at|near) ([A-Z][a-z]+(?: [A-Z][a-z]+)?)$/.exec(spot)?.[1] ?? spot;

function toRow({ camId, camName, lat, lng, tz, stateAbrv }) {
  const [latitude, longitude] = [lat, lng].map((degrees) => Number(Number(degrees).toFixed(4)));
  const spot = nameSpot(stateAbrv, camName);
  const town = nameTown({ latitude, longitude });
  return [
    camId,
    town ?? nameAfter(spot),
    spot,
    latitude,
    longitude,
    RIGHT_ZONES[camId] ?? ZONES[tz] ?? tz,
  ];
}

const chosen = JSON.parse(await fs.readFile(CHOSEN, "utf8"));
const list = await readList(process.argv[2], "list.json");
const newest = Math.max(...list.map(({ newestImageDT }) => Date.parse(newestImageDT ?? 0)));
const rows = list
  .filter(({ hideCam, newestImageDT }) => !hideCam && newest - Date.parse(newestImageDT) < DAY_MS)
  .filter(({ camId, camName, camDesc }) => {
    const words = `${camId.replaceAll("_", " ")} ${camName} ${camDesc}`;
    return !NO_VIEW.test(words) && !DEAD.has(camId);
  })
  .map(toRow);
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, [...CAMERAS_OF_THE_WORLD, ...chosen]);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
