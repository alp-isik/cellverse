// src/cameras/roads/calgary.json: the traffic cameras of the City of Calgary (Open Government Licence - City of Calgary), for who looks up
// their own street.
//
// list.json: https://data.calgary.ca/resource/k7p9-kppz.json?$limit=1000
import { bySharp, readList } from "../road-pictures.js";

const getId = ({ camera_url: { url } }) => /\/loc(\d+)\.jpg$/.exec(url)[1];

function toRow(camera) {
  const [longitude, latitude] = camera.point.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const spot = camera.camera_location.trim().replace(/ *[/&] */g, " at ");
  return [getId(camera), "Calgary", spot, latitude, longitude];
}

export default {
  read: (folder) => readList(folder, "list.json"),
  getId,
  getAddress: (camera) => camera.camera_url.url,
  compare: bySharp,
  toRow,
};
