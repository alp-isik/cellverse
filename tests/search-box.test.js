// The search while the lists are on their way, or when the cameras never come.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const LISBON = { name: "Lisbon", country: "PT", latitude: 38.7, longitude: -9.1, thousands: 500 };
const CAMERA = { id: "lisbon-port", name: "Lisbon", spot: "The port" };
const elements = new Map();
let lists;
let goToPlace;
let search;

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

beforeEach(async () => {
  vi.resetModules();
  elements.clear();
  vi.stubGlobal("document", {
    getElementById: get,
    createElement: makeElement,
    activeElement: get("search-text"),
  });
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
  lists = { cameras: null, places };
  goToPlace = vi.fn();
  const { createSearch } = await import("../src/search/search-box.js");
  search = createSearch({ getLists: () => lists, goToCamera: vi.fn(), goToPlace });
  get("search-text").value = "lisbon";
  get("search-text").dispatchEvent(new Event("input"));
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
