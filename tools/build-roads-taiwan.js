// Makes src/cameras/roads/taiwan.json: one view at each place of the cameras along the provincial roads of Taiwan (Open Government Data
// License, version 1.0), for who looks up their own town. It asks nobody: load the list into the folder first, one time, with the address
// below. Of 100 pictures 5 were a red cross, so nobody looks at all of them for this: the app knows a cross by its width.
//
//   node tools/build-roads-taiwan.js <folder>
//
// list.xml: https://cctv-maintain.thb.gov.tw/opendataCCTVs.xml, the CCTV part of https://data.gov.tw/en/datasets/29817
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { keepMoreInTowns, nameTown, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/taiwan.json", import.meta.url);
// "https://cctv-ss02.thb.gov.tw:443/T62-9K+020/snapshot": the number of the server and the camera.
const PICTURE = /^https:\/\/cctv-ss(\d+)\.thb\.gov\.tw(?::443)?\/([^/]+)\/snapshot$/;
const TUNNEL = "隧道";
// "台62甲線" is a side road of the road 62. The signs in English write it 62A.
const SIDE_ROADS = { 甲: "A", 乙: "B", 丙: "C", 丁: "D", 戊: "E", 己: "F", 庚: "G" };
const PROVINCIAL = /^台(\d+)([甲乙丙丁戊己庚])?線/;
const FREEWAY = /^國道(\d+)號/;

const readField = (camera, name) =>
  (new RegExp(`<${name}>([^<]*)</${name}>`).exec(camera)?.[1] ?? "").trim();

// A street in a town has its own name in the list. The camera still has the number of its road: "T1D-6K+900".
function nameRoad(name, id) {
  const [, number, side] = PROVINCIAL.exec(name) ?? [];
  if (number) {
    return `Highway ${number}${SIDE_ROADS[side] ?? ""}`;
  }
  const freeway = FREEWAY.exec(name)?.[1];
  const inId = /^T(\d+[A-G]?)-/.exec(id)?.[1];
  return freeway ? `Freeway ${freeway}` : inId ? `Highway ${inId}` : null;
}

function toCamera(text) {
  const [, server, id] = PICTURE.exec(readField(text, "VideoImageURL")) ?? [];
  const road = id && nameRoad(readField(text, "RoadName"), id);
  const km = Number.parseInt(readField(text, "LocationMile"), 10);
  const isInTunnel = readField(text, "SurveillanceDescription").includes(TUNNEL);
  const [latitude, longitude] = ["PositionLat", "PositionLon"].map((name) =>
    Number(Number(readField(text, name)).toFixed(4)),
  );
  return { id: `${server}/${id}`, road, km, isInTunnel, latitude, longitude };
}

// In the mountains, far from each town, the road is the name of the place.
const toRow = ({ id, road, km, latitude, longitude }) => [
  id,
  nameTown({ latitude, longitude }) ?? `Taiwan, ${road}`,
  `${road}, km ${km}`,
  latitude,
  longitude,
];

const folder = process.argv[2];
const list = (await fs.readFile(`${folder}/list.xml`, "utf8")).split("<CCTV>").slice(1);
const rows = list
  .map(toCamera)
  .filter(({ road, km, isInTunnel }) => road && Number.isFinite(km) && !isInTunnel)
  .map(toRow);
const kept = keepMoreInTowns(rows, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} cameras to ${fileURLToPath(OUT)}`);
