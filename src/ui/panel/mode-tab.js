// The Mode tab of the panel: a tile for each display mode with a sample of its cells and the cell
// sizes, with the grid and the time per frame under them (see look.js and src/cells/).
// The keys are in panel.js: M opens the tab, then Up and Down step through the modes, Left and Right
// change the cell size.

import { CELL_SIZES, MODES } from "../../cells/character-sets.js";
import { stepCellSize, stepMode } from "../look-settings.js";
import { getLook, getLookStats, setLook } from "../look.js";

const modeGroup = document.getElementById("look-modes");
const cellGroup = document.getElementById("look-cells");
const readout = document.getElementById("look-readout");

// The colors of the samples on the mode tiles: a dusk sky, from dark to light.
const SAMPLE_COLORS = ["#4b4f9a", "#8a5fae", "#d0607a", "#f2a35e", "#ffe6a0"];
// A row of 5 cells in the sample colors: squares for Pixel, tiles with grout for Mosaic, and
// characters from dark to light for the character modes.
function makeSample(mode) {
  const sample = document.createElement("span");
  sample.className = "look-sample";
  sample.setAttribute("aria-hidden", "true");
  const characters = mode.kind === "characters" ? [...mode.characters] : [];
  SAMPLE_COLORS.forEach((color, k) => {
    const part = document.createElement("span");
    if (mode.kind === "characters") {
      part.textContent = characters[Math.round(1 + (k * (characters.length - 2)) / 4)];
      part.style.color = color;
    } else {
      part.className = mode.kind === "mosaic" ? "look-tile" : "look-square";
      part.style.backgroundColor = color;
    }
    sample.append(part);
  });
  return sample;
}

function makeButton(group, value, title, onClick) {
  const button = document.createElement("button");
  button.dataset.value = value;
  button.title = title;
  button.addEventListener("click", onClick);
  group.append(button);
  return button;
}

function changeLook(newLook) {
  setLook(newLook);
  showActiveLook();
  showReadout();
}

export function stepLookMode(step) {
  changeLook(stepMode(getLook(), step));
}

export function stepLookCellSize(step) {
  changeLook(stepCellSize(getLook(), step));
}

function showActiveLook() {
  const look = getLook();
  modeGroup.querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.value === look.mode));
  });
  cellGroup.querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.value) === look.cell));
  });
}

// Puts a space between each 3 digits, like 230 400.
function formatCount(count) {
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

// The grid of the look and the time a whole frame takes to draw, the scene and the cells, like
// "Grid 160 x 90 = 14 400 cells, 7.1 ms per frame". Before the first frame, it has no time.
function showReadout() {
  const stats = getLookStats();
  const cells = `Grid ${stats.columns} x ${stats.rows} = ${formatCount(stats.columns * stats.rows)} cells`;
  if (stats.ms === 0) {
    readout.textContent = cells;
  } else {
    readout.textContent = `${cells}, ${stats.ms.toFixed(1)} ms per frame`;
  }
}

export function startLookTab() {
  for (const mode of MODES) {
    const button = makeButton(modeGroup, mode.id, mode.name, () =>
      changeLook({ ...getLook(), mode: mode.id }),
    );
    button.className = "look-mode";
    const name = document.createElement("span");
    name.textContent = mode.name;
    button.append(makeSample(mode), name);
  }
  for (const size of CELL_SIZES) {
    const title = `${size} scene pixel${size === 1 ? "" : "s"} per cell`;
    const button = makeButton(cellGroup, String(size), title, () => {
      changeLook({ ...getLook(), cell: size });
    });
    button.textContent = String(size);
  }
  showActiveLook();
  showReadout();
  setInterval(showReadout, 250);
}
