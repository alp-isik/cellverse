// src/cameras/roads/new-south-wales.json: the traffic cameras of New South Wales in Australia (Transport for NSW, CC BY), for who looks up
// their own street. The source refuses a script that calls itself Python, and a browser without a window.
//
// list.json: https://data.livetraffic.com/cameras/traffic-cam.json
import { bySharp, readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const PICTURE = /\/livetraffic-webcams\/cameras\/([\w-]+)\.jpeg$/;

// "Kent Street (Sydney)" has the street and the place, and "Wisemans ferry (North)" only the side.
const TITLE = /^(.*?) \((?!(?:North|South|East|West)\b)(.*)\)$/;

const getId = ({ properties }) => PICTURE.exec(properties.href)[1];

function toRow(camera) {
  const { geometry, properties } = camera;
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const [, street, place] = TITLE.exec(properties.title.trim()) ?? [];
  const way = / (?:looking|facing) (?:directly )?((?:north|south)?(?:east|west)?)\b/i.exec(
    properties.view,
  )?.[1];
  const spot = [street ?? properties.title.trim(), way && `looking ${way.toLowerCase()}`].filter(
    Boolean,
  );
  const name = place ?? nameTown({ latitude, longitude }) ?? properties.title.trim();
  return [getId(camera), name, spot.join(", "), latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) => cameras.filter(({ properties }) => PICTURE.test(properties.href)),
  getId,
  getAddress: ({ properties }) => properties.href,
  // "This webcam is currently offline".
  isCard: ({ bright, contrast }) => bright === 164 && contrast === 79,
  compare: bySharp,
  toRow,
};
