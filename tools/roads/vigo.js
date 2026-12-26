// src/cameras/roads/vigo.json: the traffic cameras of the city of Vigo (ODC-By 1.0).
//
// list.json: https://datos.vigo.org/data/trafico/camaras-trafico.json
import { readList } from "../road-pictures.js";

// "Imagen no disponible". One camera has the same width, so it stays out too.
const CARD_WIDTH = 352;
// Homes close by, half a picture, and one of 176 px.
const LEFT_OUT = new Set(["09", "14", "15", "45", "47", "25"]);

const toRow = ({ id, nombre, lat, lon }) => [
  id,
  "Vigo",
  nombre.trim(),
  Number(lat.toFixed(4)),
  Number(lon.toFixed(4)),
];

export default {
  read: (folder) => readList(folder, "list.json"),
  getId: ({ id }) => id,
  getAddress: ({ url }) => url.replace("http:", "https:"),
  isCard: ({ width }) => width === CARD_WIDTH,
  pickViews: (cameras) => cameras.filter(({ id }) => !LEFT_OUT.has(id)),
  compare: (a, b) => b.picture.width - a.picture.width,
  toRow,
};
