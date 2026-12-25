// The two counts at the top right: "872 cameras" and "13 live videos". They are the switch between pictures and live video, and the one
// that shows is bright, with the blue dot.
import { onKey } from "./keys.js";

const line = document.getElementById("yours");
const buttons = {
  pictures: document.getElementById("show-pictures"),
  films: document.getElementById("show-films"),
};

// choose(kind): the visitor wants "pictures" or "films".
export function createKindSwitch(choose) {
  let shown = "pictures";

  for (const [kind, button] of Object.entries(buttons)) {
    button.addEventListener("click", () => choose(kind));
  }
  onKey("v", () => choose(shown === "films" ? "pictures" : "films"));

  return {
    // counts: { pictures: 872, films: 13 }
    showCounts(counts) {
      for (const [kind, button] of Object.entries(buttons)) {
        button.querySelector("b").textContent = counts[kind];
      }
      line.classList.add("is-ready");
    },
    show(kind) {
      shown = kind;
      for (const [name, button] of Object.entries(buttons)) {
        button.setAttribute("aria-pressed", name === kind);
      }
    },
    // On the quiet screen the count that stays glides to the edge, and does not hang beside an empty room.
    measureWayToEdge() {
      const count = buttons[shown];
      const way = line.offsetWidth - count.offsetLeft - count.offsetWidth;
      line.style.setProperty("--way-to-edge", `${way}px`);
    },
  };
}
