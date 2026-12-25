// The volcano cameras of Japan, from the Japan Meteorological Agency (no key). What each part of a camera means stands in
// ../cameras.js. 15 of the 95 views were chosen by hand: a wall of clouds, a wire or a large text is not in the list.
import views from "./views.json";

const PAGES = "https://www.data.jma.go.jp/vois/data/obs/volcam/volcam.php";
const SOURCE = {
  name: "Japan Meteorological Agency",
  link: "https://www.data.jma.go.jp/vois/data/obs/volcam/volcam.php",
  license: "PDL 1.0",
  licenseLink: "https://www.digital.go.jp/en/resources/open_data/public_data_license_v1.0",
};
// The camera writes its name and the time into the top of the picture.
const CROP = { top: 6 };

function toCamera({ station, ...view }) {
  return {
    ...view,
    before: "at",
    zone: "Asia/Tokyo",
    smallPicture: null,
    fullPicture: `${PAGES}?VC=${station}`,
    isNamedInPage: true,
    source: SOURCE,
    crop: CROP,
    isGood: true,
  };
}

export const CAMERAS_OF_JAPAN = views.map(toCamera);
