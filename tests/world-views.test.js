// Which painted view the real places of almanac/cities.js get, against the land that is there.

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import { place } from "../src/place/place.js";
import { CITIES } from "./almanac/cities.js";
import { fetchPageFile } from "./almanac/page-files.js";
import { getSavedWater, getWorldAt, goTo } from "./almanac/world-at.js";

vi.mock("../src/core/grey-png.js", () => ({
  readGreyPngBytes: async (response) => response.bytes,
}));
vi.mock("../src/painted/painted-pictures.js", () => ({
  hasGraphicsCard: () => true,
  isPaintedReady: () => true,
  isPaintedThere: () => true,
  hasPaintedFailed: () => false,
}));
vi.mock("../src/place/osm-water.js", async (importOriginal) => ({
  ...(await importOriginal()),
  getOsmWaterAt: (latitude, longitude) => getSavedWater(latitude, longitude),
}));

const placeBefore = { ...place };

beforeAll(() => vi.stubGlobal("fetch", fetchPageFile));
afterAll(() => {
  vi.unstubAllGlobals();
  Object.assign(place, placeBefore);
  setShownTimeZone(null);
});

// The views of a place over the year.
async function getViews(name) {
  await goTo(name);
  const views = ["01", "04", "07", "10"].map((month) => getWorldAt(`2026-${month}-15T12:00Z`).view);
  return new Set(views);
}

// What a person from there would laugh at: [the wrong view, the places, what is there].
const WRONG = [
  [
    "lake",
    "a lake under snowy mountains with spruces",
    // Hot lands, where no spruce grows and no snow lies.
    [
      "Bengaluru",
      "Delhi",
      "Varanasi",
      "Kolkata",
      "Dhaka",
      "Lahore",
      "Bangkok",
      "Hanoi",
      "Ho Chi Minh City",
      "Angkor",
    ],
    [
      "Hong Kong",
      "Taipei",
      "Guilin",
      "Naha",
      "Brasília",
      "Antananarivo",
      "Johannesburg",
      "Durban",
      "Addis Ababa",
    ],
    [
      "Sanaa",
      "Mexico City",
      "New Orleans",
      "Santa Cruz de Tenerife",
      "Sydney",
      "Cape Town",
      "Kathmandu",
      "Pokhara",
    ],
    // Flat or old land with no such mountains.
    [
      "Amsterdam",
      "Giethoorn",
      "Berlin",
      "Warsaw",
      "Moscow",
      "Chicago",
      "Shanghai",
      "Buenos Aires",
      "Yakutsk",
    ],
    ["Copenhagen", "Helsinki", "Paris", "San Francisco"],
  ],
  [
    "desert",
    "a giant dune with an oasis",
    ["Dakar", "Lima", "Karachi", "Muscat", "Salalah", "Las Vegas", "Phoenix"],
  ],
  [
    "hills",
    "olive hills with a Greek village",
    ["Petra", "Los Angeles", "Santiago", "Perth", "Marrakesh"],
  ],
  ["fjord", "a Norwegian fjord with red boathouses", ["Hobart", "Vík"]],
  ["savanna", "a plain with flat acacias", ["Kinshasa", "Kigali"]],
  ["rainforest", "a river in the jungle", ["Jakarta", "Kuala Lumpur"]],
  ["highland", "bare land over the last tree", ["Bogotá"]],
];
const wrongPlaces = WRONG.flatMap(([view, words, ...lists]) =>
  lists.flat().map((name) => ({ name, view, words })),
);

// Where the view is right: [view, the places].
// prettier-ignore
const RIGHT = [
  ["fjord", ["Geiranger", "Tromsø", "Fort William", "Ushuaia"]],
  ["beach", ["Skagen", "Rio de Janeiro", "Honolulu", "Cancún", "Miami", "Goa", "Mombasa", "Zanzibar", "Phuket", "Malé", "Apia", "Kiritimati", "Lord Howe Island", "Accra"]],
  ["harbour", ["Tórshavn", "St. John's", "Venice", "Dubrovnik", "Galway", "Nazaré"]],
  ["valley", ["Zermatt", "Chamonix", "Banff", "Zakopane"]],
  ["savanna", ["Nairobi", "Arusha", "Maun", "Victoria Falls", "Windhoek"]],
  ["rice", ["Ubud", "Kandy", "Banaue", "Chiang Mai"]],
  ["hills", ["Siena", "Athens", "Izmir", "Rome", "Jerusalem", "Seville", "Split", "Tunis"]],
  ["rainforest", ["Manaus", "Kisangani"]],
  ["desert", ["Cairo", "Luxor", "Riyadh", "Timbuktu", "Jaisalmer", "Alice Springs", "Uluru"]],
  ["steppe", ["Ulaanbaatar", "Astana", "Göreme", "Ankara", "Samarkand", "Denver"]],
  ["highland", ["La Paz", "Cusco", "Lhasa", "Leh", "Namche Bazaar"]],
  ["tundra", ["Longyearbyen", "Utqiagvik", "Nuuk", "Iqaluit", "McMurdo", "Norilsk"]],
  ["primrose", ["London"]],
  ["zojoji", ["Tokyo"]],
  ["goldenhorn", ["Istanbul"]],
  ["camoens", ["Paris"]],
  ["centralpark", ["New York"]],
  ["bluespoint", ["Sydney"]],
  ["lake", ["Hallstatt", "Zurich", "Bariloche", "Queenstown", "Listvyanka", "Røros", "Vancouver", "Seattle"]],
];
const rightPlaces = RIGHT.flatMap(([view, names]) => names.map((name) => ({ name, view })));

// The cities with a painted skyline and no true painting of their land.
// prettier-ignore
const SKY_CITIES = [
  ["Bangkok", "bangkok"], ["Beijing", "beijing"], ["Berlin", "berlin"], ["Buenos Aires", "buenos-aires"], ["Chicago", "chicago"], ["Delhi", "delhi"],
  ["Dubai", "dubai"], ["Jakarta", "jakarta"], ["Johannesburg", "johannesburg"], ["Lima", "lima"], ["Los Angeles", "los-angeles"], ["Mexico City", "mexico-city"],
  ["Moscow", "moscow"], ["Shanghai", "shanghai"],
];

describe("the view of a place", () => {
  it("is known for every one of the places, in every season", async () => {
    for (const [name] of CITIES) {
      expect([...(await getViews(name))].every((view) => typeof view === "string")).toBe(true);
    }
  }, 60000);

  it.each(SKY_CITIES)("is the sky with its own skyline in %s", async (name, id) => {
    await goTo(name);
    const { view, sight } = getWorldAt("2026-10-15T12:00Z");
    expect(view).toBe("sky");
    expect(sight.skyline).toBe(id);
  });

  it("is the sky with no skyline in a city that has none", async () => {
    await goTo("Warsaw");
    expect(getWorldAt("2026-10-15T12:00Z").sight.skyline).toBe(null);
  });

  it.each(rightPlaces)("is $view in $name", async ({ name, view }) => {
    expect([...(await getViews(name))]).toContain(view);
  });

  it.each(wrongPlaces)("is not $words in $name", async ({ name, view }) => {
    expect([...(await getViews(name))]).not.toContain(view);
  });
});
