// The road cameras: for who looks at one place from near, or looks for a town that has no other camera. They are never in random or the
// tour, and never on the globe from far. The lists load only when someone needs them.
//
// A list is a file <country>.json with a row for each camera: [id, name, spot, latitude, longitude]. id: the number of the picture at
// its source. name: the nearest town or place. spot: the road and its direction. The scripts tools/build-roads-*.js make them.
// What each part of a camera means stands in ../cameras.js.
import { FINNISH_ROADS, getFinnishPictures } from "../finland/pictures.js";
import { ICELANDIC_ROADS, getIcelandicPictures } from "../world/sources.js";

const NORWAY = "https://ogckart-sn1.atlas.vegvesen.no/datex_3_1/ows";
const ONE_OF_NORWAY = new URLSearchParams({
  service: "WFS",
  version: "1.0.0",
  request: "GetFeature",
  typeName: "datex_3_1:CctvSimple",
  outputFormat: "application/json",
});

// By country, and its name stands in the address of its cameras: do not change it. loadRows: its list. zone, source: the same for
// all of its cameras. getPictures(id): the parts of a camera that say where its picture is, and what of it shows.
const COUNTRIES = {
  norway: {
    loadRows: () => import("./norway.json"),
    zone: "Europe/Oslo",
    source: {
      name: "The Norwegian Public Roads Administration",
      link: "https://www.vegvesen.no/en/",
      license: "NLOD 2.0",
      licenseLink: "https://data.norge.no/nlod/en/2.0",
    },
    getPictures: (id) => ({
      // A black strip with the road, the place and the time.
      crop: { top: 5 },
      smallPicture: null,
      fullPicture: `https://kamera.atlas.vegvesen.no/api/images/${id}`,
      isImageOnly: true,
      // The entry of this one camera in the open list of them.
      downSign: {
        page: `${NORWAY}?${ONE_OF_NORWAY}&CQL_FILTER=cameraId='${id}'`,
        words: "videoOrImagesUnavailable",
      },
    }),
  },
  finland: {
    loadRows: () => import("./finland.json"),
    zone: "Europe/Helsinki",
    source: FINNISH_ROADS,
    getPictures: getFinnishPictures,
  },
  iceland: {
    loadRows: () => import("./iceland.json"),
    zone: "Atlantic/Reykjavik",
    source: ICELANDIC_ROADS,
    getPictures: getIcelandicPictures,
  },
};

const START = "road-";

export const isRoadAddress = (id) => id.startsWith(START);

// Each one has its source, also before its list is here.
export const ROAD_COUNTRIES = Object.values(COUNTRIES);

// "0329002_1" of Norway gives "road-norway-0329002-1".
const toAddress = (country, id) => `${START}${country}-${id.toLowerCase().replaceAll("_", "-")}`;

async function loadCountry([country, { loadRows, zone, source, getPictures }]) {
  const { default: rows } = await loadRows();
  return rows.map(([id, name, spot, latitude, longitude]) => ({
    id: toAddress(country, id),
    name,
    spot,
    latitude,
    longitude,
    zone,
    source,
    ...getPictures(id),
  }));
}

// All road cameras, as plain data.
export async function loadRoads() {
  return (await Promise.all(Object.entries(COUNTRIES).map(loadCountry))).flat();
}
