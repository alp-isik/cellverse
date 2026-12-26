// The road cameras: they fill the globe with smaller dots, and show a town that has no other camera. They are never in random or the
// tour. The lists load one after the other when the app has nothing else to do, or at once when someone needs a country.
//
// A list is a file <country>.json with a row for each camera: [id, name, spot, latitude, longitude, video]. id: the number of the
// picture at its source. name: the nearest town or place. spot: the road and its direction. video: only for a camera with an open live
// video, the part of its address that is its own. The scripts tools/build-roads-*.js make them. A list that spans many time zones has the
// zone of each camera there.
// What each part of a camera means stands in ../cameras.js.
import { getRiverPictures } from "../america/pictures.js";
import { FINNISH_ROADS, getFinnishPictures } from "../finland/pictures.js";
import { findNearest, toPoints } from "../../globe/sphere.js";
import {
  AUSTIN,
  DRIVE_BC,
  ICELANDIC_ROADS,
  RIVERS,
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

// Labrador has the time of the Atlantic, but its south coast goes with the island.
const getZoneOfNewfoundland = ({ latitude }) =>
  latitude > 52.5 ? "America/Goose_Bay" : "America/St_Johns";

// The far west of Ontario has the time of Manitoba, but the town of Atikokan keeps its own.
function getZoneOfOntario({ latitude, longitude }) {
  if (latitude < 49 && longitude > -92 && longitude < -91) {
    return "America/Atikokan";
  }
  return longitude < -90 ? "America/Winnipeg" : "America/Toronto";
}

// Malheur County in the southeast of Oregon has the time of Idaho, but the desert below it does not. Its north edge lies higher in
// the hills than by the Snake River.
function getZoneOfOregon({ latitude, longitude }) {
  const north = longitude > -118.05 && longitude < -117.35 ? 44.4 : 44.28;
  const isInMalheur = longitude > -118.2 && latitude > 42.45 && latitude < north;
  return isInMalheur ? "America/Boise" : "America/Los_Angeles";
}

const VIEWS_OF_A_BUOY = 6;
// Ships far from land keep the hour of their longitude. The sign is the other way around in these names: "Etc/GMT+8" is 8 hours behind.
const getZoneAtSea = ({ longitude }) => `Etc/GMT+${Math.round(-longitude / 15)}`;

// By country or by a part of one, and its name stands in the address of its cameras: do not change it. loadRows: its list. box: it holds all
// places of the list, or a few boxes hold them together. getZone(place, video): the time zone there. source: the same for all of its cameras. getPictures(id, video): the parts of a camera that say where its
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
  taiwan: {
    loadRows: () => import("./taiwan.json"),
    box: { south: 21.8, north: 25.4, west: 119.9, east: 122.1 },
    getZone: () => "Asia/Taipei",
    // The words that the license asks for: who gives it, the year, and the full name of the data.
    source: {
      name: "Highway Bureau, Ministry of Transportation and Communications, Taiwan, 2026: Provincial highway traffic control roadside equipment data",
      link: "https://data.gov.tw/en/datasets/29817",
      license: "OGDL 1.0",
      licenseLink: "https://data.gov.tw/en/license",
    },
    // id: with the number of its server, such as "02/T62-9K+020".
    getPictures(id) {
      const [server, name] = id.split("/");
      return {
        smallPicture: null,
        fullPicture: `https://cctv-ss${server}.thb.gov.tw/${name}/snapshot`,
        isImageOnly: true,
        // A red cross on white.
        cardWidth: 1024,
        // The source asks for at most one picture in 60 seconds.
        everyMinutes: { day: 1, night: 1 },
      };
    },
  },
  keelung: {
    loadRows: () => import("./keelung.json"),
    box: { south: 25, north: 25.2, west: 121.6, east: 121.9 },
    getZone: () => "Asia/Taipei",
    source: {
      name: "Department of Transportation, Keelung City Government, 2026: CCTV static information",
      link: "https://data.gov.tw/en/datasets/59458",
      license: "OGDL 1.0",
      licenseLink: "https://data.gov.tw/en/license",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://cctv.klcg.gov.tw/${id}/snapshot`,
      isImageOnly: true,
      // "CCTV under repair".
      cardWidth: 917,
    }),
  },
  singapore: {
    loadRows: () => import("./singapore.json"),
    box: { south: 1.2, north: 1.5, west: 103.6, east: 104.1 },
    getZone: () => "Asia/Singapore",
    // The words that the licence asks for.
    source: {
      name: "Land Transport Authority. Contains information from Traffic Images accessed live from data.gov.sg, which is made available under the terms of the Singapore Open Data Licence version 1.0",
      link: "https://data.gov.sg/datasets/d_6cdb6b405b25aaaacbaf7689bcc6fae0/view",
      license: "Open Data Licence 1.0",
      licenseLink: "https://data.gov.sg/open-data-licence",
    },
    // One list names the newest pictures of all cameras. The end of the address only tells one camera from another.
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://api.data.gov.sg/v1/transport/traffic-images#${id}`,
      isNamedInPage: true,
      nameInPage: `"camera_id":"${id}"`,
      isImageOnly: true,
    }),
  },
  toronto: {
    loadRows: () => import("./toronto.json"),
    box: { south: 43.5, north: 43.9, west: -79.7, east: -79.1 },
    getZone: () => "America/Toronto",
    source: {
      name: "City of Toronto. Contains information licensed under the Open Government Licence – Toronto",
      link: "https://open.toronto.ca/dataset/traffic-cameras/",
      license: "OGL - Toronto",
      licenseLink: "https://open.toronto.ca/open-data-licence/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://opendata.toronto.ca/transportation/tmc/rescucameraimages/CameraImages/loc${id}.jpg`,
      isImageOnly: true,
      cardWidth: 704,
    }),
  },
  newfoundland: {
    loadRows: () => import("./newfoundland.json"),
    box: { south: 46.6, north: 53.7, west: -66.9, east: -52.6 },
    getZone: getZoneOfNewfoundland,
    source: {
      name: "Government of Newfoundland and Labrador. Contains information licensed under the Open Government Licence - Newfoundland and Labrador",
      link: "https://www.gov.nl.ca/ti/",
      license: "OGL - Newfoundland",
      licenseLink: "https://opendata.gov.nl.ca/public/opendata/page/?page-id=licence",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://www.gov.nl.ca/ti/highway-cams/cameras/sites/${id}/current.jpg`,
      isImageOnly: true,
    }),
  },
  oregon: {
    loadRows: () => import("./oregon.json"),
    box: { south: 41.9, north: 46.3, west: -124.6, east: -116.8 },
    getZone: getZoneOfOregon,
    source: {
      name: "Camera courtesy of ODOT, Oregon Department of Transportation",
      link: "https://tripcheck.com/",
      license: "free to use with credit",
      licenseLink: "https://www.tripcheck.com/Pages/Frequently-Asked-Questions",
    },
    // id: the name of its file. The bar below the picture names the owner, so it stays.
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://tripcheck.com/RoadCams/cams/${encodeURIComponent(id)}`,
      isImageOnly: true,
    }),
  },
  seattle: {
    loadRows: () => import("./seattle.json"),
    box: { south: 47.4, north: 47.8, west: -122.5, east: -122.2 },
    getZone: () => "America/Los_Angeles",
    source: {
      name: "City of Seattle, Seattle Department of Transportation",
      link: "https://data-seattlecitygis.opendata.arcgis.com/datasets/45a7e9f4d9584dbd9fdce1b951a7c4f6_0",
      license: "open data",
      licenseLink:
        "https://www.seattle.gov/documents/Departments/Tech/OpenData/COS_OpenDataPolicy.pdf",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://www.seattle.gov/trafficcams/images/${id}`,
      isImageOnly: true,
      // "Camera under maintenance".
      cardWidth: 352,
    }),
  },
  ohio: {
    loadRows: () => import("./ohio.json"),
    box: { south: 38.3, north: 42, west: -84.9, east: -80.5 },
    getZone: () => "America/New_York",
    source: {
      name: "Ohio Department of Transportation (OHGO)",
      link: "https://www.ohgo.com/",
      license: "public domain",
      licenseLink: "https://publicapi.ohgo.com/",
    },
    // id: with its folder, such as "CMH/High-Goodale.jpg".
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://itscameras.dot.state.oh.us/images/${encodeURI(id)}`,
      isImageOnly: true,
    }),
  },
  ontario: {
    loadRows: () => import("./ontario.json"),
    box: { south: 41.9, north: 51.5, west: -95.2, east: -74.3 },
    getZone: getZoneOfOntario,
    source: {
      name: "Ontario 511. Contains information licensed under the Open Government Licence – Ontario",
      link: "https://511on.ca/",
      license: "OGL - Ontario",
      licenseLink: "https://www.ontario.ca/page/open-government-licence-ontario",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://511on.ca/map/Cctv/${id}`,
      isImageOnly: true,
    }),
  },
  // Not roads: the rivers and lakes that the U.S. Geological Survey measures. They fill the globe the same way.
  "american-rivers": {
    loadRows: () => import("./american-rivers.json"),
    box: [
      { south: 26.9, north: 49, west: -124.3, east: -69.7 },
      { south: 55.8, north: 66.3, west: -166.4, east: -133.1 },
      { south: 21.4, north: 21.5, west: -158.1, east: -158 },
    ],
    getZone: (place, zone) => zone,
    source: RIVERS,
    getPictures: getRiverPictures,
  },
  // Not roads either: the weather buoys of the oceans.
  buoys: {
    loadRows: () => import("./buoys.json"),
    box: [
      { south: 19.8, north: 29.3, west: -94.5, east: -84.4 },
      { south: 14.1, north: 32.6, west: -80.3, east: -46 },
      { south: 35, north: 44.3, west: -75.4, east: -66.5 },
      { south: 32.4, north: 48.4, west: -131.1, east: -119 },
      { south: 51.6, north: 57.9, west: -172.2, east: -152.5 },
      { south: 17, north: 24.5, west: -162.1, east: -152.1 },
    ],
    getZone: getZoneAtSea,
    source: {
      name: "NOAA National Data Buoy Center",
      link: "https://www.ndbc.noaa.gov/buoycams.shtml",
      license: "public domain",
      licenseLink: "https://www.weather.gov/disclaimer",
    },
    // The picture holds six views side by side, on a black bar with the time. view: the number of the one that shows, from the left.
    getPictures: (id, view) => ({
      before: "in the",
      crop: {
        left: ((view - 1) * 100) / VIEWS_OF_A_BUOY,
        right: ((VIEWS_OF_A_BUOY - view) * 100) / VIEWS_OF_A_BUOY,
        bottom: 12.5,
      },
      smallPicture: null,
      fullPicture: `https://www.ndbc.noaa.gov/buoycam.php?station=${id}`,
      isImageOnly: true,
      // "BuoyCAM photo for this station is older than 16 hours".
      cardWidth: 2000,
    }),
  },
  spain: {
    loadRows: () => import("./spain.json"),
    box: { south: 35.8, north: 43.8, west: -9.3, east: 4.4 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Dirección General de Tráfico (DGT), Spain",
      link: "https://nap.dgt.es/dataset/camaras-dgt",
      license: "CC BY",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://etraffic.dgt.es/camarasEtraffic/${id}.jpg`,
      isImageOnly: true,
      cardWidth: 639,
    }),
  },
  malaga: {
    loadRows: () => import("./malaga.json"),
    box: { south: 36.6, north: 36.8, west: -4.6, east: -4.3 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Ayuntamiento de Málaga",
      link: "https://datosabiertos.malaga.eu/dataset/camaras-de-trafico",
      license: "CC BY-SA 4.0",
      licenseLink: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://ctraficomovilidad.malaga.eu/recursos/movilidad/camaras_trafico/${id}.jpg`,
      isImageOnly: true,
    }),
  },
  "new-south-wales": {
    loadRows: () => import("./new-south-wales.json"),
    box: { south: -37.6, north: -28.1, west: 141, east: 153.7 },
    getZone: () => "Australia/Sydney",
    source: {
      name: "Transport for NSW",
      link: "https://opendata.transport.nsw.gov.au/dataset/live-traffic-cameras",
      license: "CC BY",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    // id: such as "kent_street_sydney".
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://webcams.transport.nsw.gov.au/livetraffic-webcams/cameras/${id}.jpeg`,
      isImageOnly: true,
    }),
  },
  calgary: {
    loadRows: () => import("./calgary.json"),
    box: { south: 50.8, north: 51.3, west: -114.4, east: -113.8 },
    getZone: () => "America/Edmonton",
    source: {
      name: "City of Calgary. Contains information licensed under the Open Government Licence – City of Calgary",
      link: "https://data.calgary.ca/d/k7p9-kppz",
      license: "OGL - City of Calgary",
      licenseLink: "https://data.calgary.ca/d/u45n-7awa",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://trafficcam.calgary.ca/loc${id}.jpg`,
      isImageOnly: true,
    }),
  },
  surrey: {
    loadRows: () => import("./surrey.json"),
    box: { south: 49, north: 49.23, west: -122.93, east: -122.67 },
    getZone: () => "America/Vancouver",
    source: {
      name: "City of Surrey, British Columbia. Contains information licensed under the Open Government License – City of Surrey",
      link: "https://www.arcgis.com/home/item.html?id=94b17026e83d49d58b41fd75933166db",
      license: "OGL - City of Surrey",
      licenseLink: "https://opendata-surrey.hub.arcgis.com/pages/55089a19491a4fe59a41e059fd8af708",
    },
    // id: with its folder, such as "TMCNVR01/enc_152_152fg_cam1".
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://stcameleonprod.blob.core.windows.net/prodcameleon-blob/${id}.jpg`,
      isImageOnly: true,
    }),
  },
  london: {
    loadRows: () => import("./london.json"),
    box: { south: 51.3, north: 51.7, west: -0.5, east: 0.3 },
    getZone: () => "Europe/London",
    // The three lines that the licence asks for.
    source: {
      name: "Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016 and Geomni UK Map data © and database rights [2019]",
      link: "https://tfl.gov.uk/info-for/open-data-users/",
      license: "TfL Transport Data Service",
      licenseLink: "https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/${id}.jpg`,
      // The source makes a new one each few minutes.
      everyMinutes: { day: 5, night: 5 },
    }),
  },
  luxembourg: {
    loadRows: () => import("./luxembourg.json"),
    box: { south: 49.4, north: 50.2, west: 5.7, east: 6.6 },
    getZone: () => "Europe/Luxembourg",
    source: {
      name: "CITA, Luxembourg",
      link: "https://data.public.lu/fr/datasets/cita-cameras-autoroute/",
      license: "CC0",
      licenseLink: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://www.cita.lu/info_trafic/cameras/images/cccam_${id}.jpg`,
      cardWidth: 159,
    }),
  },
  biscay: {
    loadRows: () => import("./biscay.json"),
    box: { south: 43.1, north: 43.5, west: -3.2, east: -2.4 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Provincial Council of Biscay, from Open Data Euskadi",
      link: "https://opendata.euskadi.eus/catalogo/-/camaras-de-trafico-de-las-administraciones-publicas-de-euskadi/",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://www.bizkaimove.eus/camaras/cam${id}.jpg`,
      isImageOnly: true,
      // A black picture.
      cardWidth: 350,
    }),
  },
  catalonia: {
    loadRows: () => import("./catalonia.json"),
    box: { south: 41.2, north: 41.7, west: 0.4, east: 2.4 },
    getZone: () => "Europe/Madrid",
    // The words that the licence asks for. It also asks for the time of the picture, and forbids a change: it stands in the picture, so
    // the picture shows whole.
    source: {
      name: "Generalitat de Catalunya. Departament d'Interior i Seguretat Pública",
      link: "https://analisi.transparenciacatalunya.cat/d/3tzz-6b9y",
      license: "Open licence of Catalonia",
      licenseLink:
        "https://web.gencat.cat/ca/generalitat/dades-indicadors/dades-obertes/llicencies",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://mct.gencat.cat/mct2bo/RenderService?sctidcam=${id}.gif`,
      isWhole: true,
      isImageOnly: true,
      cardWidth: 275,
    }),
  },
  lyon: {
    loadRows: () => import("./lyon.json"),
    box: { south: 45.7, north: 45.8, west: 4.7, east: 5 },
    getZone: () => "Europe/Paris",
    source: {
      name: "Métropole de Lyon, Criter",
      link: "https://www.data.gouv.fr/datasets/cameras-web-criter-de-la-metropole-de-lyon",
      license: "Licence Ouverte 2.0",
      licenseLink: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://download.data.grandlyon.com/files/rdata/pvo_patrimoine_voirie.pvocameracriter/${id}.JPG`,
      isImageOnly: true,
      cardWidth: 300,
    }),
  },
  brenner: {
    loadRows: () => import("./brenner.json"),
    box: { south: 44.6, north: 47.1, west: 10.7, east: 11.6 },
    getZone: () => "Europe/Rome",
    source: {
      name: "Autostrada del Brennero, from the Open Data Hub",
      link: "https://opendatahub.com/",
      license: "CC0",
      licenseLink: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://www.autobrennero.it/WebCamImg/${id}.jpg`,
      isImageOnly: true,
    }),
  },
  vigo: {
    loadRows: () => import("./vigo.json"),
    box: { south: 42.1, north: 42.3, west: -8.8, east: -8.6 },
    getZone: () => "Europe/Madrid",
    // The words that the city asks for. It forbids a change, so the picture shows whole, with its time.
    source: {
      name: "Fuente de los datos: Ayuntamiento de Vigo",
      link: "https://datos2.vigo.org",
      license: "ODC-By 1.0",
      licenseLink: "https://opendatacommons.org/licenses/by/1-0/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://camaras.vigo.org/webcam/camv2.php?id=${id}`,
      isWhole: true,
      isImageOnly: true,
      cardWidth: 352,
    }),
  },
  vitoria: {
    loadRows: () => import("./vitoria.json"),
    box: { south: 42.8, north: 42.9, west: -2.8, east: -2.6 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Ayuntamiento de Vitoria-Gasteiz",
      link: "https://www.vitoria-gasteiz.org/j34-01w/catalogo/portada?idioma=es",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://www.vitoria-gasteiz.org/c11-01w/cameras?action=get&id=${id}`,
      isImageOnly: true,
    }),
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
  ROAD_COUNTRY_NAMES.filter((country) =>
    [COUNTRIES[country].box].flat().some((box) => getKmTo(box, place) < mostKm),
  );

// "0329002_1" of Norway gives "road-norway-0329002-1", "metro/80tv010hd.jpeg" of Iowa "road-iowa-metro-80tv010hd", and
// "02/T62-9K+020" of Taiwan "road-taiwan-02-t62-9k-020".
function toAddress(country, id) {
  const name = id.toLowerCase().replace(/\.jpe?g$/, "");
  return getStart(country) + name.replace(/[^a-z0-9]/g, "-");
}

// The parts of a camera that say where its picture and its video are, from its row in the list.
export const getRoadPictures = (country, [id, , , , , video]) =>
  COUNTRIES[country].getPictures(id, video);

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
    zone: getZone({ latitude, longitude }, video),
    source,
    ...getPictures(id, video),
  }));
}
