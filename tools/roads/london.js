// src/cameras/roads/london.json: the traffic cameras of Transport for London (its licence for transport data, from version 2.0 of the Open
// Government Licence).
//
// list.json: https://api.tfl.gov.uk/Place/Type/JamCam
import { bySharp, readList } from "../road-pictures.js";

const getId = ({ id }) => id.replace("JamCams_", "");
const getProperty = ({ additionalProperties }, name) =>
  additionalProperties.find(({ key }) => key === name)?.value;
const isLoud = (name) => /[A-Z]{4}/.test(name) && !/[a-z]/.test(name);
// "Old Kent Rd/Glengall Rd" gives "Old Kent Rd / Glengall Rd", but the way "E/B" stays, "Tunnel House (Fixed)" loses its end, and
// "DURSLEY ROAD" gives "Dursley Road".
const nameSpot = (name) =>
  (isLoud(name) ? name.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) : name)
    .replace(/\s*\(fixed\)/i, "")
    .replace(/(?<!\b[NSEW])\s*\/\s*/g, " / ")
    .replace(/\s+/g, " ")
    .trim();
const toRow = (camera) => [
  getId(camera),
  "London",
  nameSpot(camera.commonName),
  Number(camera.lat.toFixed(4)),
  Number(camera.lon.toFixed(4)),
];

export default {
  read: (folder) => readList(folder, "list.json"),
  // The others send a grey card: "Camera offline".
  pickCameras: (cameras) => cameras.filter((camera) => getProperty(camera, "available") === "true"),
  getId,
  getAddress: (camera) => getProperty(camera, "imageUrl"),
  compare: bySharp,
  toRow,
};
