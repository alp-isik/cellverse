// The road cameras of Finland, from Fintraffic / digitraffic.fi (no key): only the beautiful views, picked by eye in
// tools/finland-views.txt. What each part of a camera means stands in ../cameras.js.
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

function toCamera({ id, town, spot, road, latitude, longitude, view, focus, isGoodAtNight }) {
  const picture = `${PICTURES}/${view}.jpg`;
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
    focus,
    isGood: true,
    isGoodAtNight,
  };
}

export const CAMERAS_OF_FINLAND = stations.map(toCamera);
