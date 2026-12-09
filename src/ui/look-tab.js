// The Mode tab of the panel: a tile for each display mode with a sample of its cells, the cell sizes
// and the color styles, with the grid and the time per frame under them (see look.js and src/cells/).
// The keys are in demo.js: M opens the tab, then Up and Down step through the modes, Left and Right
// change the cell size.

import { CELL_SIZES, COLOR_STYLES, MODES, getMode } from "../cells/character-sets.js";
import { getCellSize, stepCellSize, stepMode } from "./look-settings.js";
import { getLook, getLookStats, setLook } from "./look.js";

const modeGroup = document.getElementById("look-modes");
const cellGroup = document.getElementById("look-cells");
const colorGroup = document.getElementById("look-colors");
const readout = document.getElementById("look-readout");
const colorHint = document.getElementById("look-color-hint");

// The colors of the samples on the mode tiles: a dusk sky, from dark to light.
const SAMPLE_COLORS = ["#4b4f9a", "#8a5fae", "#d0607a", "#f2a35e", "#ffe6a0"];
// The letter on each color style button, in the color that style gives it.
const SWATCH_COLORS = {
  color: { ink: "#f2a35e", paper: "transparent" },
  tinted: { ink: "#f2a35e", paper: "#4a2f1c" },
  green: { ink: "#3fe07a", paper: "transparent" },
  mono: { ink: "#d8d8d8", paper: "transparent" },
};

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
  const cellSize = getCellSize(look);
  const hasColors = getMode(look.mode).kind === "characters";
  modeGroup.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset.value === look.mode);
  });
  cellGroup.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.value) === cellSize);
  });
  colorGroup.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", hasColors && button.dataset.value === look.color);
    button.disabled = !hasColors;
  });
  colorHint.textContent = hasColors ? "" : "for the character modes";
}

// Puts a space between each 3 digits, like 230 400.
function formatCount(count) {
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

// The grid of the look and the time the cells take per frame, like
// "Grid 160 x 90 = 14 400 cells, 2.1 ms per frame".
// Pixel at cell 1 converts nothing, so it has no time.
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
      const look = getLook();
      changeLook({ ...look, cells: { ...look.cells, [look.mode]: size } });
    });
    button.textContent = String(size);
  }
  for (const style of COLOR_STYLES) {
    const button = makeButton(colorGroup, style.id, style.name, () =>
      changeLook({ ...getLook(), color: style.id }),
    );
    const swatch = document.createElement("span");
    swatch.className = "look-swatch";
    swatch.setAttribute("aria-hidden", "true");
    swatch.textContent = "@";
    swatch.style.color = SWATCH_COLORS[style.id].ink;
    swatch.style.backgroundColor = SWATCH_COLORS[style.id].paper;
    button.append(swatch, style.name);
  }
  showActiveLook();
  showReadout();
  setInterval(showReadout, 250);
}
