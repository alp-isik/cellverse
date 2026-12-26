// The search while the lists are on their way, or when the cameras never come.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const LISBON = { name: "Lisbon", country: "PT", latitude: 38.7, longitude: -9.1, thousands: 500 };
const CAMERA = { id: "lisbon-port", name: "Lisbon", spot: "The port" };
const elements = new Map();
let lists;
let goToPlace;
let search;
let windowStep;

function makeElement() {
  const element = new EventTarget();
  return Object.assign(element, {
    value: "",
    children: [],
    append(...more) {
      element.children.push(...more);
    },
    replaceChildren(...next) {
      element.children = next;
    },
    setAttribute() {},
    removeAttribute() {},
    scrollIntoView() {},
    blur() {},
  });
}

const get = (id) => elements.get(id) ?? elements.set(id, makeElement()).get(id);
const getResults = () =>
  get("search-results").children.map(({ children }) => children[1].textContent);

function press(key) {
  get("search-text").dispatchEvent(Object.assign(new Event("keydown"), { key }));
}

function type(value) {
  get("search-text").value = value;
  get("search-text").dispatchEvent(new Event("input"));
}

// Each search has a page of its own, so no other one listens to its keys.
async function openSearch(nextLists) {
  vi.resetModules();
  elements.clear();
  vi.stubGlobal("document", {
    getElementById: get,
    createElement: makeElement,
    activeElement: get("search-text"),
  });
  lists = nextLists;
  lists.places.addMoreNames ??= async () => true;
  goToPlace = vi.fn();
  windowStep = { open: vi.fn(), leave: vi.fn() };
  const { createSearch } = await import("../src/search/search-box.js");
  search = createSearch({ getLists: () => nextLists, goToCamera: vi.fn(), goToPlace, windowStep });
}

beforeEach(async () => {
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("requestAnimationFrame", (run) => run());
  const places = {
    all: [LISBON],
    addSmall: async () => true,
    addMoreNames: async () => {
      LISBON.secondNames = ["Lisboa"];
      return true;
    },
  };
  await openSearch({ cameras: null, places });
  type("lisbon");
});

afterEach(() => vi.unstubAllGlobals());

test("without the cameras the search still finds a place, and goes there", () => {
  expect(getResults()).toEqual(["Portugal"]);
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(LISBON);
});

test("a second name is found as soon as it is here", async () => {
  get("search-text").value = "lisboa";
  await vi.waitFor(() => expect(getResults()).toEqual(["Portugal"]));
});

test("cameras that come late join the results", async () => {
  await vi.waitFor(() => expect(getResults()).toHaveLength(1));
  lists.cameras = [CAMERA];
  search.camerasHaveChanged();
  expect(getResults()).toEqual(["Portugal", "Camera: The port"]);
});

const makeParis = (thousands, latitude, country = "US") => ({
  ...LISBON,
  name: "Paris",
  country,
  latitude,
  thousands,
});

test("the chosen line stays chosen when a list comes in, also between two places of one name", async () => {
  const [big, middle, small] = [makeParis(2000, 48), makeParis(50, 33), makeParis(20, 36)];
  let giveSmall;
  const places = {
    all: [big, small],
    addSmall: () =>
      new Promise((resolve) => {
        giveSmall = () => {
          places.all = [big, small, middle];
          resolve(true);
        };
      }),
  };
  await openSearch({ cameras: null, places });
  type("paris");
  press("ArrowUp");
  await vi.waitFor(() => expect(giveSmall).toBeDefined());
  giveSmall();
  await vi.waitFor(() => expect(getResults()).toHaveLength(3));
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(small);
});

test("the chosen line stays chosen when its state comes", async () => {
  const [big, small] = [makeParis(2000, 48), makeParis(20, 36)];
  let giveNames;
  const places = {
    all: [big, small],
    addSmall: async () => true,
    addMoreNames: () =>
      new Promise((resolve) => {
        giveNames = () => {
          small.state = "Tennessee";
          resolve(true);
        };
      }),
  };
  await openSearch({ cameras: null, places });
  type("paris");
  press("ArrowUp");
  await vi.waitFor(() => expect(giveNames).toBeDefined());
  giveNames();
  await vi.waitFor(() => expect(getResults()).toContain("Tennessee, United States"));
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(small);
});

test("the chosen line stays in the list when seven better ones come", async () => {
  const chosen = makeParis(20, 36);
  const better = Array.from({ length: 9 }, (_, i) => makeParis(100, i));
  const places = { all: [makeParis(2000, 48), chosen], addSmall: vi.fn(async () => false) };
  await openSearch({ cameras: null, places });
  type("paris");
  press("ArrowUp");
  await vi.waitFor(() => expect(places.addSmall).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 5));
  places.all = [...places.all, ...better];
  search.listsHaveCome();
  expect(getResults()).toHaveLength(7);
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(chosen);
});

test("a new text begins at the best one again", async () => {
  const all = [makeParis(2000, 48), makeParis(20, 36)];
  await openSearch({ cameras: null, places: { all, addSmall: async () => true } });
  type("pari");
  press("ArrowUp");
  type("paris");
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(all[0]);
});

test("with all small places and many cameras here already, no piece of the first search is long", async () => {
  // How many names are read between two breaths of the page.
  let read = 0;
  let most = 0;
  const count = (entry, name) =>
    Object.defineProperty({ ...entry }, "name", {
      get() {
        read += 1;
        most = Math.max(most, read);
        return name;
      },
    });
  const wait = setTimeout;
  vi.stubGlobal("setTimeout", (go, ms) =>
    wait(() => {
      read = 0;
      go();
    }, ms),
  );
  const all = Array.from({ length: 23_000 }, (_, i) =>
    count(LISBON, i === 22_999 ? "Zanzibar" : "Oslo"),
  );
  const cameras = Array.from({ length: 9_000 }, (_, i) =>
    count(CAMERA, i === 8_999 ? "Quayside" : "Oslo"),
  );
  await openSearch({ cameras, places: { all, addSmall: async () => true } });
  type("zanzibar");
  await vi.waitFor(() => expect(getResults()).toEqual(["Portugal"]));
  type("quayside");
  await vi.waitFor(() => expect(getResults()).toEqual(["Camera: The port"]));
  // Each entry reads its name two times.
  expect(most).toBeLessThanOrEqual(2 * 7_000);
});

test("the button Back closes the results, like Escape", () => {
  get("search-text").blur = vi.fn();
  const [close] = windowStep.open.mock.calls[0];
  windowStep.leave.mockClear();
  close();
  expect(get("search-text").value).toBe("");
  expect(get("search-text").blur).toHaveBeenCalled();
  expect(getResults()).toEqual([]);
  expect(windowStep.leave).toHaveBeenCalledWith(close);
});

test("all text of one search is the same step, also without a result, and an empty line gives it back", () => {
  windowStep.leave.mockClear();
  ["lisb", "zzzz"].forEach(type);
  expect(new Set(windowStep.open.mock.calls.flat()).size).toBe(1);
  expect(windowStep.leave).not.toHaveBeenCalled();
  type("");
  expect(windowStep.leave).toHaveBeenCalled();
});

test("a city state and its city are two lines, and the chosen one stays chosen", async () => {
  const singapore = { ...makeParis(5000, 1.3), name: "Singapore", country: "SG", isCapital: true };
  const addMoreNames = vi.fn(() => new Promise(() => {}));
  const places = { all: [singapore], addSmall: async () => true, addMoreNames };
  await openSearch({ cameras: null, places });
  type("singapore");
  expect(getResults()).toHaveLength(2);
  press("ArrowUp");
  await vi.waitFor(() => expect(addMoreNames).toHaveBeenCalled());
  lists.cameras = [];
  search.camerasHaveChanged();
  press("Enter");
  expect(goToPlace.mock.calls[0][0].isCountry).toBeUndefined();
});
