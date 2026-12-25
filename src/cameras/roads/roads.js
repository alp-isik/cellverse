// The road cameras: for who looks at one place from near, or looks for a town that has no other camera. They are never in random or the
// tour, and never on the globe from far. A list loads only when someone needs its country.
//
// A list is a file <country>.json with a row for each camera: [id, name, spot, latitude, longitude, video]. id: the number of the
// picture at its source. name: the nearest town or place. spot: the road and its direction. video: only for a camera with an open live
// video, the part of its address that is its own. The scripts tools/build-roads-*.js make them.
// What each part of a camera means stands in ../cameras.js.
import { FINNISH_ROADS, getFinnishPictures } from "../finland/pictures.js";
import { findNearest, toPoints } from "../../globe/sphere.js";
import {
  AUSTIN,
  DRIVE_BC,
  ICELANDIC_ROADS,
  getAustinPictures,
  getDriveBcPictures,
  getIcelandicPictures,
} from "../world/sources.js";

const NORWAY = "https://ogckart-sn1.atlas.vegvesen.no/datex_3_1/ows";
const ONE_OF_NORWAY = new URLSearchParams({
  service: "WFS",
  version: "1.0.0",
  request: "GetFeature",
  typeName: "datex_3_1:CctvSimple",
  outputFormat: "application/json",
});

// Most of the province has the time of the Pacific, and its mountains in the southeast the time of Alberta.
function getZoneOfBritishColumbia({ latitude, longitude }) {
  const isInRockies = longitude > -116.005 || (latitude > 50.3 && longitude > -117.53);
  return latitude < 52 && isInRockies ? "America/Edmonton" : "America/Vancouver";
}

// By country or by a part of one, and its name stands in the address of its cameras: do not change it. loadRows: its list. box: it holds all
// places of the list. getZone(place): the time zone there. source: the same for all of its cameras. getPictures(id, video): the parts of a camera that say where its
// picture and its video are, and what of them shows.
const COUNTRIES = {
  norway: {
    loadRows: () => import("./norway.json"),
    box: { south: 57.9, north: 71.3, west: 4.5, east: 31.2 },
    getZone: () => "Europe/Oslo",
    source: {
      name: "The Norwegian Public Roads Administration",
      link: "https://www.vegvesen.no/en/",
      license: "NLOD 2.0",
      licenseLink: "https://data.norge.no/nlod/en/2.0",
    },
    getPictures: (id) => ({
      // A black strip with the road, the place and the time.
      crop: { top: 7 },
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
    box: { south: 59.7, north: 70.1, west: 19.3, east: 31.6 },
    getZone: () => "Europe/Helsinki",
    source: FINNISH_ROADS,
    getPictures: getFinnishPictures,
  },
  iceland: {
    loadRows: () => import("./iceland.json"),
    box: { south: 63.3, north: 66.6, west: -24.6, east: -13.4 },
    getZone: () => "Atlantic/Reykjavik",
    source: ICELANDIC_ROADS,
    getPictures: getIcelandicPictures,
  },
  "british-columbia": {
    loadRows: () => import("./british-columbia.json"),
    box: { south: 48.3, north: 60, west: -139.1, east: -114 },
    getZone: getZoneOfBritishColumbia,
    source: DRIVE_BC,
    // A black bar with the time. On the smallest pictures it takes the most room.
    getPictures: (id) => ({ ...getDriveBcPictures(id), crop: { bottom: 6.3 } }),
  },
  iowa: {
    loadRows: () => import("./iowa.json"),
    box: { south: 40.3, north: 43.6, west: -96.7, east: -90.1 },
    getZone: () => "America/Chicago",
    source: {
      name: "Iowa Department of Transportation",
      link: "https://www.arcgis.com/home/item.html?id=c4063f200a7b4da5826e2ac86c677cf5",
      license: "CC0",
      licenseLink: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    // id: with its folder and its ending, such as "metro/80tv010hd.jpeg".
    getPictures: (id) => ({
      // A white strip with the road, the place and the time.
      crop: { top: 7 },
      smallPicture: null,
      fullPicture: `https://atmsqf.iowadot.gov/snapshots/public/${id}`,
      isImageOnly: true,
    }),
  },
  austin: {
    loadRows: () => import("./austin.json"),
    box: { south: 30, north: 30.6, west: -98.1, east: -97.4 },
    getZone: () => "America/Chicago",
    source: AUSTIN,
    getPictures: getAustinPictures,
  },
  california: {
    loadRows: () => import("./california.json"),
    box: { south: 32.5, north: 42.1, west: -124.5, east: -114.1 },
    getZone: () => "America/Los_Angeles",
    source: {
      name: "California Department of Transportation (Caltrans)",
      link: "https://cwwp2.dot.ca.gov/vm/iframemap.htm",
      license: "public domain",
      licenseLink: "https://dot.ca.gov/conditions-of-use",
    },
    // id: with its district, such as "d3/hwy5atpocket". video: such as "D3/5_Pocket_Rd_OC_SAC5_SB".
    getPictures(id, video) {
      const [district, name] = id.split("/");
      return {
        // A grey bar with the time.
        crop: { bottom: 6 },
        smallPicture: null,
        fullPicture: `https://cwwp2.dot.ca.gov/data/${district}/cctv/image/${name}/${name}.jpg`,
        isWhiteWhenDown: true,
        ...(video && { video: `https://wzmedia.dot.ca.gov/${video}.stream/playlist.m3u8` }),
      };
    },
  },
};

const START = "road-";
// Such as "road-british-columbia-", of its address.
const getStart = (country) => `${START}${country}-`;

// Each one has its source, also before its list is here.
export const ROAD_COUNTRIES = Object.values(COUNTRIES);
export const ROAD_COUNTRY_NAMES = Object.keys(COUNTRIES);

// The country of the road camera with this address, or null.
export const findRoadCountry = (address) =>
  ROAD_COUNTRY_NAMES.find((country) => address.startsWith(getStart(country))) ?? null;

const clamp = (number, least, most) => Math.min(most, Math.max(least, number));

function getKmTo({ south, north, west, east }, place) {
  const edge = {
    latitude: clamp(place.latitude, south, north),
    longitude: clamp(place.longitude, west, east),
  };
  return findNearest(toPoints([edge]), place).km;
}

// The countries that may have a road camera so near to a place.
export const listRoadCountries = (place, mostKm) =>
  ROAD_COUNTRY_NAMES.filter((country) => getKmTo(COUNTRIES[country].box, place) < mostKm);

// "0329002_1" of Norway gives "road-norway-0329002-1", and "metro/80tv010hd.jpeg" of Iowa "road-iowa-metro-80tv010hd".
function toAddress(country, id) {
  const name = id.toLowerCase().replace(/\.jpe?g$/, "");
  return getStart(country) + name.replace(/[_/]/g, "-");
}

// The road cameras of one country as plain data.
export async function loadRoads(country) {
  const { loadRows, getZone, source, getPictures } = COUNTRIES[country];
  const { default: rows } = await loadRows();
  return rows.map(([id, name, spot, latitude, longitude, video]) => ({
    id: toAddress(country, id),
    name,
    spot,
    latitude,
    longitude,
    zone: getZone({ latitude, longitude }),
    source,
    ...getPictures(id, video),
  }));
}
