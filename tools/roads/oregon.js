// src/cameras/roads/oregon.json: the road cameras of Oregon (its Department of Transportation lets everybody use them, with credit), for
// who looks up their own town.
//
// list.json: https://tripcheck.com/Scripts/map/data/cctvinventory.js
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const PICTURES = "https://tripcheck.com/RoadCams/cams/";
// The site also shows some cameras of its neighbors, and these have rules of their own.
const OF_OTHERS = /\b(California|Idaho|Washington) (?!County|Co\b)/;
const SOUTH = 41.99;
// "Portland - NE Airport Way at 138th", "Clackamas Co - Stafford at Boeckman Rd".
const WITH_OWNER = /^([A-Z][\w. ]+?) - (.+)$/;
const COUNTY = /\b(Co|Cnty|County)$/;

// "US20 at Santiam Pass" gives "Santiam Pass", for a place that no list of towns holds.
const nameAfter = (spot) => /(?:\bat|@) (.+?)(?: - .+)?$/.exec(spot)?.[1] ?? "Oregon";

function toRow({ filename, title, latitude, longitude }) {
  const place = [latitude, longitude].map((degrees) => Number(degrees.toFixed(4)));
  const whole = title.replace("Portand", "Portland").replace(/\s+/g, " ").trim();
  const [, owner, rest] = WITH_OWNER.exec(whole) ?? [null, null, whole];
  const isTown = owner !== null && !COUNTY.test(owner) && !/\d/.test(owner);
  const spot = isTown || COUNTY.test(owner ?? "") ? rest : whole;
  const town = isTown ? owner : nameTown({ latitude, longitude });
  return [filename, town ?? nameAfter(spot), spot, ...place];
}

export default {
  read: async (folder) =>
    (await readList(folder, "list.json")).features.map(({ attributes }) => attributes),
  pickCameras: (cameras) =>
    cameras.filter(({ title, latitude }) => latitude > SOUTH && !OF_OTHERS.test(title)),
  getId: ({ filename }) => filename,
  getAddress: ({ filename }) => PICTURES + encodeURIComponent(filename),
  // "This image is currently unavailable", in black, blue or red on white.
  isCard: ({ bright }) => bright > 192,
  toRow,
};
