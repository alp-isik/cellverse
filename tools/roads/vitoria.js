// src/cameras/roads/vitoria.json: the traffic cameras of the city of Vitoria-Gasteiz (CC BY 4.0).
//
// list.json: https://www.vitoria-gasteiz.org/c11-01w/cameras?action=list&format=GEOJSON
import { readList } from "../road-pictures.js";

// "Fuera de servicio" on the day of the look, and two between the windows of homes.
const LEFT_OUT = new Set(["CM02", "CM12", "CM23"]);

// The name in Spanish stands before the one in Basque: "Honduras#Honduras".
const nameSpot = (name) =>
  name
    .split("#")[0]
    .replace(/\s*[–-]\s*/g, " - ")
    .replace(/\s+/g, " ")
    .trim();

function toRow({ id, geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  return [id, "Vitoria-Gasteiz", nameSpot(properties.nombre), latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  getId: ({ id }) => id,
  getAddress: ({ properties }) => properties.imagen,
  pickViews: (cameras) => cameras.filter(({ id }) => !LEFT_OUT.has(id)),
  toRow,
};
