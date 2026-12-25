// Makes src/cameras/roads/norway.json: the road cameras of Norway, from the open list of the Norwegian Public Roads Administration
// (NLOD). It asks nobody: load the list first, one time, with the address below. Of the cameras at one site, and of sites that stand
// closer than 1.5 km, one stays.
//
//   node tools/build-roads-norway.js <list.json>
//
// https://ogckart-sn1.atlas.vegvesen.no/datex_3_1/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=datex_3_1%3ACctvSimple&outputFormat=application%2Fjson
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { keepApart, nameTown, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/norway.json", import.meta.url);
const WORKS = "videoOrImagesAvailable";
// The county of Oslo is the city and nothing else, also where the middle of another town lies nearer.
const OSLO = 3;

// "E18" stays, and the letter of the other roads says only who owns them: "F614" gives "road 614".
const nameRoad = (number) => (number.startsWith("E") ? number : `road ${number.slice(1)}`);

// "Mot Oslo" gives " towards Oslo". A word that is no place, such as "sentrum" or "nord", gives "".
function nameWay(direction, spot) {
  const place = direction.replace(/^mot /i, "").trim();
  if (!/^\p{Lu}/u.test(place) || place.toLowerCase() === spot.toLowerCase()) {
    return "";
  }
  const isShouted = place === place.toUpperCase();
  return ` towards ${isShouted ? place[0] + place.slice(1).toLowerCase() : place}`;
}

function toRow({ geometry, properties }) {
  const { cameraId, description, orientationDescription, roadNumber, countyNumber } = properties;
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const spot = description.trim();
  const town = countyNumber === OSLO ? "Oslo" : (nameTown({ latitude, longitude }) ?? spot);
  const road = `${nameRoad(roadNumber)}${nameWay(orientationDescription ?? "", spot)}`;
  return [cameraId, town, town === spot ? road : `${spot}, ${road}`, latitude, longitude];
}

const { features } = JSON.parse(await fs.readFile(process.argv[2], "utf8"));
const doesWork = ({ properties }) => properties["status.stillImageAvailability"] === WORKS;
// The working ones first, so the one that stays at a site is one of them.
const inOrder = features.toSorted(
  (a, b) =>
    doesWork(b) - doesWork(a) || a.properties.cameraId.localeCompare(b.properties.cameraId, "en"),
);
const rows = keepApart(inOrder.map(toRow));
await writeRows(OUT, rows);
console.log(`Wrote ${rows.length} of ${features.length} cameras to ${fileURLToPath(OUT)}`);
