// The road cameras of Finland: only the beautiful views, picked by eye in tools/finland-views.txt. What each part of a camera means
// stands in ../cameras.js.
import { FINNISH_ROADS, getFinnishPictures } from "./pictures.js";
import stations from "./stations.json";

function toCamera({ id, town, spot, road, latitude, longitude, view, focus, isGoodAtNight }) {
  return {
    id,
    name: town,
    spot: spot === "" ? `Road ${road}` : `${spot}, road ${road}`,
    latitude,
    longitude,
    zone: "Europe/Helsinki",
    ...getFinnishPictures(view),
    source: FINNISH_ROADS,
    focus,
    isGood: true,
    isGoodAtNight,
  };
}

export const CAMERAS_OF_FINLAND = stations.map(toCamera);
