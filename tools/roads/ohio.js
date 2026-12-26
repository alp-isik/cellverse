// src/cameras/roads/ohio.json: the road cameras of Ohio (public domain), for who looks up their own town.
//
// list.json: https://api.ohgo.com/roadmarkers/cameras, what the map of https://www.ohgo.com/ shows
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// The map also shows some cameras of Kentucky, and they stand on another server.
const PICTURE = /^https:\/\/itscameras\.dot\.state\.oh\.us(?::443)?\/images\/(.+)$/;
const FOLDER = "https://itscameras.dot.state.oh.us/images/";
// "(City of Columbus) High St at Goodale St", "SR-159 at Delano Rd, D09-013".
const CITY = /^\(City of (\w+)\) /;
const OWNER = /^\([^)]+\) /;
// The nearest towns of some cameras stand across the river, in Kentucky.
const ACROSS_THE_RIVER = new Set(["Newport", "Fort Thomas"]);
const NUMBER = /, [A-Z\d-]*\d$/;

const getId = ({ Cameras }) => PICTURE.exec(Cameras[0].LargeURL)[1];

function toRow(camera) {
  const { Location, Latitude, Longitude } = camera;
  const [latitude, longitude] = [Latitude, Longitude].map((degrees) => Number(degrees.toFixed(4)));
  const nearest = nameTown({ latitude, longitude });
  const town = CITY.exec(Location)?.[1] ?? (ACROSS_THE_RIVER.has(nearest) ? "Cincinnati" : nearest);
  const spot = Location.replace(OWNER, "").replace(NUMBER, "").replace(/\s+/g, " ").trim();
  return [getId(camera), town ?? "Ohio", spot, latitude, longitude];
}

export default {
  read: (folder) => readList(folder, "list.json"),
  pickCameras: (cameras) => cameras.filter(({ Cameras }) => PICTURE.test(Cameras[0]?.LargeURL)),
  getId,
  getAddress: (camera) => FOLDER + encodeURI(getId(camera)),
  toRow,
};
