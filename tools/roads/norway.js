// src/cameras/roads/norway.json: the road cameras of Norway, from the open list of the Norwegian Public Roads Administration (NLOD).
//
// list.json: https://ogckart-sn1.atlas.vegvesen.no/datex_3_1/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=datex_3_1%3ACctvSimple&outputFormat=application%2Fjson
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const WORKS = "videoOrImagesAvailable";
// The county of Oslo is the city and nothing else, also where the middle of another town lies nearer.
const OSLO = 3;

// "E18" stays, and the letter of the other roads says only who owns them: "F614" gives "road 614".
const nameRoad = (number) => (number.startsWith("E") ? number : `road ${number.slice(1)}`);

const WAYS = {
  nord: "north",
  nordøst: "northeast",
  øst: "east",
  sørøst: "southeast",
  sør: "south",
  sørvest: "southwest",
  vest: "west",
  nordvest: "northwest",
};

// "Mot Oslo" gives " towards Oslo", and "mot nord" gives " looking north". A word that is no place, such as "sentrum", gives "".
function nameWay(direction, spot) {
  const place = direction.replace(/^mot /i, "").trim();
  const way = WAYS[place.toLowerCase()];
  if (way) {
    return ` looking ${way}`;
  }
  if (!/^\p{Lu}/u.test(place) || place.toLowerCase() === spot.toLowerCase()) {
    return "";
  }
  const isShouted = place === place.toUpperCase();
  return ` towards ${isShouted ? place[0] + place.slice(1).toLowerCase() : place}`;
}

function toRow({ geometry, properties }) {
  const { cameraId, description, orientationDescription, roadNumber, countyNumber } = properties;
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const spot = description.trim();
  const town = countyNumber === OSLO ? "Oslo" : (nameTown({ latitude, longitude }) ?? spot);
  const way = nameWay(orientationDescription ?? "", spot);
  const road = `${nameRoad(roadNumber)}${way}`;
  return [cameraId, town, town === spot ? road : `${spot}, ${road}`, latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) =>
    cameras
      .filter(({ properties }) => properties["status.stillImageAvailability"] === WORKS)
      .toSorted((a, b) => a.properties.cameraId.localeCompare(b.properties.cameraId, "en")),
  toRow,
  // The chosen cameras of the world do not count here.
  inTheApp: [],
};
