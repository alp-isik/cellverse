// src/cameras/roads/toronto.json: the traffic cameras of the City of Toronto (Open Government Licence - Toronto), for who looks up their
// own street.
//
// list.json: "Traffic Camera List - 4326.geojson" of https://open.toronto.ca/dataset/traffic-cameras/
import { bySharp, readList } from "../road-pictures.js";

// "Image Unavailable".
const CARD_WIDTH = 704;

// "LAKE SHORE BLVD W" gives "Lake Shore Blvd W".
const nameStreet = (street) =>
  street
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(?<![\w'])[a-z]/g, (letter) => letter.toUpperCase())
    .replace(/^O (?=Connor)/, "O'");

const getId = ({ properties }) => String(properties.REC_ID);

function toRow(camera) {
  const { geometry, properties } = camera;
  const [longitude, latitude] = geometry.coordinates[0].map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const names = [properties.MAINROAD, properties.CROSSROAD].map((street) =>
    nameStreet(street ?? ""),
  );
  const spot = names.filter(Boolean).join(" at ");
  return [getId(camera), "Toronto", spot, latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  getId,
  getAddress: ({ properties }) => properties.IMAGEURL,
  isCard: ({ width }) => width === CARD_WIDTH,
  compare: bySharp,
  toRow,
  // The province has its own list, and some cameras stand in both.
  otherList: "ontario",
};
