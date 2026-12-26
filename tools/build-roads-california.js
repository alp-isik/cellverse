// Makes src/cameras/roads/california.json: the road cameras of California (Caltrans, public domain), for who
// looks up their own town. It asks nobody: load the 12 lists into the folder first, one time, with the addresses below. About one
// camera of five sends a white card with "Temporarily Unavailable".
//
//   node tools/build-roads-california.js <folder>
//
// d1.json to d12.json: https://cwwp2.dot.ca.gov/data/d1/cctv/cctvStatusD01.json, and so on to d12/cctv/cctvStatusD12.json
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/california.json", import.meta.url);
const DISTRICTS = Array.from({ length: 12 }, (_, i) => i + 1);
const PICTURE = /\/data\/d(\d+)\/cctv\/image\/([^/]+)\//;
// "https://wzmedia.dot.ca.gov/D3/5_Pocket_Rd_OC_SAC5_SB.stream/playlist.m3u8" gives "D3/5_Pocket_Rd_OC_SAC5_SB".
const VIDEO = /wzmedia\.dot\.ca\.gov(?::443)?\/(D\d+\/[^/]+)\.stream\/playlist\.m3u8$/;
const isCard = ({ bright, contrast }) => bright >= 225 && contrast >= 60;

// Some districts write a road or a building where the others write a town.
const NO_TOWN =
  /\d|\b(Ave|Blvd|Dr|Onramp|Rd|Ramp|St|Center|CSUDH|LAX|UCLA|USC)\b|-|^(Unincorporated|Not Reported|xxx)?$/i;

// The numbers and marks that only the source knows, each district with its own.
const MARKS = [
  /^\(C ?\d+\w? ?\)\s*/,
  /^TV?\w+ ?-- /,
  /^\d+ - /,
  /^[A-Z]{3}-\d+-/,
  /^(?:[NSEW]B )?(?:SR|I|US|Hwy|[A-Z]{2,3})?[- ]?\d+[\d.-]* ?:\s*/i,
  /^\(\w+\)\s*/,
  /^[NSEW]B\s*(?:SR|I|US)?[- ]?\d+\s*:?\s*/i,
  /^Hwy \d+ (?:at )?/i,
  /^[NSEW]B[ :]+(?=\w)/,
  /^at /i,
  /^[NSEW]\d+ (?:at )?/i,
  /\s*\((?:C\w+|V\d+|PTZ|\d+)\)/g,
  /[ _][A-Z]{2,3}\d+(?:[ _][NSEW][BO])?(?:[ _]\d)?$/,
  /(?: RWIS)?(?: Test)?$/i,
  /[ _][NSEW][BO](?:[ _]?\d)?$/,
  /(?:[ _]-)?[ _](?:T|B|Top|Bottom|\d)$/i,
  /\s+(?:UC|OC|OH|OR|HOV|CMS|SR|EO)$/i,
  /^[\s/:]+/,
];
const nameRoad = (route) => route.replace(/^SR-/, "Highway ");
// "I-5" by "5", for a list that writes "Hwy 5". Filled from the roads of all lists.
const ROADS = new Map();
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
const WORDS = [
  [/_/g, " "],
  [/\bJ([NSEW])O\b/gi, (all, way) => `just ${WAYS[way.toUpperCase()]} of`],
  [/\b([NSEW])\/?O\b\.?(?= )/gi, (all, way) => `${WAYS[way.toUpperCase()]} of`],
  [/\b([NSEW]) ?of /gi, (all, way) => `${WAYS[way.toUpperCase()]} of `],
  [
    /\b(?:RTE|Route|SR|Hwy|US|I)[- ]?(\d+)\b/gi,
    (all, number) => ROADS.get(number) ?? `Highway ${number}`,
  ],
  [/ ?\((Looking \w+)\)/i, " - $1"],
  [/(?: ?-|,)? Looking (\w+)/i, (all, way) => `, looking ${WAYS[way] ?? way.toLowerCase()}`],
  [/ \(([NS]?[EW]|[NS])\)$/, (all, way) => `, looking ${WAYS[way]}`],
  [/ ?- (North|South|East|West)$/i, (all, way) => `, looking ${way.toLowerCase()}`],
  [/ \((North|South|East|West)\)$/i, (all, way) => `, looking ${way.toLowerCase()}`],
  [
    /\b(?:Just|North|South|East|West)(?= (?:of|north|south|east|west)\b)/gi,
    (word) => word.toLowerCase(),
  ],
  [/(?<=north|south|east|west) Of\b/g, " of"],
  [/\b[NSEW]B(?= |$)/gi, ""],
  [/^.*? ?: ?(?=\w)/, ""],
  [/^[- ]+| +$/g, ""],
  [/ ?\([^)]*(?:\)|$)(?! ?\w)/g, ""],
  [/^\d{2,3}$/, (number) => ROADS.get(number) ?? number],
  [/\bPCH\b/, "Pacific Coast Highway"],
  [/\bJCT ?-?(\d+)/gi, (all, number) => `junction ${ROADS.get(number) ?? number}`],
  [/\bJct\b/gi, "junction"],
  [/\b(?:OFR|OffRamp|Off Ramp|Off-Ramp)\b/gi, "off-ramp"],
  [/\b(?:ONR|OnRamp|On Ramp|On-Ramp)\b/gi, "on-ramp"],
  [/ [NSEW]B (?=o)/g, " "],
  [/\bBL$/i, "Blvd"],
  [/\bAV$/i, "Ave"],
  [/\d(?:TH|ST|ND|RD)\b/g, (end) => end.toLowerCase()],
  [/ {2,}/g, " "],
  [/ ,/g, ","],
];
// "ROSEDALE HWY" is loud. "US" and "I" are not.
const toQuiet = (word) =>
  /^(US|I|NE|NW|SE|SW)$/.test(word) ? word : word[0] + word.slice(1).toLowerCase();

// "TV305 -- US-101 : Just North of Candlestick Park" gives "US-101, just north of Candlestick Park".
function nameSpot({ locationName, route }) {
  const bare = MARKS.reduce((name, mark) => name.replace(mark, "").trim(), locationName.trim());
  const place = WORDS.reduce((name, [word, plain]) => name.replace(word, plain), bare)
    .replace(/\b[A-Z]{2,}\b/g, toQuiet)
    .trim();
  const road = nameRoad(route);
  const isSaid = place.startsWith(road) && !/^\d/.test(place.slice(road.length));
  return isSaid ? place : [road, place].filter(Boolean).join(", ");
}

function toView({ id, location, video }) {
  const [latitude, longitude] = [location.latitude, location.longitude].map((degrees) =>
    Number(Number(degrees).toFixed(4)),
  );
  const town = location.nearbyPlace
    .trim()
    .replace("Downtown LA", "Los Angeles")
    .replace("El cojon", "El Cajon")
    .replace("Culver city", "Culver City")
    .replace(/^orange$/, "Orange");
  const name = NO_TOWN.test(town) ? nameTown({ latitude, longitude }) : town;
  const spot = nameSpot(location);
  const row = [id, name ?? nameRoad(location.route), spot, latitude, longitude];
  return {
    row: video === null ? row : [...row, video],
    way: /looking (\w+)/.exec(spot)?.[1] ?? null,
  };
}

function toCamera({ cctv: { inService, location, imageData } }) {
  const [, district, picture] = PICTURE.exec(imageData.static.currentImageURL) ?? [];
  return {
    isOn: inService === "true" && picture !== undefined,
    id: `d${district}/${picture}`,
    address: imageData.static.currentImageURL,
    location,
    video: VIDEO.exec(imageData.streamingVideoURL)?.[1] ?? null,
  };
}

const folder = process.argv[2];
const lists = await Promise.all(DISTRICTS.map((district) => readList(folder, `d${district}.json`)));
const list = lists.flatMap(({ data }) => data.map(toCamera));
for (const { location } of list) {
  ROADS.set(location.route.split("-")[1], nameRoad(location.route));
}
const cameras = list.filter(({ isOn }) => isOn);
const addresses = Object.fromEntries(cameras.map(({ id, address }) => [id, address]));
const working = findWorking(await readPictures(folder, addresses), isCard);
// A camera with a live video goes before one that has only the small picture. Three of ten videos do not answer, while their picture
// works, and the source does not say which.
const views = cameras
  .filter(({ id }) => working.has(id))
  .toSorted(
    (a, b) =>
      Number(b.video !== null) - Number(a.video !== null) ||
      working.get(b.id).sharp - working.get(a.id).sharp,
  )
  .map(toView);
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
