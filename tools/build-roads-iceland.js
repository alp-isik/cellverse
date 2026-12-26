// Makes src/cameras/roads/iceland.json: the views of each road camera of the Icelandic Road and Coastal Administration (CC BY 4.0), for
// who looks up their own town. It asks nobody: load the list first, one time, with the address below. The stations that the app has
// already stay out, and of one station at most two views stay, that look different ways. The list does not tell the age of a picture.
//
//   node tools/build-roads-iceland.js <list.json>
//
// https://gagnaveita.vegagerdin.is/api/vefmyndavelar2014_1
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_ICELAND } from "../src/cameras/world/iceland.js";
import { nameTown, pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/iceland.json", import.meta.url);

// "Hellisheiði séð niður á veg" is the asphalt from above.
const DOWN = /niður/;
// "Hellisheiði séð til vesturs" looks west.
const WAYS = [
  [/norðaust/i, "northeast"],
  [/norðvest/i, "northwest"],
  [/suðaust/i, "southeast"],
  [/suðvest/i, "southwest"],
  [/(til|í|-|) (norður|nordur)/i, "north"],
  [/(til|í|-|) (suður|sudur)/i, "south"],
  [/(til|í|-|) aust/i, "east"],
  [/(til|í|-|) vest/i, "west"],
];
// The names that the list has shortened, or that say on which side of a tunnel ("göng") the camera stands.
const NAMES = {
  "BB-göng_BR": "Breiðadalur tunnel",
  "BB-göng_TU": "Tungudalur tunnel",
  "BB-göng_BO": "Botnsdalur tunnel",
  "Kringlan-Kringlumbr": "Kringlan",
  "Kringlan-Miklabraut": "Kringlan",
  "Markarfljót (Bakkafjöruvegamót)": "Markarfljót",
  "Siglufjarðarvegur við Herkonugil": "Herkonugil",
  "Ólafsfjarðarvegur við Sauðanes": "Sauðanes",
  Vikurvegur: "Víkurvegur",
  "Þverárfjall á Laxárdalsheiði": "Laxárdalsheiði",
};

function nameSpot(station) {
  const name = NAMES[station] ?? station.split(/ ?- (?=[a-zö])|-(?=norður|suður)/)[0];
  return name
    .replace(/göng (við|í) .*$/, "göng")
    .replace(/ \S+megin$| (norður|suður|vestur|austur|brekka|neðst)$/, "")
    .replace(/(\S+)göng$/, "$1göng tunnel");
}

const readId = (address) => address.split("/").at(-1).replace(".jpg", "");

// The views that say where they look come first. The one that has only the name of its station looks down at the road, as a rule.
function sortViews(views) {
  const isNamed = ({ Myndavel, Skyring }) => Skyring.trim() !== Myndavel;
  return views
    .filter(({ Skyring }) => !DOWN.test(Skyring))
    .toSorted((a, b) => isNamed(b) - isNamed(a));
}

function toView({ Myndavel, NrVegur, Skyring, Slod, Breidd, Lengd }) {
  const [latitude, longitude] = [Breidd, Lengd].map((degrees) => Number(degrees.toFixed(4)));
  const place = nameSpot(Myndavel);
  const town = nameTown({ latitude, longitude }) ?? place;
  const way = WAYS.find(([words]) => words.test(Skyring))?.[1] ?? null;
  const road = [NrVegur && `road ${NrVegur.trim()}`, way && `looking ${way}`]
    .filter(Boolean)
    .join(" ");
  const spot = town === place ? road : [place, road].filter(Boolean).join(", ");
  return { row: [readId(Slod), town, spot, latitude, longitude], way };
}

const list = JSON.parse(await fs.readFile(process.argv[2], "utf8"));
const stations = [...Map.groupBy(list, ({ Maelist_nr }) => Maelist_nr).values()];
const views = stations.flatMap(sortViews).map(toView);
const kept = await pickRows(OUT, views, CAMERAS_OF_ICELAND);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${list.length} views to ${fileURLToPath(OUT)}`);
