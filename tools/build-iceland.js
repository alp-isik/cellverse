// Makes src/cameras/iceland/stations.json, once: the road cameras of Iceland, from the Icelandic Road and Coastal Administration
// (CC BY 4.0). The whole list is one answer. One camera for each place, and only the view worth seeing.
//
//   node tools/build-iceland.js
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { GOOD_VIEWS } from "../src/cameras/iceland/good-views.js";
import { giveAddresses, keepOneForEachPlace, toRows } from "./stations.js";

const LIST = "https://gagnaveita.vegagerdin.is/api/vefmyndavelar2014_1";
const OUT = new URL("../src/cameras/iceland/stations.json", import.meta.url);
// Left out after a look at each picture: junctions and motorways of the Reykjavik area, mouths of tunnels, and cameras that only
// sent a white card or a covered lens in December 2026.
const LEFT_OUT = new Set(
  `bustadabru nonskard kringlan artunsbrekka engidalur kauptun vikurvegur leirvogstungumelar rosaselstorg raudimelur hafnarnes
  landvegamot skeidavegamot hedinsfjardargong bolungarvikurgong almannaskard faskrudsfjgong nordfjardargong strakagong mulagong
  bb-gong arnarnesvegur vatnsfjardarhals myvatnsoraefi teygingarlaekur threngslavegamot`.split(
    /\s+/,
  ),
);
// Better than the first view of its place.
const BETTER_VIEWS =
  `arnarneshaed_3 biskupshals_1 blonduos_4 braedratunguvegur_3 festarfjall_4 gemlufallsheidi_3 hellisbru_2 hofaskard_3
  kaldakinn_3 kambar_3 refasveit_4 reykjanesviti_2 siglufjardarvegur_3 skogey_3 stafa_3 svinavatn_4 thyrill_3 varmahlid_2
  vididalur_3 middegishaed_3 steinar_3`.split(/\s+/);
const WANTED = new Set([...GOOD_VIEWS.map(({ view }) => view), ...BETTER_VIEWS]);
const ALL_GOOD = new Set(GOOD_VIEWS.map(({ view }) => view));

const DIRECTIONS = [
  [/n[oó]r[ðd]austur/i, "northeast"],
  [/n[oó]r[ðd]vestur/i, "northwest"],
  [/su[ðd]austur/i, "southeast"],
  [/su[ðd]vestur/i, "southwest"],
  [/nor[ðd]ur/i, "north"],
  [/su[ðd]ur/i, "south"],
  [/austur/i, "east"],
  [/vestur/i, "west"],
];

const getView = ({ Slod }) => Slod.split("/").at(-1).replace(".jpg", "");
const getPlace = (camera) => getView(camera).replace(/_\d+$/, "");
const isOfTheGround = ({ Skyring }) => Skyring.includes("niður");

// "Hellisheiði séð til vesturs" gives "west". The name can hold a direction too, so only the words after it count.
function getDirection({ Myndavel, Skyring }) {
  const words = Skyring.replace(Myndavel, "");
  return DIRECTIONS.find(([pattern]) => pattern.test(words))?.[1] ?? "";
}

// "Dýrafjarðargöng norður" and "Klettsháls - brekka" give the name alone.
const getName = ({ Myndavel }) =>
  Myndavel.replace(/ - .*| (norður|suður|austur|vestur)$|,.*| \(.*| við .*/, "").trim();

function toStation(camera) {
  return {
    name: getName(camera),
    road: camera.NrVegur === null ? "" : camera.NrVegur,
    to: getDirection(camera),
    latitude: Number(camera.Breidd.toFixed(4)),
    longitude: Number(camera.Lengd.toFixed(4)),
    view: getView(camera),
  };
}

const response = await fetch(LIST);
if (!response.ok) {
  throw new Error(`${LIST} answered ${response.status}`);
}
const views = (await response.json()).filter(
  (camera) => !isOfTheGround(camera) && !LEFT_OUT.has(getPlace(camera)),
);
// Both stand in the mouth of a tunnel.
const LEFT_OUT_VIEWS = new Set(["vadlaheidargong_3", "dyrafjardargong_1"]);
const isWanted = (camera) => WANTED.has(getView(camera));
const byPlace = Map.groupBy(views, ({ Breidd, Lengd }) => `${Breidd} ${Lengd}`);
const chosen = [...byPlace.values()]
  .map((group) => group.find(isWanted) ?? group[0])
  .filter((camera) => !LEFT_OUT_VIEWS.has(getView(camera)));
const stations = giveAddresses(
  keepOneForEachPlace(chosen.map(toStation), ({ view }) => ALL_GOOD.has(view)),
  ({ name }) => name,
);
await fs.writeFile(OUT, toRows(stations));
console.log(`Wrote ${stations.length} of ${byPlace.size} places to ${fileURLToPath(OUT)}`);
const missing = [...WANTED].filter((view) => !stations.some((station) => station.view === view));
console.log("Wanted, and not in the list:", missing.join(" ") || "none");
