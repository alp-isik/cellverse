// Makes the list of the road cameras of one source, src/cameras/roads/<source>.json, for who looks up their own town or street.
// It asks nobody: load the lists of the source into a folder first, one time. The head of tools/roads/<source>.js has their names and
// addresses. Only finland has no folder, and asks its service itself.
//
//   node tools/build-roads.js <source> <folder>
//
// tools/roads/<source>.js says what is special about a source:
//   read(folder)           all cameras of its lists, in any form
//   pickCameras(cameras)   the ones for the list, in their order (all, when it is not there)
//   toRow(camera)          the row of a camera, see src/cameras/roads/roads.js
//   inTheApp               the cameras that the app has already (the chosen ones of the world, when it is not there)
//   otherList              the name of the source that shows some of the same cameras
// And when its pictures need a look, because some cameras are dead or look at a wall:
//   getId(camera), getAddress(camera)   the number of the camera, as in its row, and where its picture is
//   isCard(picture)        the picture is a notice, such as "Image unavailable"
//   isNight                the look was at night
//   pickViews(cameras)     the ones with a good view, picked by eye (all, when it is not there)
//   compare(a, b)          which one comes first, each a { camera, picture } (the order of the list, when it is not there)
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { findWorking, readPictures } from "./road-pictures.js";
import { pickRows, readPlacesOf, writeRows } from "./road-rows.js";

const SOURCES = new URL("roads/", import.meta.url);
const NO_FOLDER = "finland";
const getList = (name) => new URL(`../src/cameras/roads/${name}.json`, import.meta.url);
const keepAll = (cameras) => cameras;
const keepOrder = () => 0;

// The cameras whose picture shows something, the best ones first.
async function findGoodViews(source, folder, cameras) {
  const { getId, getAddress, isCard, isNight, pickViews = keepAll, compare = keepOrder } = source;
  const addresses = cameras.map((camera) => [getId(camera), getAddress(camera)]);
  const pictures = await readPictures(folder, Object.fromEntries(addresses));
  const working = findWorking(pictures, isCard, isNight);
  return pickViews(cameras)
    .map((camera) => ({ camera, picture: working.get(getId(camera)) }))
    .filter(({ picture }) => picture)
    .toSorted(compare)
    .map(({ camera }) => camera);
}

const [name, folder] = process.argv.slice(2);
const names = (await fs.readdir(SOURCES)).map((file) => file.replace(/\.js$/, ""));
if (!names.includes(name) || (!folder && name !== NO_FOLDER)) {
  console.log(`node tools/build-roads.js <source> <folder>\nThe sources: ${names.join(", ")}`);
  process.exit(1);
}

const { default: source } = await import(new URL(`${name}.js`, SOURCES));
const { pickCameras = keepAll, inTheApp = CAMERAS_OF_THE_WORLD, otherList } = source;
const all = await source.read(folder);
const cameras = pickCameras(all);
const views = source.getAddress ? await findGoodViews(source, folder, cameras) : cameras;
const rows = await pickRows(getList(name), views.map(source.toRow), {
  inTheApp,
  otherList: otherList && (await readPlacesOf(getList(otherList))),
});
await writeRows(getList(name), rows);
console.log(`Wrote ${rows.length} of ${all.length} cameras to ${fileURLToPath(getList(name))}`);
