// The filter at the top right: a button that says only what shows now, such as "All 4,312". A press opens the three options under it. It says what the dots,
// the search, random and the tour know. The quiet screen shows only the count of the chosen one, with the blue dot.
import { onKey } from "./keys.js";

const get = (id) => document.getElementById(id);
const [line, liveCount, box, button, shownName, shownCount, options] = [
  "yours",
  "live-count",
  "kinds",
  "kinds-button",
  "kinds-name",
  "kinds-count",
  "kinds-options",
].map(get);

const KINDS = ["all", "pictures", "films"];
const NAMES = { all: "All", pictures: "Cameras", films: "Live videos" };
const LIVE_NAMES = { all: "live cameras", pictures: "live cameras", films: "live videos" };
const optionButtons = KINDS.map((kind) => get(`show-${kind}`));
const LAST = KINDS.length - 1;
const STEPS = {
  ArrowDown: (index) => (index === LAST ? 0 : index + 1),
  ArrowUp: (index) => (index <= 0 ? LAST : index - 1),
  Home: () => 0,
  End: () => LAST,
};

// choose(kind): the visitor wants to see "all", only the "pictures" of the cameras, or only the "films". windowStep: the step of the
// open filter in the history (window-step.js).
export function createKindSwitch(choose, windowStep) {
  let shown = KINDS[0];
  const counts = {};

  const isOpen = () => !options.hidden;

  function setOpen(shouldOpen) {
    if (shouldOpen === isOpen()) {
      return;
    }
    options.hidden = !shouldOpen;
    button.setAttribute("aria-expanded", shouldOpen);
    if (shouldOpen) {
      windowStep.open(close);
    } else {
      windowStep.leave(close);
    }
  }

  const close = () => setOpen(false);

  function open() {
    setOpen(true);
    optionButtons[KINDS.indexOf(shown)].focus();
  }

  function closeToButton() {
    setOpen(false);
    button.focus();
  }

  button.addEventListener("click", () => (isOpen() ? closeToButton() : open()));
  optionButtons.forEach((option, index) =>
    option.addEventListener("click", () => {
      // First the focus, then the choice: a question that it asks takes the focus, and gives it back to the button.
      closeToButton();
      choose(KINDS[index]);
    }),
  );
  box.addEventListener("keydown", (event) => {
    const step = STEPS[event.key];
    if (step === undefined || !isOpen()) {
      return;
    }
    event.preventDefault();
    optionButtons[step(optionButtons.indexOf(document.activeElement))].focus();
  });
  // From everywhere, and before the globe hears it: there Escape leaves a place.
  addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && isOpen()) {
        event.stopPropagation();
        closeToButton();
      }
    },
    { capture: true },
  );
  // A press outside of it, the focus that goes on, or a camera that opens.
  box.addEventListener("focusout", ({ relatedTarget }) => {
    if (relatedTarget !== null && !box.contains(relatedTarget)) {
      close();
    }
  });
  addEventListener("pointerdown", ({ target }) => {
    if (!box.contains(target)) {
      close();
    }
  });
  onKey("v", () => choose(KINDS[(KINDS.indexOf(shown) + 1) % KINDS.length]));

  function showWords() {
    shownName.textContent = NAMES[shown];
    shownCount.textContent = counts[shown];
    button.setAttribute("aria-label", `Filter: ${NAMES[shown]} ${counts[shown]}`);
    liveCount.textContent = `${counts[shown]} ${LIVE_NAMES[shown]}`;
  }

  return {
    // nextCounts: { all: 4312, pictures: 3161, films: 1151 }
    showCounts(nextCounts) {
      KINDS.forEach((kind, index) => {
        counts[kind] = nextCounts[kind].toLocaleString("en");
        optionButtons[index].querySelector("b").textContent = counts[kind];
      });
      showWords();
      line.classList.add("is-ready");
    },
    show(kind) {
      shown = kind;
      KINDS.forEach((name, index) =>
        optionButtons[index].setAttribute("aria-pressed", name === kind),
      );
      showWords();
    },
  };
}
