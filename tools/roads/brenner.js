// src/cameras/roads/brenner.json: the cameras of the Brenner motorway in Italy (CC0).
//
// list.json: https://tourism.api.opendatahub.com/v1/WebcamInfo?pagesize=200&source=a22
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "TVCC attualmente non disponibile" is white and orange. No road is so bright at night.
const CARD_BRIGHT = 200;

const getId = ({ Webcamurl }) => /(km\d+)\.jpg$/.exec(Webcamurl)[1];

function toRow(camera) {
  const [{ Latitude: latitude, Longitude: longitude }] = camera.GpsInfo;
  const id = getId(camera);
  const spot = `Brenner motorway A22, km ${id.replace("km", "")}`;
  return [id, nameTown({ latitude, longitude }), spot, latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).Items,
  getId,
  getAddress: ({ Webcamurl }) => Webcamurl,
  isCard: ({ bright }) => bright > CARD_BRIGHT,
  isNight: true,
  toRow,
};
