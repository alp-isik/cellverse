// Makes src/cameras/finland/stations.json, once: the road cameras of tools/finland-views.txt, with their place and their name, from
// Fintraffic / digitraffic.fi (CC BY 4.0). finland-service.js keeps the answers in tools/data/.
//
//   node tools/build-stations.js
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { askStation } from "./finland-service.js";

const VIEWS = new URL("finland-views.txt", import.meta.url);
const OUT = new URL("../src/cameras/finland/stations.json", import.meta.url);

// "C1452601 | rovaniemi-napapiiri | 0.5 | night"
function readView(line) {
  const [view, id, focus, light] = line.split("|").map((cell) => cell.trim());
  return { id, view, focus: Number(focus), isGoodAtNight: light === "night" };
}

// "Tie 4 Rovaniemi, Napapiiri" gives "Napapiiri", and "Tie 101 Turuntie" in Espoo gives "Turuntie". Many stations have only the
// name of their town: "Tie 51 Inkoo" gives "".
function getSpot(name, town) {
  const [first, ...rest] = name.replace(/^Tie \d+ */, "").split(", ");
  if (rest.length > 0) {
    return rest.filter((part) => part !== town).join(", ");
  }
  return first.replace(town, "").trim();
}

function toStation({ id, view, focus, isGoodAtNight }, { geometry, properties }) {
  const { names, municipality, roadAddress, presets } = properties;
  if (!presets.some((preset) => preset.id === view && preset.inCollection)) {
    throw new Error(`${id}: the view ${view} is gone`);
  }
  const [longitude, latitude] = geometry.coordinates;
  return {
    id,
    town: municipality,
    spot: getSpot(names.fi, municipality),
    road: roadAddress.roadNumber,
    latitude: Number(latitude.toFixed(4)),
    longitude: Number(longitude.toFixed(4)),
    view,
    focus,
    isGoodAtNight,
  };
}

const text = await fs.readFile(VIEWS, "utf8");
const views = text
  .split(/\r?\n/)
  .filter((line) => line !== "" && !line.startsWith("#"))
  .map(readView);
const stations = [];
for (const view of views) {
  // The number of a view is the number of its station with 2 more digits.
  stations.push(toStation(view, await askStation(view.view.slice(0, -2))));
}
const lines = stations.map((station) => JSON.stringify(station));
await fs.writeFile(OUT, `[\n${lines.join(",\n")}\n]\n`);
console.log(`Wrote ${stations.length} cameras to ${fileURLToPath(OUT)}`);
