// The search: one line of text in the row of the buttons, always in the same place. The best matches stand over it while someone
// types, the best one nearest to the line. The arrow keys choose one, Enter goes there, Escape closes it, and "/" begins.
import { renewEntry, toCameraEntry, toCountryEntries, toPlaceEntry } from "./entries.js";
import { findBest } from "./match.js";
import { onKey } from "../screen/keys.js";
import { takeBreath } from "../take-breath.js";

const MOST_RESULTS = 7;
// The small places are many: so many at a time, so the page can draw and take keys in between.
const PORTION = 5000;

const get = (id) => document.getElementById(id);
const [box, text, list, message] = [
  "search",
  "search-text",
  "search-results",
  "search-message",
].map(get);

// getLists: gives { cameras, places } as far as they have come, else null. cameras: the list of all that it finds. goToCamera(camera), goToPlace(entry): where a result
// leads.
export function createSearch({ getLists, goToCamera, goToPlace }) {
  let entries = [];
  let results = [];
  let searched = "";
  let chosen = 0;
  let isFilling = false;
  let hasAll = false;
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

  function search() {
    searched = text.value;
    results = findBest(entries, searched, MOST_RESULTS);
    chosen = 0;
    list.replaceChildren(...results.map(toItem));
    list.hidden = results.length === 0;
    text.setAttribute("aria-expanded", results.length > 0);
    const isNothing = text.value.trim() !== "" && results.length === 0;
    const answer =
      hasAll && getLists().cameras !== null
        ? "No place with this name."
        : "Not found yet: not all names have loaded.";
    message.textContent = isNothing ? answer : "";
    showChosen();
  }

  // The big places can be found at once, the small ones as soon as they are here. When they do not come, the next key tries again.
  async function fill() {
    const { cameras, places } = getLists();
    if (isFilling || hasAll || places === null) {
      return;
    }
    isFilling = true;
    const big = places.all;
    entries = [
      ...toCountryEntries(big),
      ...big.map(toPlaceEntry),
      // They may still be on their way: then camerasHaveChanged adds them.
      ...(cameras ?? []).map(toCameraEntry),
    ];
    search();
    const smallAreComing = places.addSmall();
    const hasMoreNames = await places.addMoreNames();
    entries = entries.map(renewEntry);
    search();
    const hasSmall = await smallAreComing;
    for (let start = big.length; start < places.all.length; start += PORTION) {
      entries.push(...places.all.slice(start, start + PORTION).map(toPlaceEntry));
      await takeBreath();
    }
    isFilling = false;
    hasAll = hasSmall && hasMoreNames;
    search();
  }

  function close() {
    text.value = "";
    search();
  }

  function go(entry) {
    close();
    text.blur();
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
    Escape: () => {
      close();
      text.blur();
    },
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
      if (entries.length > 0) {
        const places = entries.filter(({ camera }) => camera === undefined);
        entries = [...places, ...getLists().cameras.map(toCameraEntry)];
        search();
      }
    },
  };
}
