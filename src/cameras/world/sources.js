// Who gives the pictures of the chosen cameras, with their license, and the web addresses of sources with several cameras.
const PUBLIC_DOMAIN = {
  license: "public domain",
  licenseLink: "https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits",
};
const CC_BY = {
  license: "CC BY 4.0",
  licenseLink: "https://creativecommons.org/licenses/by/4.0/",
};

export const HAWAII = {
  name: "U.S. Geological Survey",
  link: "https://www.usgs.gov/observatories/hvo",
  ...PUBLIC_DOMAIN,
};
export const YELLOWSTONE = { ...HAWAII, link: "https://www.usgs.gov/observatories/yvo" };
export const RIVERS = { ...HAWAII, link: "https://apps.usgs.gov/hivis/" };
export const ALASKA = {
  name: "Alaska Volcano Observatory / U.S. Geological Survey",
  link: "https://avo.alaska.edu/",
  license: "public domain",
  licenseLink: "https://avo.alaska.edu/image/",
};
export const POLAR_INSTITUTE = {
  name: "Norwegian Polar Institute",
  link: "https://doi.org/10.21334/npolar.2013.9fd6dae0",
  license: "CC0",
  licenseLink: "https://creativecommons.org/publicdomain/zero/1.0/",
};
export const CATALAN_RAILWAYS = {
  name: "Ferrocarrils de la Generalitat de Catalunya",
  link: "https://dadesobertes.fgc.cat/explore/dataset/webcams-actives-tim/",
  ...CC_BY,
};
export const ESO = { name: "ESO", link: "https://www.eso.org/public/outreach/webcams/", ...CC_BY };
export const GEONET = {
  name: "GeoNet, © Institute of Geological and Nuclear Sciences",
  link: "https://www.geonet.org.nz/",
  license: "CC BY 3.0 NZ",
  licenseLink: "https://creativecommons.org/licenses/by/3.0/nz/",
};
export const GERMAN_WEATHER = {
  name: "Deutscher Wetterdienst",
  link: "https://www.dwd.de/",
  ...CC_BY,
};
export const ICELANDIC_ROADS = {
  name: "Icelandic Road and Coastal Administration (IRCA), road cameras",
  link: "https://www.vegagerdin.is/",
  ...CC_BY,
};
export const AUSTIN = {
  name: "City of Austin, Texas",
  link: "https://data.austintexas.gov/d/b4k4-adkb",
  license: "public domain",
  licenseLink: "https://data.austintexas.gov/stories/s/ranj-cccq",
};
export const DRIVE_BC = {
  name: "DriveBC, Province of British Columbia. Contains information licensed under the Open Government Licence – British Columbia",
  link: "https://www.drivebc.ca/",
  license: "OGL BC",
  licenseLink:
    "https://www2.gov.bc.ca/gov/content/data/policy-standards/data-policies/open-data/open-government-licence-bc",
};
export const GALICIAN_WEATHER = {
  name: "MeteoGalicia, Xunta de Galicia",
  link: "https://abertos.xunta.gal/catalogo/medio-abiente/-/dataset/0385/json-camaras-meteogalicia",
  license: "CC BY-SA 4.0",
  licenseLink: "https://creativecommons.org/licenses/by-sa/4.0/",
};
export const FOTO_WEBCAM = {
  name: "www.foto-webcam.eu",
  link: "https://www.foto-webcam.eu/",
  license: "free to show with a link",
  licenseLink: "https://www.foto-webcam.eu/page/webcam-infos.html",
};
export const SLOVENIAN_WEATHER = {
  name: "Slovene Public Information, EARS - meteo.si",
  link: "https://meteo.arso.gov.si/",
  license: "free reuse with credit",
  licenseLink: "https://meteo.arso.gov.si/uploads/meteo/help/en/notice.html",
};

// The plants and seasons of the world: science stations send their pictures to this network.
export const PHENOCAM = { name: "PhenoCam Network", link: "https://phenocam.nau.edu/", ...CC_BY };
export const NOIRLAB = {
  name: "CTIO/NOIRLab/NSF/AURA",
  link: "https://noirlab.edu/science/observing-noirlab/weather-webcams",
  ...CC_BY,
};
export const NOAA = {
  name: "NOAA Global Monitoring Laboratory",
  link: "https://gml.noaa.gov/obop/spo/livecamera.html",
  license: "public domain",
  licenseLink: "https://gml.noaa.gov/about/disclaimer.html",
};
export const SPANISH_WEATHER = {
  name: "© AEMET",
  link: "https://izana.aemet.es/webcams/",
  license: "free reuse with credit",
  licenseLink: "https://www.aemet.es/es/nota_legal",
};

export const COAST_GUARD = {
  name: "Japan Coast Guard",
  link: "https://www6.kaiho.mlit.go.jp/livecamera.html",
  license: "PDL 1.0",
  licenseLink: "https://www.digital.go.jp/en/resources/open_data/public_data_license_v1.0",
};

// The volcano cameras of the U.S. Geological Survey, each in three sizes.
export function getVolcanoPictures(camera) {
  const folder = `https://volcview.wr.usgs.gov/ashcam-api/images/webcams/${camera}`;
  return { smallPicture: `${folder}/current-medium.jpg`, fullPicture: `${folder}/current.jpg` };
}

// The latest picture of a station of PhenoCam. It comes by day only, so in the dark it shows the evening before.
export function getPhenoCamPictures(station) {
  return {
    smallPicture: null,
    fullPicture: `https://phenocam.nau.edu/data/latest/${station}.jpg`,
    isImageOnly: true,
  };
}

// The lighthouses of Japan, a new picture every 10 minutes. Visitors of the source can turn some of these cameras.
export function getCoastGuardPictures(camera) {
  return {
    smallPicture: null,
    fullPicture: `https://camera.mics.kaiho.mlit.go.jp/thumbnail/${camera}.jpg`,
    isImageOnly: true,
  };
}

export function getGermanWeatherPictures(camera) {
  const start = `https://opendata.dwd.de/weather/webcam/${camera}/${camera}_latest`;
  return { smallPicture: `${start}_400.jpg`, fullPicture: `${start}_1920.jpg`, isImageOnly: true };
}

// Along the bottom stand the time and the name of the crossing, as large white letters. A camera that is down sends a card.
export const getAustinPictures = (id) => ({
  crop: { bottom: 8 },
  smallPicture: null,
  fullPicture: `https://cctv.austinmobility.io/image/${id}.jpg`,
  isImageOnly: true,
  cardWidth: 320,
});

// id: the number of the camera, such as "1168".
export const getDriveBcPictures = (id) => ({
  smallPicture: null,
  fullPicture: `https://www.drivebc.ca/images/${id}.jpg`,
  timeHeader: "expires",
  isBlackWhenDown: true,
});

// view: the name of the camera and its direction, such as "reynisfjall_1".
export const getIcelandicPictures = (view) => ({
  smallPicture: null,
  fullPicture: `https://www.vegagerdin.is/vgdata/vefmyndavelar/${view}.jpg`,
  isImageOnly: true,
  // Two black bars with text.
  crop: { top: 6, bottom: 6 },
});
