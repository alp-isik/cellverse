// src/cameras/roads/austin.json: road cameras of the City of Austin, Texas (public domain), for who looks up their own town. Of 1,011
// cameras 826 are on, and a third of those send a card with "Image Unavailable".
//
// list.json: https://data.austintexas.gov/resource/b4k4-adkb.json?$limit=2000
import { bySharp, readList } from "../road-pictures.js";

const CARD_WIDTH = 320;
// A pole, a sign or a tree right in front, only the ground or the sky, a lens that sees nothing but a blur, or the same
// view a second time (761).
const BAD_VIEWS =
  `1353 1360 1391 1429 1451 1466 1471 1485 1487 1521 1540 170 181 207 220 233 250 32 339 345 368 410 478 512 513 514 525 526
  535 541 569 599 713 803 953 1490 1510 286 433 48 97 1316 660 1310
  1018 1315 1395 1410 1465 1527 148 151 167 424 523 584 71
  1088 1446 1449 1452 1489 1500 1508 1520 156 22 24 341 342 347 369 409 437 443 491 588 676 687 743 759 761 787 846 88 89`.split(
    /\s+/,
  );

// The words that are not written like a name.
const WORDS = { ih: "I", fm: "FM", us: "US", sh: "Hwy", of: "of", the: "the", mopac: "MoPac" };
const toTitle = (word) => WORDS[word] ?? word.replace(/^[a-z]/, (letter) => letter.toUpperCase());

// " 5TH ST" gives "5th St", "US 183 HWY SVRD" gives "US 183", "IH 35 SVRD" gives "I-35". "SVRD" is the road next to a highway.
function nameStreet(street) {
  return street
    .toLowerCase()
    .replace(/ svrd.*$/, "")
    .replace(/ half st$/, " 1/2 st")
    .replace(/^((?:us|fm) \d+) (?:hwy|rd)$/, "$1")
    .trim()
    .split(/\s+/)
    .map(toTitle)
    .join(" ")
    .replace(/^I (?=\d)/, "I-")
    .replace(/\bMc (?=[A-Z])/, "Mc");
}

function toRow({ camera_id: id, primary_st: street, cross_st: cross, location }) {
  const [longitude, latitude] = location.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const names = [...new Set([street, cross].map((name) => nameStreet(name ?? "")))].filter(Boolean);
  return [id, "Austin", names.join(" at ") || "city camera", latitude, longitude];
}

export default {
  read: (folder) => readList(folder, "list.json"),
  pickCameras: (cameras) => cameras.filter(({ camera_status: status }) => status === "TURNED_ON"),
  getId: ({ camera_id: id }) => id,
  getAddress: ({ screenshot_address: address }) => address,
  isCard: ({ width }) => width === CARD_WIDTH,
  pickViews: (cameras) => cameras.filter(({ camera_id: id }) => !BAD_VIEWS.includes(id)),
  compare: bySharp,
  toRow,
};
