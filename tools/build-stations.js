// Makes src/cameras/finland/stations.json, once: the road camera stations of Finland, from Fintraffic / digitraffic.fi (CC BY 4.0).
// Stations that stand almost at the same place are one place, so only the best of them stays.
// The names of the towns stand only in the page of each station. So it asks 811 times, one each 1.1 seconds, because the
// service allows 60 requests a minute. That takes 15 minutes. It keeps the answers in tools/data/, so a second run asks for
// nothing: delete that folder for a new list.
//
//   node tools/build-stations.js
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { GOOD_VIEWS } from "../src/cameras/finland/good-views.js";
import { giveAddresses, keepOneForEachPlace, toRows } from "./stations.js";

const SERVICE = "https://tie.digitraffic.fi/api/weathercam/v1/stations";
const ANSWERS = new URL("data/stations/", import.meta.url);
const OUT = new URL("../src/cameras/finland/stations.json", import.meta.url);
const WAIT_MS = 1100;
// This view looks straight down on the road.
const ROAD_SURFACE = "Tienpinta";

async function ask(name, address) {
  const file = new URL(`${name}.json`, ANSWERS);
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  }
  const response = await fetch(address);
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  const answer = await response.json();
  await fs.writeFile(file, JSON.stringify(answer));
  return answer;
}

// "Tie 4 Rovaniemi, Napapiiri" gives "Napapiiri", and "Tie 101 Turuntie" in Espoo gives "Turuntie". Many stations have only the
// name of their town: "Tie 51 Inkoo" gives "".
function getSpot(name, town) {
  const [first, ...rest] = name.replace(/^Tie \d+ */, "").split(", ");
  if (rest.length > 0) {
    return rest.join(", ");
  }
  return first.replace(town, "").trim();
}

function toStation({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates;
  const { names, municipality, roadAddress, presets } = properties;
  const views = presets.filter(({ inCollection }) => inCollection);
  const view = views.find(({ presentationName }) => presentationName !== ROAD_SURFACE) ?? views[0];
  if (view === undefined) {
    return null;
  }
  return {
    town: municipality,
    spot: getSpot(names.fi, municipality),
    road: roadAddress.roadNumber,
    latitude: Number(latitude.toFixed(4)),
    longitude: Number(longitude.toFixed(4)),
    view: view.id,
  };
}

// The number of a view is the number of its station with 2 more digits.
const getStationNumber = (view) => view.slice(0, -2);
const goodStations = new Set(GOOD_VIEWS.map(({ view }) => getStationNumber(view)));
const isGood = ({ view }) => goodStations.has(getStationNumber(view));

await fs.mkdir(ANSWERS, { recursive: true });
const list = await ask("list", SERVICE);
const pages = [];
for (const { id } of list.features) {
  pages.push(await ask(id, `${SERVICE}/${id}`));
}
const found = pages.map(toStation).filter((station) => station !== null);
// The address of a camera in the app is its town and its spot.
const all = giveAddresses(found, ({ town, spot }) => `${town} ${spot}`);
const stations = keepOneForEachPlace(all, isGood);
await fs.writeFile(OUT, toRows(stations));
console.log(`Wrote ${stations.length} of ${all.length} stations to ${fileURLToPath(OUT)}`);
