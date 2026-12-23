// Who rests: the views are quiet places with no people, no big animals and nothing that can run into another thing. A view can still draw the ones here, but they do not
// look and move like real ones yet. Take a name out, and it comes back in that view alone. ?life=all in the
// address shows everybody, to look at them. The shared art of the people loads only when one of them shows.

import { getTestValue } from "../core/test-values.js";

const RESTING = {
  lake: ["people", "ducks", "flock", "squirrel", "frog"],
  fjord: ["hikers", "eagle", "whale"],
  forest: ["people", "deer", "fox", "squirrel", "wren", "owlFlight"],
  beach: ["people", "villageDog", "surfer", "pipers"],
  harbour: ["people", "cat", "crane"],
  valley: ["cows", "ibex", "marmot", "people", "skiers", "paraglider", "eagle"],
  savanna: [
    ...["browsers", "elephants", "guineafowl", "resting", "hornbill"],
    ...["grazers", "vultures", "bicycle", "motorbike", "pupils", "herd", "giraffe"],
  ],
  rice: ["buffalo", "ducks", "egrets", "people", "planting", "farmer", "ways"],
  hills: [
    ...[
      "people",
      "sheep",
      "goat",
      "cat",
      "villageDog",
      "tractor",
      "stork",
      "storks",
      "swallows",
      "hoopoe",
      "tortoise",
    ],
  ],
  rainforest: ["people", "canoe", "climbers", "hanging", "flyers", "eagle"],
  desert: [
    ...["donkey", "gardener", "children", "climber", "sandboard", "caravan", "picnic", "walkers"],
    ...[
      "storks",
      "swallows",
      "doves",
      "lizard",
      "truck",
      "basket",
      "sandgrouse",
      "nightAnimal",
      "dayAnimal",
    ],
  ],
  steppe: [
    "people",
    "fieldWork",
    "sheep",
    "kangal",
    "minibus",
    "buzzard",
    "swallows",
    "horse",
    "storks",
    "magpie",
    "groundSquirrels",
    "lark",
    "fox",
  ],
  highland: [
    ...["soarer", "shoreBirds", "wild", "herd", "herder", "lookout"],
    ...["hiker", "motorbike", "cyclist", "girl", "truck", "geese"],
  ],
  tundra: [
    ...["woman", "fisher", "boy", "snowmobile", "sled", "scientist", "vehicle", "whale", "orcas"],
    ...[
      "plane",
      "fox",
      "bear",
      "geese",
      "muskOxen",
      "reindeer",
      "terns",
      "walruses",
      "adelies",
      "emperors",
    ],
    ...["skuas", "seals"],
  ],
  // The buses, cabs and cars on the bridge pass through each other.
  thames: ["traffic"],
};

// Gives shows(name) for a view: false for who rests.
export function makeShows(viewId, isAll = getTestValue("life") === "all") {
  const resting = new Set(isAll ? [] : RESTING[viewId]);
  return (name) => !resting.has(name);
}
