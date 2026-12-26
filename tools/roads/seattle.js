// src/cameras/roads/seattle.json: the traffic cameras of the City of Seattle (open data), for who looks up their own town.
//
// list.json, the open data, with the cameras that the city owns:
//   https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/SDOT_Traffic_Cameras/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=2000
// map.json, the name of the picture of each one: https://web.seattle.gov/Travelers/api/Map/Data?zoomId=17&type=2
import { bySharp, readList } from "../road-pictures.js";

const PICTURES = "https://www.seattle.gov/trafficcams/images/";

// "Camera under maintenance".
const CARD_WIDTH = 352;
// It stands somewhere else after each road work.
const PORTABLE = /^SDOT_Portable/;
// Homes close by, or a pole or branches right in front.
const BAD_VIEWS = new Set([
  "15_NE_Northgate_EW.jpg",
  "18_NE_65_SEC.jpg",
  "24_NW_Market_EW.jpg",
  "Delridge_SW_Juneau_NEC.jpg",
  "Greenwood_N_117_NS.jpg",
  "MLK_E_Yesler_NS.jpg",
  "23_Alder_NS.jpg",
  "Montlake_SR520_WB-Ramp.jpg",
  "University_NE_43_SEC.jpg",
]);
// What a name says too: the way a camera looks ("NS", "EW"), its corner ("NEC") or its number.
const VIEW = / (NS|EW|[NS][EW]C?|\d)(?: ?- ?(NS|EW))?$/;

// Its list has the name of the file here.
const NAMES = { Delridge_SW_Juneau_NEC: "Delridge Way SW & SW Juneau St" };

// "15th Ave NW & NW 65th St NS" gives "15th Ave NW at NW 65th St".
const nameSpot = (text) =>
  (NAMES[text] ?? text)
    .trim()
    .replace(VIEW, "")
    .replace(/\bWy\b/g, "Way")
    .replace(/ ?[&@] ?/g, " at ")
    .replace(/\s+/g, " ")
    // One name has a loose dash where its view was.
    .replace(/ -$/, "");

function toRow({ id, text, coordinates }) {
  const [longitude, latitude] = coordinates.map((degrees) => Number(degrees.toFixed(4)));
  return [id, "Seattle", nameSpot(text), latitude, longitude];
}

// The open data, with the name of each picture from the map.
async function read(folder) {
  const { features } = await readList(folder, "list.json");
  const map = await readList(folder, "map.json");
  const files = new Map(
    map.Features.flatMap(({ Cameras }) => Cameras).map(({ Id, ImageUrl }) => [Id, ImageUrl]),
  );
  return features.map(({ geometry, properties }) => ({
    id: files.get(properties.UNITID),
    text: properties.LOCATION,
    coordinates: geometry.coordinates,
  }));
}

export default {
  read,
  pickCameras: (cameras) =>
    cameras.filter(({ id }) => id && !PORTABLE.test(id) && !BAD_VIEWS.has(id)),
  getId: ({ id }) => id,
  getAddress: ({ id }) => PICTURES + id,
  isCard: ({ width }) => width === CARD_WIDTH,
  compare: bySharp,
  toRow,
};
