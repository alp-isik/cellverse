// Makes src/cameras/roads/toronto.json: the traffic cameras of the City of Toronto (Open Government Licence - Toronto), for who looks up
// their own street. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-toronto.js <folder>
//
// list.json: "Traffic Camera List - 4326.geojson" of https://open.toronto.ca/dataset/traffic-cameras/
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { pickRows, readPlacesOf, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/toronto.json", import.meta.url);
// The province has its own list, and some cameras stand in both.
const ONTARIO = new URL("../src/cameras/roads/ontario.json", import.meta.url);
// "Image Unavailable".
const CARD_WIDTH = 704;

// "LAKE SHORE BLVD W" gives "Lake Shore Blvd W".
const nameStreet = (street) =>
  street
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(?<![\w'])[a-z]/g, (letter) => letter.toUpperCase())
    .replace(/^O (?=Connor)/, "O'");

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates[0].map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const names = [properties.MAINROAD, properties.CROSSROAD].map((street) =>
    nameStreet(street ?? ""),
  );
  const spot = names.filter(Boolean).join(" at ");
  return [String(properties.REC_ID), "Toronto", spot, latitude, longitude];
}

const folder = process.argv[2];
const { features } = await readList(folder, "list.json");
const addresses = features.map(({ properties }) => [properties.REC_ID, properties.IMAGEURL]);
const working = findWorking(
  await readPictures(folder, Object.fromEntries(addresses)),
  ({ width }) => width === CARD_WIDTH,
);
const getSharp = ([id]) => working.get(id).sharp;
const rows = features
  .map(toRow)
  .filter(([id]) => working.has(id))
  .toSorted((a, b) => getSharp(b) - getSharp(a));
const kept = await pickRows(OUT, rows, {
  inTheApp: CAMERAS_OF_THE_WORLD,
  otherList: await readPlacesOf(ONTARIO),
});
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
