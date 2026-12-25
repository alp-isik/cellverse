// The cameras of the U.S. Geological Survey, the national parks and PhenoCam in the Americas, each one picked by eye. What each part
// of a camera means stands in ../cameras.js, and tools/build-america.js makes the list.
import { ALASKA, HAWAII, PHENOCAM } from "../world/sources.js";
import cameras from "./cameras.json";
import { getAmericanPictures } from "./pictures.js";

const RIVERS = { ...HAWAII, link: "https://apps.usgs.gov/hivis/" };
const CASCADES = { ...HAWAII, link: "https://www.usgs.gov/observatories/cvo" };
const PARKS = {
  name: "National Park Service",
  link: "https://www.nps.gov/",
  license: "public domain",
  licenseLink: "https://home.nps.gov/aboutus/disclaimer.htm",
};
const MIDDLE = 0.5;
// South of this Alaska ends, and south of the next one the Cascade Range.
const ALASKA_FROM = 51;
const CASCADES_FROM = 40;

function getVolcanoSource(latitude) {
  if (latitude > ALASKA_FROM) {
    return ALASKA;
  }
  return latitude > CASCADES_FROM ? CASCADES : HAWAII;
}

function getSource({ source, latitude, isOfParks }) {
  if (isOfParks) {
    return PARKS;
  }
  const others = { rivers: RIVERS, nature: PHENOCAM, parks: PARKS };
  return others[source] ?? getVolcanoSource(latitude);
}

function toCamera(camera) {
  const { id, before, name, spot, latitude, longitude, zone, crop, focus, isGood } = camera;
  return {
    id,
    before,
    name,
    spot,
    latitude,
    longitude,
    zone,
    ...getAmericanPictures(camera),
    source: getSource(camera),
    crop,
    focus: focus ?? MIDDLE,
    isGood,
    isGoodAtNight: false,
  };
}

export const CAMERAS_OF_AMERICA = cameras.map(toCamera);
