// The search: one line of text in the row of the buttons, always in the same place. The best matches stand over it while someone
// types, the best one nearest to the line. The arrow keys choose one, Enter goes there, Escape closes it, and "/" begins.
import { renewEntry, toCameraEntry, toCountryEntries, toPlaceEntry } from "./entries.js";
import { findBest } from "./match.js";
import { onKey } from "../screen/keys.js";
import { takeBreath } from "../take-breath.js";

const MOST_RESULTS = 7;
// The small places and the cameras are many: so many at a time, so the page can draw and take keys in between.
const PLACES_AT_ONCE = 5000;
const CAMERAS_AT_ONCE = 2000;

const get = (id) => document.getElementById(id);
const [box, text, list, message] = [
  "search",
  "search-text",
  "search-results",
  "search-message",
].map(get);

// The lists make their entries anew when they change, so the same entry can be another object. Two places can share name and country,
// and the detail of one changes when its state comes.
const isSameEntry = (a, b) =>
  a.name === b.name &&
  // A city state has the place of its capital.
  a.isCountry === b.isCountry &&
  a.camera?.id === b.camera?.id &&
  a.place?.latitude === b.place?.latitude &&
  a.place?.longitude === b.place?.longitude;

// getLists: gives { cameras, places } as far as they have come, else null. cameras: the list of all that it finds. goToCamera(camera), goToPlace(entry): where a result
// leads. windowStep: the step of the open results in the history (../screen/window-step.js).
export function createSearch({ getLists, goToCamera, goToPlace, windowStep }) {
  let placeEntries = [];
  let cameraEntries = [];
  let results = [];
  let searched = "";
  let chosen = 0;
  let isFilling = false;
  let hasAllPlaces = false;
  let hasCameras = false;
  let cameraRun = 0;
  let frame = 0;

  function showChosen() {
    [...list.children].forEach((item, index) =>
      item.setAttribute("aria-selected", index === chosen),
    );
    const item = list.children[chosen];
    if (item === undefined) {
      text.removeAttribute("aria-activedescendant");
    } else {
      text.setAttribute("aria-activedescendant", item.id);
      // On a phone on its side the list scrolls.
      item.scrollIntoView({ block: "nearest" });
    }
  }

  function toItem({ name, detail }, index) {
    const item = document.createElement("li");
    item.id = `search-result-${index}`;
    item.role = "option";
    const words = [name, detail].map((part) => {
      const span = document.createElement("span");
      span.textContent = part;
      return span;
    });
    item.append(...words);
    return item;
  }

  // Someone went to a line with the arrow keys, and then a list came in: the line stays the chosen one, also when better ones push it
  // out of the list. The first line is nobody's choice, so there the best one stands.
  function keepChosen(entries, before) {
    if (before === undefined) {
      return 0;
    }
    const index = results.findIndex((entry) => isSameEntry(entry, before));
    if (index !== -1) {
      return index;
    }
    const entry = entries.find((one) => isSameEntry(one, before));
    if (entry === undefined) {
      return 0;
    }
    results = [...results.slice(0, MOST_RESULTS - 1), entry];
    return results.length - 1;
  }

  function search() {
    const isSameText = text.value === searched;
    const before = isSameText && chosen > 0 ? results[chosen] : undefined;
    searched = text.value;
    const entries = [...placeEntries, ...cameraEntries];
    results = findBest(entries, searched, MOST_RESULTS);
    chosen = keepChosen(entries, before);
    list.replaceChildren(...results.map(toItem));
    list.hidden = results.length === 0;
    text.setAttribute("aria-expanded", results.length > 0);
    const isNothing = text.value.trim() !== "" && results.length === 0;
    const answer =
      hasAllPlaces && hasCameras
        ? "No place with this name."
        : "Not found yet: not all names have loaded.";
    message.textContent = isNothing ? answer : "";
    showChosen();
    // More text in the same search adds no step.
    if (results.length > 0 || isNothing) {
      windowStep.open(leave);
    } else {
      windowStep.leave(leave);
    }
  }

  // The old ones stay until all new ones are ready. A change meanwhile begins again.
  async function fillCameras() {
    const mine = ++cameraRun;
    const { cameras } = getLists();
    hasCameras = false;
    // They may still be on their way: then camerasHaveChanged comes back here.
    if (cameras === null) {
      return;
    }
    const next = cameras.slice(0, CAMERAS_AT_ONCE).map(toCameraEntry);
    for (let start = CAMERAS_AT_ONCE; start < cameras.length; start += CAMERAS_AT_ONCE) {
      await takeBreath();
      if (mine !== cameraRun) {
        return;
      }
      next.push(...cameras.slice(start, start + CAMERAS_AT_ONCE).map(toCameraEntry));
    }
    cameraEntries = next;
    hasCameras = true;
    search();
  }

  // The big places can be found at once, the small ones as soon as they are here. When they do not come, the next key tries again.
  async function fill() {
    const { places } = getLists();
    if (isFilling || hasAllPlaces || places === null) {
      return;
    }
    isFilling = true;
    // The most important ones. The small ones may be here already, because the globe needs them near the ground.
    const first = places.all.slice(0, PLACES_AT_ONCE);
    placeEntries = [...toCountryEntries(places.all), ...first.map(toPlaceEntry)];
    search();
    await takeBreath();
    fillCameras();
    const smallAreComing = places.addSmall();
    const hasMoreNames = await places.addMoreNames();
    placeEntries = placeEntries.map(renewEntry);
    search();
    const hasSmall = await smallAreComing;
    for (let start = first.length; start < places.all.length; start += PLACES_AT_ONCE) {
      await takeBreath();
      placeEntries.push(...places.all.slice(start, start + PLACES_AT_ONCE).map(toPlaceEntry));
    }
    isFilling = false;
    hasAllPlaces = hasSmall && hasMoreNames;
    search();
  }

  function close() {
    text.value = "";
    search();
  }

  function leave() {
    close();
    text.blur();
  }

  function go(entry) {
    leave();
    if (entry.camera === undefined) {
      goToPlace(entry);
    } else {
      goToCamera(entry.camera);
    }
  }

  function choose(step) {
    if (results.length > 0) {
      chosen = (chosen + step + results.length) % results.length;
      showChosen();
    }
  }

  const KEYS = {
    // The list grows upward.
    ArrowUp: () => choose(1),
    ArrowDown: () => choose(-1),
    Enter: () => {
      // The search of the last key may still wait for its frame.
      if (text.value !== searched) {
        search();
      }
      if (results.length > 0) {
        go(results[chosen]);
      }
    },
    Escape: leave,
  };

  text.addEventListener("keydown", (event) => {
    const act = KEYS[event.key];
    // Enter that ends a Japanese or Chinese word is not for us.
    if (act !== undefined && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      act();
    }
  });
  text.addEventListener("focus", fill);
  text.addEventListener("input", () => {
    fill();
    // Who types fast gets one search for each frame, not one for each key.
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(search);
  });
  // The text keeps the focus, so the click arrives.
  list.addEventListener("pointerdown", (event) => event.preventDefault());
  list.addEventListener("click", (event) => {
    const index = [...list.children].indexOf(event.target.closest("li"));
    if (index !== -1) {
      go(results[index]);
    }
  });
  box.addEventListener("focusout", (event) => {
    // Another window in front changes nothing here.
    if (document.hasFocus() && !box.contains(event.relatedTarget)) {
      close();
    }
  });
  onKey("/", () => text.focus());

  return {
    // For who opened the search before the lists were here.
    listsHaveCome: () => document.activeElement === text && fill(),
    // They came, or the visitor changed from pictures to live video, or back.
    camerasHaveChanged() {
      if (placeEntries.length > 0) {
        fillCameras();
      }
    },
  };
}
