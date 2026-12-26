// Makes src/cameras/roads/biscay.json: the road cameras of the province of Biscay, from the open list of the Basque Country (CC BY 4.0).
// It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-biscay.js <folder>
//
// list.json: the "cameras" of all pages of https://api.euskadi.eus/traffic/v1.0/cameras?_page=1 in one list
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { keepEachCorner, nameTown, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/biscay.json", import.meta.url);
const BISCAY = "2";
// A black picture.
const CARD_WIDTH = 350;

// The list has metres of UTM zone 30 in place of degrees. The formula is the short one of the U.S. Geological Survey (Snyder, page 63).
function toDegrees(east, north) {
  const [radius, flat, scale] = [6378137, 0.00669438, 0.9996];
  const flat2 = flat / (1 - flat);
  const root = (1 - Math.sqrt(1 - flat)) / (1 + Math.sqrt(1 - flat));
  const mu = north / scale / (radius * (1 - flat / 4 - (3 * flat ** 2) / 64));
  const foot =
    mu +
    ((3 * root) / 2 - (27 * root ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * root ** 2) / 16) * Math.sin(4 * mu) +
    ((151 * root ** 3) / 96) * Math.sin(6 * mu);
  const [tan2, cos2] = [Math.tan(foot) ** 2, flat2 * Math.cos(foot) ** 2];
  const bend = 1 - flat * Math.sin(foot) ** 2;
  const across = radius / Math.sqrt(bend);
  const along = (radius * (1 - flat)) / bend ** 1.5;
  const way = (east - 500000) / (across * scale);
  const latitude =
    foot -
    ((across * Math.tan(foot)) / along) *
      (way ** 2 / 2 - ((5 + 3 * tan2 + 10 * cos2 - 4 * cos2 ** 2 - 9 * flat2) * way ** 4) / 24);
  const longitude = (way - ((1 + 2 * tan2 + cos2) * way ** 3) / 6) / Math.cos(foot);
  const toFour = (radians) => Number(((radians * 180) / Math.PI).toFixed(4));
  return { latitude: toFour(latitude), longitude: Number((toFour(longitude) - 3).toFixed(4)) };
}

// "CCTV 203 - Puente Rontegui" on "N - 637" gives "N-637, Puente Rontegui", and a name that is only a code gives the road.
function nameSpot({ road, cameraName }) {
  const place = cameraName
    .replace(/^CCTV \d+|^Cctv \d+|^DOMO \d+|^\w+_DOM_.*/, "")
    .replace(/(Cámara )?DOMO( en)?|\(Dir\..*?\)|\(dir\..*?\)/g, "")
    .replace(/^[\s-]+/, "")
    .trim();
  const number = road.replace(/\s/g, "").replace(/^A8$/, "A-8");
  return place ? `${number}, ${place}` : number;
}

// The number of its picture. "cameraId" is another one.
const getId = ({ urlImage }) => /cam(\d+)\.jpg/.exec(urlImage)[1];

function toRow(camera) {
  const spot = toDegrees(Number(camera.longitude), Number(camera.latitude));
  return [getId(camera), nameTown(spot), nameSpot(camera), spot.latitude, spot.longitude];
}

const folder = process.argv[2];
const list = (await readList(folder, "list.json")).filter(
  ({ sourceId, urlImage }) => sourceId === BISCAY && urlImage,
);
const addresses = list.map((camera) => [
  getId(camera),
  `https://www.bizkaimove.eus/camaras/cam${getId(camera)}.jpg`,
]);
const pictures = await readPictures(folder, Object.fromEntries(addresses));
const working = findWorking(pictures, ({ width }) => width === CARD_WIDTH, true);
// Two entries can share one picture.
const isFirst = (camera, index) =>
  index === list.findIndex((other) => getId(other) === getId(camera));
const rows = list
  .filter(isFirst)
  .filter((camera) => working.has(getId(camera)))
  .map(toRow);
const kept = keepEachCorner(rows, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
