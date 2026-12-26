// Makes src/cameras/roads/surrey.json: the traffic cameras of the City of Surrey in British Columbia (Open Government License - City of
// Surrey), for who looks up their own street. It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-surrey.js <folder>
//
// list.json: https://services5.arcgis.com/YRpe0VKTJytZSSIB/arcgis/rest/services/Traffic%20Cameras/FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=geojson
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readList, readPictures } from "./road-pictures.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/surrey.json", import.meta.url);

// The folder and the name of a picture, without its start and its end. The list also names cameras of the province, which have a list
// of their own, and four views in one picture or a whole round one: those stay out.
const PICTURE = /\/(TMCNVR\d+\/enc_[\w-]+)\.jpg$/;
const ROUND_VIEW = /pano|quad/i;
// Its notice "This image is currently not available" is always the same file.
const CARD_BYTES = 27427;
// Round ones too, a black or a broken picture, a pole right in front.
const BAD_VIEWS = new Set(
  (
    "01/enc_28_148_cam1 01/enc_32_152_cam1 02/enc_72_150_cam1 03/enc_101a_160_cam1 07/enc_70_138_cam1 07/enc_70_kgbv_cam1 " +
    "07/enc_72_comber_cam1 07/enc_73_kgbv_cam1 07/enc_80_kgbv_cam1 08/enc_holland_kgbv_cam1 09/enc_72_120_cam1 " +
    "09/enc_7900blk_120_cam1 09/enc_80_120a_cam1 09/enc_80_122a_cam1 09/enc_88_120_cam1 10/enc_96_128_cam1 " +
    "11/enc_104_cityparkway_cam2 11/enc_mcbride_railcrossing_cam1"
  )
    .split(" ")
    .map((name) => `TMCNVR${name}`),
);

const SHORT = [
  [/\bAve?\b/g, "Avenue"],
  [/\bSt\b/g, "Street"],
  [/\bBlvd\b/g, "Boulevard"],
  [/\bHwy\b/g, "Highway"],
  [/\bRd\b/g, "Road"],
  [/\bDr\b/g, "Drive"],
  [/\bBlk\b/g, "Block"],
  [/\bFtg\b/g, "Frontage"],
  [/\s+(&|and)\s+/gi, " at "],
];

const readId = ({ properties: { IMAGE } }) => PICTURE.exec(IMAGE?.trim())?.[1];

function toRow(camera) {
  const [longitude, latitude] = camera.geometry.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const spot = SHORT.reduce(
    (text, [short, word]) => text.replace(short, word),
    camera.properties.LOCATION.trim(),
  );
  return [readId(camera), "Surrey", spot, latitude, longitude];
}

const folder = process.argv[2];
const cameras = (await readList(folder, "list.json")).features.filter((camera) => {
  const id = readId(camera);
  return id && camera.properties.LOCATION && !ROUND_VIEW.test(id) && !BAD_VIEWS.has(id);
});
const addresses = cameras.map((camera) => [readId(camera), camera.properties.IMAGE.trim()]);
const pictures = await readPictures(folder, Object.fromEntries(addresses));
const working = findWorking(pictures, ({ bytes }) => bytes === CARD_BYTES, true);
const getSharp = ([id]) => working.get(id).sharp;
const rows = cameras
  .filter((camera) => working.has(readId(camera)))
  .map(toRow)
  .toSorted((a, b) => getSharp(b) - getSharp(a));
const kept = await pickRows(OUT, rows, { inTheApp: CAMERAS_OF_THE_WORLD });
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${cameras.length} cameras to ${fileURLToPath(OUT)}`);
