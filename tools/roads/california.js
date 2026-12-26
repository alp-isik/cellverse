// src/cameras/roads/california.json: the road cameras of California (Caltrans, public domain), for who looks up their own town. About one
// camera of five sends a white card with "Temporarily Unavailable".
//
// d1.json to d12.json: https://cwwp2.dot.ca.gov/data/d1/cctv/cctvStatusD01.json, and so on to d12/cctv/cctvStatusD12.json
import { bySharp, readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const DISTRICTS = Array.from({ length: 12 }, (_, i) => i + 1);
const PICTURE = /\/data\/d(\d+)\/cctv\/image\/([^/]+)\//;
// "https://wzmedia.dot.ca.gov/D3/5_Pocket_Rd_OC_SAC5_SB.stream/playlist.m3u8" gives "D3/5_Pocket_Rd_OC_SAC5_SB".
const VIDEO = /wzmedia\.dot\.ca\.gov(?::443)?\/(D\d+\/[^/]+)\.stream\/playlist\.m3u8$/;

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

function toRow({ id, location, video }) {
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
  const row = [id, name ?? nameRoad(location.route), nameSpot(location), latitude, longitude];
  return video === null ? row : [...row, video];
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

async function read(folder) {
  const lists = await Promise.all(
    DISTRICTS.map((district) => readList(folder, `d${district}.json`)),
  );
  const cameras = lists.flatMap(({ data }) => data.map(toCamera));
  for (const { location } of cameras) {
    ROADS.set(location.route.split("-")[1], nameRoad(location.route));
  }
  return cameras;
}

export default {
  read,
  pickCameras: (cameras) => cameras.filter(({ isOn }) => isOn),
  getId: ({ id }) => id,
  getAddress: ({ address }) => address,
  isCard: ({ bright, contrast }) => bright >= 225 && contrast >= 60,
  // A camera with a live video goes before one that has only the small picture. Three of ten videos do not answer, while their picture
  // works, and the source does not say which.
  compare: (a, b) =>
    Number(b.camera.video !== null) - Number(a.camera.video !== null) || bySharp(a, b),
  toRow,
};
