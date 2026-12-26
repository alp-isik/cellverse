// Makes src/cameras/roads/iowa.json: the road cameras of the Iowa Department of Transportation (CC0), for who
// looks up their own town. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-iowa.js <folder>
//
// list.json: https://services.arcgis.com/8lRhdTsQyJpO52F1/arcgis/rest/services/Traffic_Cameras_View/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=2000
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/iowa.json", import.meta.url);
const PICTURES = "https://atmsqf.iowadot.gov/snapshots/public/";

// The rest are car parks at a rest area, the ramps that somebody could take the wrong way, and road works that end.
const KINDS = ["General", "RWIS"];
// Four small pictures in one.
const QUAD = /quad|q(hd|lb)?\.jpe?g$/i;
// A lens full of drops or dirt, or only asphalt.
const BAD_VIEWS = /cbtv27hd|crtv15hd|crtv42hd|crtv43hd|wltv22hd|wltv26hd/i;
// A weather station ("RWIS") looks at up to eight things, most of them asphalt or grass. This is its view along the road or of the land.
// A station without one here stays out: it sends no picture, or it has one view, down on the asphalt.
const STATION_VIEWS = {
  RWIS_11: "00",
  RWIS_13: "03",
  RWIS_15: "01",
  RWIS_18: "01",
  RWIS_19: "06",
  RWIS_20: "05",
  RWIS_25: "07",
  RWIS_26: "06",
  RWIS_27: "00",
  RWIS_28: "02",
  RWIS_30: "03",
  RWIS_31: "01",
  RWIS_32: "02",
  RWIS_33: "03",
  RWIS_34: "02",
  RWIS_35: "02",
  RWIS_36: "00",
  RWIS_37: "02",
  RWIS_38: "04",
  RWIS_39: "01",
  RWIS_41: "04",
  RWIS_42: "01",
  RWIS_43: "00",
  RWIS_46: "00",
  RWIS_47: "06",
  RWIS_48: "01",
  RWIS_49: "03",
  RWIS_50: "06",
  RWIS_51: "03",
  RWIS_53: "02",
  RWIS_54: "01",
  RWIS_55: "00",
  RWIS_56: "00",
  RWIS_57: "03",
  RWIS_58: "01",
  RWIS_59: "01",
  RWIS_60: "01",
  RWIS_63: "07",
  RWIS_64: "07",
  RWIS_69: "00",
  RWIS_70: "05",
  RWIS_72: "02",
  RWIS_73: "02",
  RWIS_76: "04",
  RWIS_77: "02",
  RWIS_78: "03",
};

// "https://atmsqf.iowadot.gov/SNAPSHOTS/PUBLIC/Metro/80tv106hd.jpeg" gives "metro/80tv106hd.jpeg". The server takes both.
const readId = (address) => {
  const [folder, file] = address.split("/").slice(-2);
  return `${folder.toLowerCase()}/${file}`;
};

function pickView(views) {
  const [{ properties }] = views;
  if (properties.FUNCTION !== "RWIS") {
    return views[0];
  }
  const view = STATION_VIEWS[properties.COMMON_ID];
  return views.find((one) => one.properties.ImageURL.endsWith(`-${view}.jpg`));
}

// The towns on the other side of a river are in another state, and the camera stands on this side.
const OVER_THE_RIVER = {
  Bellevue: "Council Bluffs",
  Blair: "Missouri Valley",
  Milan: "Davenport",
  Moline: "Bettendorf",
  Omaha: "Council Bluffs",
  Plattsmouth: "Pacific Junction",
  "Rock Island": "Davenport",
  Silvis: "Le Claire",
  "South Sioux City": "Sioux City",
};
// The small towns along a road that our list of places does not have, by the mile of their exit.
const EXITS = {
  "I-35": { 133: "Ellsworth", 144: "Williams" },
  "I-80": {
    23: "Neola",
    76: "Adair",
    83: "Casey",
    88: "Menlo",
    93: "Stuart",
    100: "Dexter",
    197: "Brooklyn",
    205: "Victor",
    211: "Ladora",
    216: "Marengo",
    220: "Williamsburg",
    225: "Amana",
  },
  "IA 9": { 0: "Lansing" },
  "US 59": { 0: "Holstein" },
};

// A weather station has its town in its text: "RWIS - US 18 MM 85 @ Spencer".
function nameTownOf({ Desc_: text, Route: route, FUNCTION: kind }, spot) {
  if (kind === "RWIS") {
    return /@ (?:.*\/)?(.*?)(?: (?:US|I)[ -]?\d+)?$/.exec(text)[1];
  }
  const town = nameTown(spot);
  if (town !== null) {
    return OVER_THE_RIVER[town] ?? town;
  }
  const mile = Number(/MM ([\d.]+)/.exec(text)?.[1] ?? 0);
  const exits = Object.entries(EXITS[route]);
  const [first, ...others] = exits.map(([exit, name]) => ({ name, miles: Math.abs(exit - mile) }));
  return others.reduce((nearest, exit) => (exit.miles < nearest.miles ? exit : nearest), first)
    .name;
}

// "S of US 275" is a place too.
const WORDS = [
  [/^([NSEW]) of /, (all, way) => `${{ N: "north", S: "south", E: "east", W: "west" }[way]} of `],
  [/\bCo Rd\b/, "county road"],
  [/ (DMS|2)$/, ""],
  [/\bNB\b/, "northbound"],
  [/\bEB\b/, "eastbound"],
  [/\bSB\b/, "southbound"],
  [/\bWB\b/, "westbound"],
];

// "DM - I-235 @ MM 10.8 (E 21st St)" gives "I-235, mile 11, E 21st St". "SC - Gordon Dr @ Court St (42)" gives "Gordon Dr at Court St".
function nameSpot({ Desc_: text, Route: route }) {
  const mile = /MM ([\d.]+)/.exec(text)?.[1];
  if (!mile) {
    return text
      .replace(/^\w+ - /, "")
      .replace(/ \(.*$| - .*$/, "")
      .replace("@", "at");
  }
  const near = /\(([^)]*[a-z][^)]*)\)/.exec(text)?.[1] ?? "";
  const street = WORDS.reduce(
    (name, [word, plain]) => name.replace(word, plain),
    /mini|IWZ|TV/i.test(near) ? "" : near.replace(/ - .*$/, ""),
  );
  // "DM - I-35 @ MM 99.7" has the road too, for the one that has none of its own.
  const road = route === "Unknown" ? /- (.*?) @/.exec(text)[1] : route;
  return [road, `mile ${Math.round(mile)}`, street].filter(Boolean).join(", ");
}

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const town = nameTownOf(properties, { latitude, longitude });
  return [readId(properties.ImageURL), town, nameSpot(properties), latitude, longitude];
}

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const cameras = features.filter(
  ({ properties }) =>
    KINDS.includes(properties.FUNCTION) &&
    !QUAD.test(properties.Desc_) &&
    !QUAD.test(properties.ImageURL) &&
    !BAD_VIEWS.test(properties.ImageURL),
);
const addresses = cameras
  .map(({ properties }) => readId(properties.ImageURL))
  .map((id) => [id, PICTURES + id]);
const working = findWorking(await readPictures(folder, Object.fromEntries(addresses)));
const getPicture = ({ properties }) => working.get(readId(properties.ImageURL));
const stations = [...Map.groupBy(cameras, ({ properties }) => properties.COMMON_ID).values()];
const rows = stations
  .map(pickView)
  .filter((view) => view && getPicture(view))
  .toSorted((a, b) => getPicture(b).sharp - getPicture(a).sharp)
  .map(toRow);
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
