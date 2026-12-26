// src/cameras/roads/taiwan.json: the cameras along the provincial roads of Taiwan (Open Government Data License, version 1.0), for who
// looks up their own town. Some cameras send a card with a cross, or nothing: they stay out.
//
// list.xml: https://cctv-maintain.thb.gov.tw/opendataCCTVs.xml, the CCTV part of https://data.gov.tw/en/datasets/29817
import { readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "https://cctv-ss02.thb.gov.tw:443/T62-9K+020/snapshot": the number of the server and the camera.
const PICTURE = /^https:\/\/cctv-ss(\d+)\.thb\.gov\.tw(?::443)?\/([^/]+)\/snapshot$/;
const CARD_WIDTH = 1024;
// In a tunnel, or only asphalt.
const BAD_VIEWS =
  `01/T11-021K+500 01/T11-040K+900 01/T15-69K+350(N) 02/T62-4K+321 02/T62A-1K+982 03/T9-110K+300(N) 03/T9-112K+691(S)
  03/T9-127K+876(S) 04/T9-134K+508(N) 05/T9-139K+661(S) 05/T9-141K+692(N) 05/T9-150K+264(S) 06/T9-156K+132(S) 06/T9-156K+892(N)
  07/T9-405K+700 01/T15-69K+867(N) 05/T9-139K+734(N) 05/T9-150K+334(N)
  01/T2-166k+100 03/T9-110K+251(S) 04/T9-138K+611(S) 08/T61-62K+500(N) 08/T61-62K+942(N) 01/T15-69K+356(S) 01/T15-69K+866(S) 08/T61-62K+600(S)`.split(
    /\s+/,
  );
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
function toRow({ id, road, km, latitude, longitude }) {
  const town = nameTown({ latitude, longitude });
  const [name, spot] = town ? [town, `${road}, km ${km}`] : [`Taiwan, ${road}`, `km ${km}`];
  return [id, name, spot, latitude, longitude];
}

export default {
  read: async (folder) =>
    (await readText(folder, "list.xml")).split("<CCTV>").slice(1).map(toCamera),
  pickCameras: (cameras) =>
    cameras.filter(({ road, km, isInTunnel }) => road && Number.isFinite(km) && !isInTunnel),
  getId: ({ id }) => id,
  getAddress({ id }) {
    const [server, name] = id.split("/");
    return `https://cctv-ss${server}.thb.gov.tw/${name}/snapshot`;
  },
  isCard: ({ width }) => width === CARD_WIDTH,
  pickViews: (cameras) => cameras.filter(({ id }) => !BAD_VIEWS.includes(id)),
  toRow,
};
