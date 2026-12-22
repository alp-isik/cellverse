// Who rests for now: people and animals that a view can draw, but that do not look and move like real ones yet. An empty
// view is a calm picture, and a sticker spoils it. Take a name out, and it comes back in that view alone. ?life=all in the
// address shows everybody, to look at them.

const RESTING = {
  lake: ["people"],
  fjord: ["hikers", "eagle", "whale"],
  forest: ["people", "deer", "fox", "squirrel", "wren"],
  beach: ["people", "villageDog", "surfer"],
  harbour: ["people"],
  valley: ["cows", "ibex", "marmot", "people", "skiers", "paraglider", "eagle"],
  savanna: [
    ...["browsers", "elephants", "guineafowl", "resting", "hornbill"],
    ...["bicycle", "motorbike", "pupils", "herd", "giraffe"],
  ],
  rice: ["buffalo", "ducks", "egrets", "people", "planting", "farmer", "ways"],
  hills: ["people", "tractor", "stork", "hoopoe", "tortoise"],
  rainforest: ["people", "climbers", "hanging", "flyers", "eagle"],
  desert: [
    ...["donkey", "gardener", "children", "climber", "sandboard", "caravan", "picnic", "walkers"],
    ...["doves", "lizard", "truck", "basket", "sandgrouse", "nightAnimal", "dayAnimal"],
  ],
  steppe: ["people", "horse", "storks", "magpie", "groundSquirrels", "lark", "fox"],
  highland: [
    ...["shoreBirds", "wild", "herd", "herder", "lookout"],
    ...["hiker", "motorbike", "cyclist", "girl", "truck", "geese"],
  ],
  tundra: [
    ...["woman", "fisher", "boy", "snowmobile", "sled", "scientist", "vehicle", "whale", "orcas"],
    ...["fox", "bear", "geese", "muskOxen", "reindeer", "terns", "walruses", "adelies", "emperors"],
    ...["skuas", "seals"],
  ],
};

// Gives shows(name) for a view: false for who rests.
export function makeShows(viewId, isEverybodyOut) {
  const resting = new Set(isEverybodyOut ? [] : RESTING[viewId]);
  return (name) => !resting.has(name);
}
