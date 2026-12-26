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
// of their own.
const PICTURE = /\/(TMCNVR\d+\/enc_[\w-]+)\.jpg$/;
// Its notice "This image is currently not available" is always the same file.
const CARD_BYTES = 27427;
// Picked by eye on a grey morning: the roads, shops and stations. The others look at the homes on a corner, or have a bad lens.
const GOOD_VIEWS = new Set(
  (
    "01/enc_152_152fg_cam1 01/enc_16_kgbv_cam1 01/enc_20_kgbv_cam1 01/enc_kgbv_152_cam1 01/enc_kgbv_160_cam1 " +
    "02/enc_64_152_cam1 02/enc_64_16500blk_cam1 02/enc_64_fraser_cam1 02/enc_72_152_cam1 02/enc_72_192_cam1 " +
    "02/enc_8000blk_144_cam1 02/enc_82a_144_cam1 02/enc_88_fleetwood_cam1 02/enc_96_fraser_cam1 " +
    "02/enc_colebrook_152fg_cam1 02/enc_fraser_144_cam2 02/enc_fraser_150_cam1 02/enc_fraser_152_cam1 03/enc_100_160_cam1 " +
    "03/enc_96_17500blk_cam1 04/enc_84_fraser_cam1 04/enc_fraser_158_cam1 04/enc_fraser_159_cam1 05/enc_100_152_cam1 " +
    "05/enc_102a_152_cam1 05/enc_105_152_cam1 07/enc_6200blk_144_cam1 07/enc_64_144_cam1 07/enc_6600blk_kgbv_cam1 " +
    "07/enc_66_148_cam1 07/enc_72_kgbv_cam1 07/enc_74_kgbv_cam1 07/enc_78_kgbv_cam1 07/enc_81a_kgbv_cam1 " +
    "08/enc_88_kgbv_cam1 08/enc_92_kgbv_cam1 08/enc_94a_kgbv_cam1 08/enc_96_137_cam1 08/enc_96_138_cam1 " +
    "08/enc_97a_kgbv_cam1 09/enc_64_120_cam1 09/enc_64_132_cam1 09/enc_68_120_cam1 09/enc_70_120_cam1 " +
    "09/enc_7100_120_cam1 09/enc_72_120_cam2 09/enc_72_124_cam1 09/enc_72_12700blk_cam1 09/enc_72_128_cam1 " +
    "09/enc_7300blk_120_cam1 09/enc_80_128_cam1 09/enc_80_mall_cam1 09/enc_80_serpentine_cam1 09/enc_8100blk_120_cam1 " +
    "09/enc_82_128_cam1 09/enc_84_120_cam1 09/enc_86_120_cam1 09/enc_88_nordel_cam1 09/enc_mall_120_cam1 " +
    "09/enc_nordel_120_cam1 09/enc_nordel_mall_cam1 10/enc_96_12800blk_cam1 10/enc_99_120_cam1 11/enc_102_kgbv_cam1 " +
    "11/enc_102_university_cam1 11/enc_102_whalley_cam1 11/enc_103_kgbv_cam1 11/enc_104_140_cam1 " +
    "11/enc_104_cityparkway_cam1 11/enc_104_kgbv_cam1 11/enc_104_university_cam1 11/enc_104_whalley_cam1 " +
    "11/enc_105_kgbv_cam1 11/enc_105a_kgbv_cam1 11/enc_107a_kgbv_cam1 11/enc_108_kgbv_cam1 11/enc_108_university_cam1 " +
    "11/enc_110_scott_cam1 11/enc_crescent_railcrossing_cam1 11/enc_fraser_140_cam1 11/enc_fraser_george_cam1 " +
    "11/enc_george_kgbv_cam1 11/enc_greentimbers_staff_cam1 11/enc_mall_university_cam1 11/enc_oldyale_120_cam1 " +
    "11/enc_oldyale_124_cam1 11/enc_oldyale_mall_cam1 11/enc_oldyale_university_cam1 " +
    "11/enc_transitexchange_university_cam1"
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
  return id && camera.properties.LOCATION && GOOD_VIEWS.has(id);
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
