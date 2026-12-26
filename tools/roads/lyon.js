// src/cameras/roads/lyon.json: the traffic cameras of the Lyon Metropolis (Licence Ouverte 2.0).
//
// list.json: the GeoJSON of https://www.data.gouv.fr/datasets/cameras-web-criter-de-la-metropole-de-lyon
import { readList } from "../road-pictures.js";

// "Image indisponible".
const CARD_WIDTH = 300;

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  return [properties.numeromaintenance, "Lyon", properties.libellelong, latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  getId: ({ properties }) => properties.numeromaintenance,
  getAddress: ({ properties }) => properties.url,
  isCard: ({ width }) => width === CARD_WIDTH,
  isNight: true,
  toRow,
};
