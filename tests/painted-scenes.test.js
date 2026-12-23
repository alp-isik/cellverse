// Which painted view a place gets: by its land, its climate and its size.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CITIES } from "../src/painted/cities/cities.js";
import {
  chooseScene,
  dropChosenScene,
  getPaintedScene,
  getSceneChoices,
  getSceneSteps,
  getSceneText,
  hasChosenScene,
  prepareScenesBeside,
  stepScene,
} from "../src/painted/painted-scenes.js";
import {
  hasGraphicsCard,
  isPaintedReady,
  leavePainted,
  preparePainted,
} from "../src/painted/painted-pictures.js";
import {
  hasCoolSummerAt,
  hasHighLandAt,
  hasLeafyForestAt,
  hasOliveLandAt,
  hasRiceLandAt,
  hasSavannaAt,
  hasSteppeAt,
  hasTundraAt,
} from "../src/place/climate.js";
import { getLandAt } from "../src/place/land.js";
import { place } from "../src/place/place.js";
import { getPickedSceneName } from "../src/world/camera.js";

vi.mock("../src/painted/painted-pictures.js", () => ({
  hasGraphicsCard: vi.fn(),
  hasPaintedFailed: vi.fn(() => false),
  isPaintedLoaded: () => true,
  isPaintedReady: vi.fn(() => true),
  isPaintedThere: () => true,
  leavePainted: vi.fn(),
  preparePainted: vi.fn(() => true),
}));
vi.mock("../src/place/climate.js", async (importOriginal) => ({
  ...(await importOriginal()),
  hasCoolSummerAt: vi.fn(),
  hasHighLandAt: vi.fn(),
  hasLeafyForestAt: vi.fn(),
  hasOliveLandAt: vi.fn(),
  hasRiceLandAt: vi.fn(),
  hasSavannaAt: vi.fn(),
  hasSteppeAt: vi.fn(),
  hasTundraAt: vi.fn(),
}));
vi.mock("../src/place/land.js", async (importOriginal) => ({
  ...(await importOriginal()),
  getLandAt: vi.fn(),
}));

const FAR = Infinity;
const FJORD = { seaKm: 0, lakeKm: FAR, riverKm: FAR, reliefM: 900 };
const FLAT_COAST = { seaKm: 1, lakeKm: FAR, riverKm: FAR, reliefM: 40 };
const INLAND = { seaKm: 90, lakeKm: 9, riverKm: 9, reliefM: 120 };
const BY_A_LAKE = { seaKm: 90, lakeKm: 0.2, riverKm: 9, reliefM: 120 };
const MOUNTAINS = { seaKm: FAR, lakeKm: FAR, riverKm: 0.3, reliefM: 1700 };
const SEASONS = ["spring", "autumn", "winter", "mildWinter"];

function getViewOf(sceneName) {
  return getPaintedScene(sceneName).view.id;
}

// A place with no paintings of its own.
const SMALL_PLACE = { latitude: 59.67, longitude: 9.65 };
const LONDON = { latitude: 51.509, longitude: -0.126 };

describe("getPaintedScene", () => {
  const placeBefore = { ...place };

  beforeEach(() => {
    hasGraphicsCard.mockReturnValue(true);
    hasCoolSummerAt.mockReturnValue(true);
    hasHighLandAt.mockReturnValue(false);
    hasLeafyForestAt.mockReturnValue(true);
    hasOliveLandAt.mockReturnValue(false);
    hasRiceLandAt.mockReturnValue(false);
    hasSavannaAt.mockReturnValue(false);
    hasSteppeAt.mockReturnValue(false);
    hasTundraAt.mockReturnValue(false);
    Object.assign(place, SMALL_PLACE, { city: { name: "Small", population: 3000 } });
  });

  afterEach(() => {
    dropChosenScene();
    isPaintedReady.mockReturnValue(true);
    vi.useRealTimers();
    Object.assign(place, placeBefore);
    history.replaceState(null, "", "/");
  });

  it("shows the fjord on a steep, cool coast in every season", () => {
    getLandAt.mockReturnValue(FJORD);
    for (const name of [...SEASONS, "summer"]) {
      expect(getViewOf(name)).toBe("fjord");
    }
  });

  it("shows the beach on a flat coast, and on a steep one with hot summers", () => {
    getLandAt.mockReturnValue(FLAT_COAST);
    expect(getViewOf("summer")).toBe("beach");
    expect(getViewOf("winter")).toBe("beach");
    getLandAt.mockReturnValue(FJORD);
    hasCoolSummerAt.mockReturnValue(false);
    expect(getViewOf("summer")).toBe("beach");
  });

  it("shows the harbour in a town by the sea, and its beach in summer", () => {
    getLandAt.mockReturnValue(FLAT_COAST);
    place.city = { name: "Town", population: 24000 };
    for (const name of SEASONS) {
      expect(getViewOf(name)).toBe("harbour");
    }
    expect(getViewOf("summer")).toBe("beach");
    // A town in a fjord keeps the fjord, and a place that nobody counted has no harbour.
    getLandAt.mockReturnValue(FJORD);
    expect(getViewOf("winter")).toBe("fjord");
    getLandAt.mockReturnValue(FLAT_COAST);
    place.city = null;
    expect(getViewOf("winter")).toBe("beach");
  });

  it("shows the harbour of a big warm city", () => {
    getLandAt.mockReturnValue(FLAT_COAST);
    place.city = { name: "Big", population: 5000000 };
    expect(getPaintedScene("harbour")).toMatchObject({ season: "summer" });
    expect(getViewOf("harbour")).toBe("harbour");
  });

  it("shows the valley between high mountains, and the lake park when a lake lies there", () => {
    getLandAt.mockReturnValue(MOUNTAINS);
    hasLeafyForestAt.mockReturnValue(false);
    expect(getViewOf("winter")).toBe("valley");
    expect(getViewOf("summerLake")).toBe("valley");
    getLandAt.mockReturnValue({ ...MOUNTAINS, lakeKm: 0.1 });
    expect(getViewOf("winter")).toBe("lake");
    // Dry, hot mountains have no green slopes.
    getLandAt.mockReturnValue(MOUNTAINS);
    hasCoolSummerAt.mockReturnValue(false);
    expect(getViewOf("winter")).toBe("lake");
  });

  it("shows the forest far from any water, only where leafy forests grow", () => {
    getLandAt.mockReturnValue(INLAND);
    expect(getViewOf("summerLake")).toBe("forest");
    expect(getViewOf("winter")).toBe("forest");
    hasLeafyForestAt.mockReturnValue(false);
    expect(getViewOf("winter")).toBe("lake");
  });

  it("shows the savanna away from the sea, also in a big city and by a lake", () => {
    hasSavannaAt.mockReturnValue(true);
    for (const land of [INLAND, BY_A_LAKE, MOUNTAINS]) {
      getLandAt.mockReturnValue(land);
      expect(getViewOf("summerLake")).toBe("savanna");
      expect(getViewOf("autumn")).toBe("savanna");
    }
    place.city = { name: "Nairobi", population: 4400000 };
    getLandAt.mockReturnValue(INLAND);
    expect(getViewOf("spring")).toBe("savanna");
    // Mombasa keeps its beach.
    getLandAt.mockReturnValue(FLAT_COAST);
    expect(getViewOf("summer")).toBe("beach");
  });

  it("shows the rice steps in the hills of the rice lands, also in a city, not on a plain or by the sea", () => {
    hasRiceLandAt.mockReturnValue(true);
    hasLeafyForestAt.mockReturnValue(false);
    const hills = { ...INLAND, reliefM: 480 };
    getLandAt.mockReturnValue(hills);
    expect(getViewOf("summerLake")).toBe("rice");
    getLandAt.mockReturnValue(MOUNTAINS);
    expect(getViewOf("spring")).toBe("rice");
    getLandAt.mockReturnValue({ ...hills, reliefM: 20 });
    expect(getViewOf("summerLake")).toBe("lake");
    getLandAt.mockReturnValue(FLAT_COAST);
    expect(getViewOf("summer")).toBe("beach");
    getLandAt.mockReturnValue(hills);
    place.city = { name: "Bandung", population: 1700000 };
    expect(getViewOf("summerLake")).toBe("rice");
  });

  it("shows the dry hills where olive trees grow, also in a big city, and keeps the beach, the harbour and a lake", () => {
    hasOliveLandAt.mockReturnValue(true);
    hasLeafyForestAt.mockReturnValue(false);
    for (const land of [INLAND, MOUNTAINS]) {
      getLandAt.mockReturnValue(land);
      for (const name of [...SEASONS, "summerLake", "dryHills"]) {
        expect(getViewOf(name)).toBe("hills");
      }
    }
    getLandAt.mockReturnValue(BY_A_LAKE);
    expect(getViewOf("spring")).toBe("lake");
    getLandAt.mockReturnValue(FLAT_COAST);
    expect(getViewOf("summer")).toBe("beach");
    expect(getViewOf("dryHills")).toBe("hills");
    place.city = { name: "Town", population: 72000 };
    expect(getViewOf("winter")).toBe("harbour");
    // Izmir has its skyline behind the hills.
    place.city = { name: "Izmir", population: 4300000 };
    expect(getViewOf("winter")).toBe("hills");
    expect(getViewOf("summer")).toBe("beach");
  });

  it("shows the rainforest from its tower", () => {
    for (const land of [INLAND, FLAT_COAST, null]) {
      getLandAt.mockReturnValue(land);
      expect(getPaintedScene("rainforest")).toMatchObject({ season: "summer" });
      expect(getViewOf("rainforest")).toBe("rainforest");
    }
  });

  it("shows the steppe before the dry hills and the forest, also in a big city, and keeps a lake and high mountains", () => {
    hasSteppeAt.mockReturnValue(true);
    // The dry summer of Ankara is good enough for the olive rule too.
    hasOliveLandAt.mockReturnValue(true);
    getLandAt.mockReturnValue(INLAND);
    for (const name of [...SEASONS, "summerLake"]) {
      expect(getViewOf(name)).toBe("steppe");
    }
    place.city = { name: "Ankara", population: 3500000 };
    getLandAt.mockReturnValue(MOUNTAINS);
    expect(getViewOf("winter")).toBe("steppe");
    place.city = { name: "Small", population: 3000 };
    getLandAt.mockReturnValue(BY_A_LAKE);
    expect(getViewOf("winter")).toBe("lake");
    hasOliveLandAt.mockReturnValue(false);
    getLandAt.mockReturnValue(MOUNTAINS);
    expect(getViewOf("winter")).toBe("valley");
    // A small town by the Black Sea has its harbour.
    getLandAt.mockReturnValue(FLAT_COAST);
    place.city = { name: "Town", population: 24000 };
    expect(getViewOf("winter")).toBe("harbour");
  });

  it("shows the high dry land before all others, also by a lake and in a big city", () => {
    hasHighLandAt.mockReturnValue(true);
    hasSteppeAt.mockReturnValue(true);
    place.city = { name: "La Paz", population: 813000 };
    for (const land of [INLAND, BY_A_LAKE, MOUNTAINS]) {
      getLandAt.mockReturnValue(land);
      for (const name of [...SEASONS, "summerLake"]) {
        expect(getViewOf(name)).toBe("highland");
      }
    }
  });

  it("shows the tundra before all others: at the sea, by a lake, inland and in a harbour town", () => {
    hasTundraAt.mockReturnValue(true);
    hasSteppeAt.mockReturnValue(true);
    place.city = { name: "Nuuk", population: 18800 };
    for (const land of [FJORD, FLAT_COAST, BY_A_LAKE, INLAND]) {
      getLandAt.mockReturnValue(land);
      for (const name of [...SEASONS, "summer", "summerLake"]) {
        expect(getViewOf(name)).toBe("tundra");
      }
    }
  });

  it("shows the oasis in the 4 scenes of a hot desert, also in a big city by the sea", () => {
    place.city = { name: "Dubai", population: 3000000 };
    getLandAt.mockReturnValue(FLAT_COAST);
    const seasons = {
      desertSpring: "spring",
      desert: "summer",
      desertAutumn: "autumn",
      desertWinter: "winter",
    };
    for (const [name, season] of Object.entries(seasons)) {
      expect(getPaintedScene(name)).toMatchObject({ season });
      expect(getViewOf(name)).toBe("desert");
    }
  });

  it("shows the lake park by a lake, and in a big city in every season but the summer by the sea", () => {
    getLandAt.mockReturnValue(BY_A_LAKE);
    expect(getViewOf("summerLake")).toBe("lake");
    place.city = { name: "Big", population: 700000 };
    getLandAt.mockReturnValue(FJORD);
    for (const name of SEASONS) {
      expect(getViewOf(name)).toBe("lake");
    }
    expect(getViewOf("summer")).toBe("fjord");
  });

  it("shows the lake park while the land is not known", () => {
    getLandAt.mockReturnValue(null);
    expect(getViewOf("winter")).toBe("lake");
  });

  it("shows only the sky without a graphics card, at every place and in every season", () => {
    hasGraphicsCard.mockReturnValue(false);
    for (const land of [FJORD, FLAT_COAST, BY_A_LAKE, INLAND, MOUNTAINS, null]) {
      getLandAt.mockReturnValue(land);
      for (const name of [...SEASONS, "summer", "summerLake", "dryHills", "rainforest", "desert"]) {
        expect(getViewOf(name)).toBe("sky");
      }
    }
    Object.assign(place, LONDON);
    expect(getViewOf("autumn")).toBe("sky");
    expect(getSceneChoices()).toBe(null);
    expect(getSceneSteps()).toBe(null);
  });

  it("gives each scene its season", () => {
    getLandAt.mockReturnValue(FJORD);
    expect(getPaintedScene("mildWinter").season).toBe("mildWinter");
    expect(getPaintedScene("summer").season).toBe("summer");
  });

  it("shows the same with an old link, from the time of the drawn world and its display modes", () => {
    getLandAt.mockReturnValue(FJORD);
    history.replaceState(null, "", "/?painted=off&mode=ascii&cell=3&frame&cam=1.5&life=all");
    expect(getViewOf("winter")).toBe("fjord");
  });

  it("shows its own views in London, in every season and also with a lake or the sea near", () => {
    Object.assign(place, LONDON, { city: { name: "London", population: 8900000 } });
    for (const land of [INLAND, FLAT_COAST, BY_A_LAKE, null]) {
      getLandAt.mockReturnValue(land);
      for (const name of [...SEASONS, "summer", "summerLake"]) {
        expect(["thames", "primrose"]).toContain(getViewOf(name));
      }
    }
    history.replaceState(null, "", "/?weather=rain");
    expect(getViewOf("autumn")).toBe("thames");
    // Oxford is not London.
    Object.assign(place, { latitude: 51.752, longitude: -1.258 });
    getLandAt.mockReturnValue(INLAND);
    expect(getViewOf("autumn")).toBe("lake");
  });

  it("shows the paintings of Oslo in the whole city, but not in the towns around it", () => {
    getLandAt.mockReturnValue(FLAT_COAST);
    const OF_OSLO = CITIES.find(({ name }) => name === "Oslo").views.map(({ view }) => view.id);
    const inside = {
      "the center": [59.913, 10.746],
      Holmenkollen: [59.963, 10.667],
      Stovner: [59.962, 10.923],
      Holmlia: [59.835, 10.8],
      "the island Hovedøya": [59.895, 10.73],
    };
    for (const [name, [latitude, longitude]] of Object.entries(inside)) {
      Object.assign(place, { latitude, longitude });
      expect(OF_OSLO, name).toContain(getViewOf("winter"));
      expect(OF_OSLO, name).toContain(getViewOf("summer"));
    }
    const outside = {
      Sandvika: [59.89, 10.526],
      Fornebu: [59.897, 10.62],
      Lillestrøm: [59.956, 11.049],
      Lørenskog: [59.927, 10.96],
      Kolbotn: [59.811, 10.8],
      Nesoddtangen: [59.867, 10.655],
    };
    for (const [name, [latitude, longitude]] of Object.entries(outside)) {
      Object.assign(place, { latitude, longitude });
      expect(OF_OSLO, name).not.toContain(getViewOf("winter"));
    }
  });

  it("shows the scene of London that the visitor chose, until another place comes", () => {
    getLandAt.mockReturnValue(INLAND);
    Object.assign(place, LONDON);
    // By day, fog brings the other scene.
    vi.setSystemTime("2026-11-10T22:00Z");
    history.replaceState(null, "", "/?weather=rain");
    expect(getViewOf("autumn")).toBe("thames");
    expect(getSceneSteps()).toMatchObject({
      scenes: [{ view: { id: "primrose" } }, { view: { id: "thames" } }],
      index: 1,
    });
    stepScene(1);
    expect(getSceneSteps().index).toBe(0);
    expect(getViewOf("autumn")).toBe("primrose");
    // Another weather does not take the choice away.
    history.replaceState(null, "", "/?weather=fog");
    expect(getViewOf("autumn")).toBe("primrose");
    stepScene(-1);
    expect(getViewOf("autumn")).toBe("thames");
    stepScene(-1);
    expect(getViewOf("autumn")).toBe("primrose");
    Object.assign(place, SMALL_PLACE);
    expect(getViewOf("autumn")).toBe("forest");
    Object.assign(place, LONDON);
    expect(getViewOf("autumn")).toBe("thames");
  });

  it("goes on from the scene of ?view= with the arrows", () => {
    getLandAt.mockReturnValue(INLAND);
    Object.assign(place, LONDON);
    history.replaceState(null, "", "/?view=thames");
    expect(getViewOf("autumn")).toBe("thames");
    expect(getSceneSteps().index).toBe(1);
    stepScene(1);
    expect(getViewOf("autumn")).toBe("primrose");
  });

  it("shows a landscape that the visitor chose, steps through the landscapes, and goes back to now", () => {
    getLandAt.mockReturnValue(INLAND);
    Object.assign(place, LONDON);
    getViewOf("autumn");
    const own = getSceneChoices().view;
    expect(hasChosenScene()).toBe(false);
    const { lands } = getSceneChoices();
    chooseScene(lands.find(({ view }) => view.id === "fjord"));
    expect(getViewOf("autumn")).toBe("fjord");
    expect(hasChosenScene()).toBe(true);
    expect(getSceneSteps().scenes).toEqual(lands);
    stepScene(1);
    expect(getViewOf("autumn")).toBe("valley");
    dropChosenScene();
    expect(getViewOf("autumn")).toBe(own.id);
    expect(hasChosenScene()).toBe(false);
  });

  // A season with more than one scene, like the summer of Cairns: there the choice is the name of a scene, not a view.
  it("ends the choice of a scene of the season with the place, and leaves it out of the address", () => {
    Object.assign(place, SMALL_PLACE);
    chooseScene({ ...getSceneChoices().own[0], sceneName: "harbour" });
    expect(getPickedSceneName()).toBe("harbour");
    expect(hasChosenScene()).toBe(true);
    expect(window.location.search).toBe("");
    Object.assign(place, LONDON);
    expect(getPickedSceneName()).toBe(null);
    expect(hasChosenScene()).toBe(false);
  });

  it("keeps the old painting until the art of the chosen one is there", () => {
    getLandAt.mockReturnValue(INLAND);
    Object.assign(place, LONDON);
    history.replaceState(null, "", "/?weather=rain");
    expect(getViewOf("autumn")).toBe("thames");
    isPaintedReady.mockImplementation(({ id }) => id !== "fjord");
    chooseScene(getSceneChoices().lands.find(({ view }) => view.id === "fjord"));
    // The old one loads no more, so the chosen one has the whole line.
    expect(getPaintedScene("autumn")).toMatchObject({ view: { id: "thames" }, isLeaving: true });
    expect(getSceneChoices()).toMatchObject({ view: { id: "fjord" }, isComing: true });
    isPaintedReady.mockReturnValue(true);
    expect(getPaintedScene("autumn")).toMatchObject({ view: { id: "fjord" }, isLeaving: false });
    expect(getSceneChoices().isComing).toBe(false);
  });

  it("gets the small pictures of the scenes on both sides ready first, and then all of them", async () => {
    getLandAt.mockReturnValue(FLAT_COAST);
    const { views } = CITIES.find(({ name }) => name === "Oslo");
    Object.assign(place, { latitude: 59.913, longitude: 10.746 });
    chooseScene(views[3]);
    getViewOf("autumn");
    preparePainted.mockClear();
    prepareScenesBeside();
    await vi.waitFor(() => expect(preparePainted).toHaveBeenCalledTimes(4));
    expect(preparePainted.mock.calls).toEqual([
      [views[4].view, { isFine: false }],
      [views[2].view, { isFine: false }],
      [views[4].view, { isFine: true }],
      [views[2].view, { isFine: true }],
    ]);
  });

  it("stops the loading of each scene between, with some fast clicks", () => {
    getLandAt.mockReturnValue(FLAT_COAST);
    Object.assign(place, LONDON);
    chooseScene(getSceneChoices().lands[0]);
    getViewOf("autumn");
    leavePainted.mockClear();
    const { scenes } = getSceneSteps();
    stepScene(1);
    stepScene(1);
    expect(leavePainted.mock.calls).toEqual([[scenes[0].view], [scenes[1].view]]);
  });

  it("knows the scenes of a place that was found on the globe, where no painting shows", () => {
    getLandAt.mockReturnValue(INLAND);
    Object.assign(place, SMALL_PLACE);
    getViewOf("autumn");
    Object.assign(place, LONDON);
    expect(getSceneChoices().own.map(({ view }) => view.id)).toEqual(["primrose", "thames"]);
  });

  it("shows the view of ?view= at every place", () => {
    getLandAt.mockReturnValue(FLAT_COAST);
    history.replaceState(null, "", "/?view=forest");
    expect(getViewOf("winter")).toBe("forest");
  });
});

describe("the name of a scene", () => {
  // Every folder of src/painted/views, so a new view cannot be forgotten.
  const files = import.meta.glob("../src/painted/views/*/view.js", { eager: true });
  const views = Object.values(files).map((module) => Object.values(module).find(({ id }) => id));
  const getView = (id) => views.find((view) => view.id === id);

  it("has a small picture for the menu in every view", () => {
    const pictures = Object.keys(import.meta.glob("../src/painted/views/*/small.webp"));
    expect(pictures.map((path) => path.split("/").at(-2))).toEqual(
      Object.keys(files).map((path) => path.split("/").at(-2)),
    );
  });

  it("is there for every view, short enough for a phone, and no two are the same", () => {
    expect(views.length).toBeGreaterThan(20);
    for (const { id, name } of views) {
      expect(name, id).toMatch(/^\p{Lu}.{3,29}$/u);
    }
    expect(new Set(views.map(({ name }) => name)).size).toBe(views.length);
  });

  it("is the name with its place for a real place", () => {
    expect(getSceneText(getView("sognsvann"), "Oslo, Norway")).toBe("Sognsvann, Oslo, Norway");
    for (const { view } of CITIES.flatMap((city) => city.views)) {
      expect(getSceneText(view, "Oslo")).toBe(`${view.name}, Oslo`);
    }
  });

  it("never says that a landscape that is no real spot lies at the place", () => {
    expect(getSceneText(getView("fjord"), "Bergen, Norway")).toBe(
      "A fjord under the sky of Bergen, Norway",
    );
    expect(getSceneText(getView("sky"), "Berlin, Germany")).toBe("The sky over Berlin, Germany");
  });
});
