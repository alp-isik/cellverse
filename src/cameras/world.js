// The cameras around the world, each one chosen by hand. What each part of a camera means stands in ./cameras.js.
const PUBLIC_DOMAIN = {
  license: "public domain",
  licenseLink: "https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits",
};
const CC_BY = {
  license: "CC BY 4.0",
  licenseLink: "https://creativecommons.org/licenses/by/4.0/",
};

const HAWAII = {
  name: "U.S. Geological Survey",
  link: "https://www.usgs.gov/observatories/hvo",
  ...PUBLIC_DOMAIN,
};
const YELLOWSTONE = { ...HAWAII, link: "https://www.usgs.gov/observatories/yvo" };
const ALASKA = {
  name: "Alaska Volcano Observatory / U.S. Geological Survey",
  link: "https://avo.alaska.edu/",
  license: "public domain",
  licenseLink: "https://avo.alaska.edu/image/",
};
const POLAR_INSTITUTE = {
  name: "Norwegian Polar Institute",
  link: "https://doi.org/10.21334/npolar.2013.9fd6dae0",
  license: "CC0",
  licenseLink: "https://creativecommons.org/publicdomain/zero/1.0/",
};
const CATALAN_RAILWAYS = {
  name: "Ferrocarrils de la Generalitat de Catalunya",
  link: "https://dadesobertes.fgc.cat/explore/dataset/webcams-actives-tim/",
  ...CC_BY,
};
const ESO = { name: "ESO", link: "https://www.eso.org/public/outreach/webcams/", ...CC_BY };
const GEONET = {
  name: "GeoNet, © Institute of Geological and Nuclear Sciences",
  link: "https://www.geonet.org.nz/",
  license: "CC BY 3.0 NZ",
  licenseLink: "https://creativecommons.org/licenses/by/3.0/nz/",
};
const GERMAN_WEATHER = { name: "Deutscher Wetterdienst", link: "https://www.dwd.de/", ...CC_BY };
const ICELANDIC_ROADS = {
  name: "Icelandic Road and Coastal Administration (IRCA), road cameras",
  link: "https://www.vegagerdin.is/",
  ...CC_BY,
};

// The volcano cameras of the U.S. Geological Survey, each in three sizes.
function getVolcanoPictures(camera) {
  const folder = `https://volcview.wr.usgs.gov/ashcam-api/images/webcams/${camera}`;
  return { smallPicture: `${folder}/current-medium.jpg`, fullPicture: `${folder}/current.jpg` };
}

export const CAMERAS_OF_THE_WORLD = [
  {
    id: "kilauea",
    before: "at",
    name: "Kilauea",
    spot: "Hawaii, camera V1",
    latitude: 19.41,
    longitude: -155.29,
    zone: "Pacific/Honolulu",
    ...getVolcanoPictures("kilauea-v1-cam"),
    source: HAWAII,
    crop: { top: 4.5, bottom: 5.5 },
    focus: 0.6,
    isGood: true,
    // The lava lights the night.
    isGoodAtNight: true,
  },
  {
    id: "kilauea-rim",
    before: "at",
    name: "Kilauea",
    spot: "Hawaii, camera KW",
    latitude: 19.421,
    longitude: -155.287,
    zone: "Pacific/Honolulu",
    ...getVolcanoPictures("kilauea-kw-cam"),
    source: HAWAII,
    crop: { top: 4.5, bottom: 5.5 },
    focus: 0.7,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "shishaldin",
    before: "at",
    name: "Shishaldin",
    spot: "A volcano in the Aleutian Islands, Alaska",
    latitude: 54.6446,
    longitude: -163.7429,
    zone: "America/Anchorage",
    ...getVolcanoPictures("shishaldin_brpk"),
    source: ALASKA,
    crop: { top: 3 },
    focus: 0.6,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "redoubt",
    before: "at",
    name: "Mount Redoubt",
    spot: "A volcano in Alaska",
    latitude: 60.5905,
    longitude: -152.8058,
    zone: "America/Anchorage",
    ...getVolcanoPictures("redoubt"),
    source: ALASKA,
    crop: { top: 3.2 },
    focus: 0.6,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "yellowstone-lake",
    before: "at",
    name: "Yellowstone Lake",
    spot: "Wyoming, United States",
    latitude: 44.5654,
    longitude: -110.3999,
    zone: "America/Denver",
    ...getVolcanoPictures("ys-lake"),
    source: YELLOWSTONE,
    crop: { bottom: 9.5 },
    focus: 0.5,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "ny-alesund",
    name: "Ny-Ålesund",
    spot: "Svalbard, from the Zeppelin mountain",
    latitude: 78.907,
    longitude: 11.889,
    zone: "Arctic/Longyearbyen",
    smallPicture: null,
    fullPicture:
      "https://next.api.npolar.no/dataset/9fd6dae0-863b-11e2-8036-005056ad0004/attachment/_blob?take=1&order=created:desc",
    isImageOnly: true,
    source: POLAR_INSTITUTE,
    crop: { top: 1.3 },
    focus: 0.45,
    isGood: true,
    // The lights of the village. In winter it is dark all day.
    isGoodAtNight: true,
  },
  {
    id: "vall-de-nuria",
    name: "Vall de Núria",
    spot: "The Pyrenees, Catalonia",
    latitude: 42.3952,
    longitude: 2.1526,
    zone: "Europe/Madrid",
    smallPicture: null,
    fullPicture: "https://media.turismefgc.cat/valldenuria/nuriabarques.jpg",
    isImageOnly: true,
    source: CATALAN_RAILWAYS,
    crop: { top: 2.7 },
    focus: 0.35,
    isGood: true,
    isGoodAtNight: true,
  },
  {
    id: "paranal",
    before: "at",
    name: "Paranal",
    spot: "The Very Large Telescope in the Atacama Desert, Chile",
    latitude: -24.6275,
    longitude: -70.4044,
    zone: "America/Santiago",
    smallPicture: null,
    fullPicture: "https://www.eso.org/public/archives/static/pano/latest/pano_PV_960x.jpg",
    source: ESO,
    focus: 0.5,
    isGood: true,
    isGoodAtNight: true,
  },
  {
    id: "raoul-island",
    before: "on",
    name: "Raoul Island",
    spot: "A volcano in the Kermadec Islands, New Zealand",
    latitude: -29.27,
    longitude: -177.92,
    zone: "Pacific/Auckland",
    smallPicture: null,
    fullPicture: "https://images.geonet.org.nz/volcano/cameras/latest/raoulisland.jpg",
    isImageOnly: true,
    source: GEONET,
    crop: { bottom: 7 },
    focus: 0.35,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "warnemunde",
    name: "Warnemünde",
    spot: "The coast of the Baltic Sea, Germany",
    latitude: 54.18,
    longitude: 12.08,
    zone: "Europe/Berlin",
    smallPicture:
      "https://opendata.dwd.de/weather/webcam/Warnemuende-NW/Warnemuende-NW_latest_400.jpg",
    fullPicture:
      "https://opendata.dwd.de/weather/webcam/Warnemuende-NW/Warnemuende-NW_latest_1920.jpg",
    isImageOnly: true,
    source: GERMAN_WEATHER,
    crop: { top: 5.2, right: 5, bottom: 1.8 },
    focus: 0.35,
    isGood: true,
    isGoodAtNight: true,
  },
  {
    id: "reynisfjall",
    before: "at",
    name: "Reynisfjall",
    spot: "A mountain by the village of Vík, Iceland",
    latitude: 63.4543,
    longitude: -19.056,
    zone: "Atlantic/Reykjavik",
    smallPicture: null,
    fullPicture: "https://www.vegagerdin.is/vgdata/vefmyndavelar/reynisfjall_1.jpg",
    isImageOnly: true,
    source: ICELANDIC_ROADS,
    // Two black bars with text.
    crop: { top: 6, bottom: 6 },
    focus: 0.5,
    isGood: true,
    isGoodAtNight: false,
  },
];
