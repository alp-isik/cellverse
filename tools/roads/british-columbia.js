// src/cameras/roads/british-columbia.json: the road cameras of DriveBC (Open Government Licence - British Columbia), for who looks up their
// own town.
//
// webcams.csv: the open list, https://catalogue.data.gov.bc.ca/dataset/bc-highway-cams
// now.json: which cameras are on, and the time of their last picture, https://www.drivebc.ca/api/webcams/
import { bySharp, readList, readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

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

// Gives each camera isOn, from the second list.
async function read(folder) {
  const now = new Map(
    (await readList(folder, "now.json")).map((camera) => [String(camera.id), camera]),
  );
  const newest = Math.max(
    ...[...now.values()].map((camera) => Date.parse(camera.last_update_modified)),
  );
  const isOn = ({ id }) =>
    now.get(id)?.is_on && newest - Date.parse(now.get(id).last_update_modified) < DAY_MS;
  return readCsv(await readText(folder, "webcams.csv")).map((camera) => ({
    ...camera,
    isOn: isOn(camera),
  }));
}

const getOrder = ({ id, caption }) =>
  WATER_VIEWS.includes(id) ? 0 : SIDE_VIEW.test(caption) ? 2 : 1;

export default {
  read,
  pickCameras: (cameras) => cameras.filter(({ isOn, credit }) => isOn && !PARTNER.test(credit)),
  getId: ({ id }) => id,
  getAddress: ({ id }) => `https://www.drivebc.ca/images/${id}.jpg`,
  pickViews: (cameras) => cameras.filter(({ id }) => !BAD_VIEWS.includes(id)),
  compare: (a, b) => getOrder(a.camera) - getOrder(b.camera) || bySharp(a, b),
  toRow,
};
