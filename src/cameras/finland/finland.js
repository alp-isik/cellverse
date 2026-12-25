// The road cameras of Finland, from Fintraffic / digitraffic.fi (no key). What each part of a camera means stands in ../cameras.js.
import { GOOD_VIEWS } from "./good-views.js";
import stations from "./stations.json";

const PICTURES = "https://weathercam.digitraffic.fi";
const SOURCE = {
  name: "Fintraffic / digitraffic.fi",
  link: "https://www.digitraffic.fi/en/",
  license: "CC BY 4.0",
  licenseLink: "https://creativecommons.org/licenses/by/4.0/",
};
// The camera writes the name of its road into the top of the picture, some on a black bar.
const CROP = { top: 6 };
const MIDDLE = 0.5;

// The number of a view is the number of its station with 2 more digits.
const getStationNumber = (view) => view.slice(0, -2);
const goodByStation = new Map(GOOD_VIEWS.map((good) => [getStationNumber(good.view), good]));

function toCamera({ id, town, spot, road, latitude, longitude, view: firstView }) {
  const good = goodByStation.get(getStationNumber(firstView));
  const picture = `${PICTURES}/${good?.view ?? firstView}.jpg`;
  return {
    id,
    name: town,
    spot: spot === "" ? `Road ${road}` : `${spot}, road ${road}`,
    latitude,
    longitude,
    zone: "Europe/Helsinki",
    smallPicture: `${picture}?thumbnail=true`,
    fullPicture: picture,
    source: SOURCE,
    crop: CROP,
    focus: good?.focus ?? MIDDLE,
    isGood: good !== undefined,
    isGoodAtNight: good?.isGoodAtNight ?? false,
  };
}

export const CAMERAS_OF_FINLAND = stations.map(toCamera);
