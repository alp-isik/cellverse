// The road cameras of Iceland, from the Icelandic Road and Coastal Administration (no key). What each part of a camera means stands
// in ../cameras.js.
import { GOOD_VIEWS } from "./good-views.js";
import stations from "./stations.json";

const PICTURES = "https://www.vegagerdin.is/vgdata/vefmyndavelar";
const SOURCE = {
  name: "Icelandic Road and Coastal Administration (IRCA), road cameras",
  link: "https://www.vegagerdin.is/",
  license: "CC BY 4.0",
  licenseLink: "https://creativecommons.org/licenses/by/4.0/",
};
// Two black bars with text.
const CROP = { top: 6, bottom: 6 };
const goodByView = new Map(GOOD_VIEWS.map((good) => [good.view, good]));

function toCamera({ id, name, road, to, latitude, longitude, view }) {
  const good = goodByView.get(view);
  const words =
    good?.spot ?? [road && `Road ${road}`, to && `to the ${to}`].filter(Boolean).join(", ");
  return {
    id,
    before: "at",
    name,
    spot: `${words}, Iceland`,
    latitude,
    longitude,
    zone: "Atlantic/Reykjavik",
    smallPicture: null,
    fullPicture: `${PICTURES}/${view}.jpg`,
    isImageOnly: true,
    source: SOURCE,
    crop: CROP,
    focus: good?.focus ?? 0.5,
    isGood: good !== undefined,
    isGoodAtNight: good?.isGoodAtNight ?? false,
  };
}

export const CAMERAS_OF_ICELAND = stations.map(toCamera);
