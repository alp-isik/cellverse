// src/cameras/roads/newfoundland.json: the highway cameras of Newfoundland and Labrador (Open Government Licence - Newfoundland and
// Labrador), for who looks up their own town.
//
// list.json: https://services8.arcgis.com/aCyQID5qQcyrJMm2/arcgis/rest/services/TI_HighwayCamera/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson
import { readList } from "../road-pictures.js";

// "https://www.gov.nl.ca/ti/highway-cams/cameras/sites/foxtrap/current.jpg"
const PICTURE = /\/sites\/([^/]+)\/current\.jpg$/;
// A sign with the wind, and no view. "Camera is undergoing extended repairs".
const NO_VIEW = /^Wreckhouse DMS|^Flowers Cove$/;
// A name for two places, or for a road.
const NAMES = {
  "Trans Labrador Highway": ["Happy Valley-Goose Bay", "Trans-Labrador Highway"],
  "Happy Valley/Goose Bay": ["Happy Valley-Goose Bay", "highway camera"],
};

function toRow({ geometry, properties: { location, url } }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const [name, spot] = NAMES[location] ?? [location.trim(), "highway camera"];
  return [PICTURE.exec(url)[1], name, spot, latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) => cameras.filter(({ properties }) => !NO_VIEW.test(properties.location)),
  toRow,
};
