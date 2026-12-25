// Makes src/cameras/america/cameras.json, once: the cameras of tools/america-views.txt, with their place and their time zone. The
// places come from the lists of the U.S. Geological Survey (rivers and volcanoes) and of PhenoCam. The script looks at each picture
// one time, and says which ones are gone, old or too heavy. It keeps the lists in tools/data/: delete that folder for new ones.
//
//   node tools/build-america.js
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { getAmericanPictures } from "../src/cameras/america/pictures.js";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findNearest, toPoints } from "../src/globe/sphere.js";
import { readPlaces } from "../src/places/places.js";
import { giveAddresses } from "./addresses.js";

const VIEWS = new URL("america-views.txt", import.meta.url);
const ANSWERS = new URL("data/america/", import.meta.url);
const OUT = new URL("../src/cameras/america/cameras.json", import.meta.url);
const LISTS = {
  rivers: "https://api.waterdata.usgs.gov/nims/v0/cameras?enabled=true",
  nature: "https://phenocam.nau.edu/api/cameras/?format=json&limit=2000",
  volcanoes: "https://volcview.wr.usgs.gov/ashcam-api/webcamApi/webcams",
};
const WAIT_MS = 300;
const MOST_KB = 1500;
const OLDEST_HOURS = 72;

async function askList(name) {
  const file = new URL(`${name}.json`, ANSWERS);
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    const response = await fetch(LISTS[name]);
    if (!response.ok) {
      throw new Error(`${LISTS[name]} answered ${response.status}`);
    }
    const answer = await response.json();
    await fs.writeFile(file, JSON.stringify(answer));
    return answer;
  }
}

// The place of each camera, by "source view".
async function readSourcePlaces() {
  const places = new Map();
  const add = (source, view, latitude, longitude) =>
    places.set(`${source} ${view}`, { latitude: Number(latitude), longitude: Number(longitude) });
  for (const { camId, lat, lng } of await askList("rivers")) {
    add("rivers", camId, lat, lng);
  }
  for (const { Sitename, Lat, Lon } of (await askList("nature")).results) {
    add("nature", Sitename, Lat, Lon);
  }
  for (const { webcamCode, latitude, longitude } of (await askList("volcanoes")).webcams) {
    add("volcanoes", webcamCode, latitude, longitude);
  }
  return places;
}

// "good, on, top 9, focus 0.3, at 48.5,-114.0" gives what these words mean.
function readOptions(text) {
  const getNumber = (word) => {
    const found = text.match(new RegExp(`\\b${word} (-?[\\d.]+)`));
    return found === null ? undefined : Number(found[1]);
  };
  const place = text.match(/\bat (-?[\d.]+),(-?[\d.]+)/);
  const [top, bottom] = [getNumber("top"), getNumber("bottom")];
  return {
    before: text.match(/(?:^|, )(on|in)(?=,|$)/)?.[1] ?? "at",
    crop: top === undefined && bottom === undefined ? undefined : { top, bottom },
    focus: getNumber("focus"),
    isGood: /\bgood\b/.test(text),
    isOfParks: /\bparks\b/.test(text),
    zone: text.match(/\bzone (\S+)/)?.[1],
    place: place && { latitude: Number(place[1]), longitude: Number(place[2]) },
  };
}

function readViews(text) {
  let source = null;
  const views = [];
  for (const line of text.split(/\r?\n/)) {
    const part = line.match(/^\[(\w+)\]$/);
    if (part !== null) {
      source = part[1];
    } else if (line !== "" && !line.startsWith("#")) {
      const [view, name, spot, options] = line.split("|").map((cell) => cell.trim());
      views.push({ source, view, name, spot, ...readOptions(options) });
    }
  }
  return views;
}

async function readTowns() {
  const files = ["big-places", "small-places"].map(async (name) =>
    readPlaces(
      JSON.parse(await fs.readFile(new URL(`../src/places/${name}.json`, import.meta.url))),
    ),
  );
  return (await Promise.all(files)).flat();
}

// Says what is wrong with the picture of a camera, or "".
async function checkPicture(camera) {
  const { fullPicture } = getAmericanPictures(camera);
  await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  const response = await fetch(fullPicture);
  if (!response.ok) {
    return `answers ${response.status}`;
  }
  const kb = Math.round((await response.arrayBuffer()).byteLength / 1000);
  const hours = (Date.now() - Date.parse(response.headers.get("last-modified"))) / 3_600_000;
  if (kb < 5 || kb > MOST_KB) {
    return `${kb} KB`;
  }
  return hours > OLDEST_HOURS ? `${Math.round(hours / 24)} days old` : "";
}

await fs.mkdir(ANSWERS, { recursive: true });
const sourcePlaces = await readSourcePlaces();
const towns = await readTowns();
const townPoints = toPoints(towns);

function putOnMap({ place, zone, view, source, ...rest }) {
  const found = place ?? sourcePlaces.get(`${source} ${view}`);
  if (found === undefined) {
    throw new Error(`No place for ${view}`);
  }
  const [latitude, longitude] = [found.latitude, found.longitude].map((n) => Number(n.toFixed(4)));
  const town = towns[findNearest(townPoints, found).index];
  return { source, view, latitude, longitude, zone: zone ?? town.zone, ...rest };
}

const taken = new Set(CAMERAS_OF_THE_WORLD.map(({ id }) => id));
const views = readViews(await fs.readFile(VIEWS, "utf8"));
const cameras = giveAddresses(views.map(putOnMap), ({ name }) => name, taken);
for (const camera of cameras) {
  const problem = await checkPicture(camera).catch((error) => error.message);
  if (problem !== "") {
    console.log(`Look at ${camera.id}: ${problem}`);
  }
}
const lines = cameras.map((camera) => JSON.stringify(camera));
await fs.writeFile(OUT, `[\n${lines.join(",\n")}\n]\n`);
console.log(`Wrote ${cameras.length} cameras to ${fileURLToPath(OUT)}`);
