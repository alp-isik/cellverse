// The search: a quiet button, or the "/" key, opens one line of text, and the best matches show under it while someone types.
// The arrow keys choose one, Enter goes there, and Escape closes it. On the home of a wide window the line is always there.
import { toCameraEntry, toCountryEntries, toPlaceEntry } from "../search/entries.js";
import { findBest } from "../search/match.js";

const MOST_RESULTS = 7;
// The small places are many: so many at a time, so the page can draw and take keys in between.
const PORTION = 5000;

const get = (id) => document.getElementById(id);
const [box, button, line, text, list, message] = [
  "search",
  "search-open",
  "search-line",
  "search-text",
  "search-results",
  "search-message",
].map(get);

const takeBreath = () => new Promise((resolve) => setTimeout(resolve));

// getLists: gives { cameras, places } as far as they have come, else null. goToCamera(camera), goToPlace(entry): where a result
// leads.
export function createSearch({ getLists, goToCamera, goToPlace }) {
  let entries = [];
  let results = [];
  let searched = "";
  let chosen = 0;
  let isFilling = false;
  let hasAll = false;
  let frame = 0;
  let isAlwaysOpen = false;

  const isOpen = () => !line.hidden;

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
    const answer = hasAll
      ? "No place with this name."
      : "Not found yet: not all names have loaded.";
    message.textContent = isNothing ? answer : "";
    showChosen();
  }

  function searchAgain() {
    if (isOpen()) {
      search();
    }
  }

  // The big places can be found at once, the small ones as soon as they are here. When they do not come, the next key tries again.
  async function fill() {
    const { cameras, places } = getLists();
    if (isFilling || hasAll || cameras === null || places === null) {
      return;
    }
    isFilling = true;
    const big = places.all;
    entries = [
      ...toCountryEntries(big),
      ...big.map(toPlaceEntry),
      ...cameras.all.map(toCameraEntry),
    ];
    searchAgain();
    const hasSmall = await places.addSmall();
    for (let start = big.length; start < places.all.length; start += PORTION) {
      entries.push(...places.all.slice(start, start + PORTION).map(toPlaceEntry));
      await takeBreath();
    }
    isFilling = false;
    hasAll = hasSmall;
    searchAgain();
  }

  function setOpen(next) {
    button.hidden = next;
    line.hidden = !next;
  }

  function open() {
    setOpen(true);
    text.focus();
  }

  function close() {
    setOpen(isAlwaysOpen);
    text.value = "";
    search();
  }

  // Who types while the page changes keeps the line.
  function setAlwaysOpen(next) {
    isAlwaysOpen = next;
    if (document.activeElement !== text) {
      setOpen(next);
    }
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
    ArrowDown: () => choose(1),
    ArrowUp: () => choose(-1),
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
      if (isAlwaysOpen) {
        text.blur();
      } else {
        button.focus();
      }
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
  button.addEventListener("click", open);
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
    if (isOpen() && document.hasFocus() && !box.contains(event.relatedTarget)) {
      close();
    }
  });
  addEventListener("keydown", (event) => {
    const isTyping = document.activeElement === text;
    if (event.key === "/" && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      open();
    }
  });

  return {
    // For who opened the search before the lists were here.
    listsHaveCome: () => document.activeElement === text && fill(),
    setAlwaysOpen,
  };
}
