// The filter at the top right: "All", "Cameras" and "Live videos", each with its number. It says what the dots, the search, random and the tour know.
// The quiet screen shows only the count of the chosen one, with the blue dot.
import { onKey } from "./keys.js";

const line = document.getElementById("yours");
const liveCount = document.getElementById("live-count");
const KINDS = ["all", "pictures", "films"];
const NAMES = { all: "live cameras", pictures: "live cameras", films: "live videos" };
const buttons = Object.fromEntries(
  KINDS.map((kind) => [kind, document.getElementById(`show-${kind}`)]),
);

// choose(kind): the visitor wants to see "all", only the "pictures" of the cameras, or only the "films".
export function createKindSwitch(choose) {
  let shown = KINDS[0];
  let counts = {};

  for (const kind of KINDS) {
    buttons[kind].addEventListener("click", () => choose(kind));
  }
  onKey("v", () => choose(KINDS[(KINDS.indexOf(shown) + 1) % KINDS.length]));

  return {
    // nextCounts: { all: 297, pictures: 284, films: 13 }
    showCounts(nextCounts) {
      counts = nextCounts;
      for (const kind of KINDS) {
        buttons[kind].querySelector("b").textContent = counts[kind];
      }
      line.classList.add("is-ready");
    },
    show(kind) {
      shown = kind;
      for (const name of KINDS) {
        buttons[name].setAttribute("aria-pressed", name === kind);
      }
      liveCount.textContent = `${counts[kind]} ${NAMES[kind]}`;
    },
  };
}
