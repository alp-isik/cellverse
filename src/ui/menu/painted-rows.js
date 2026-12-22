// The rows for the painted scenes: Quality and Camera in the Mode tab, and Sound in the settings tab (see
// painted/painted-settings.js and painted/sound.js). The sound is off at every start: a browser gives sound only after
// a click.

import { getPaintedSetting, setPaintedSetting } from "../../painted/painted-settings.js";
import { getShownQuality } from "../../painted/painted-pictures.js";
import { isSoundOn, setSoundOn } from "../../painted/sound.js";

const ROWS = {
  quality: {
    get: getShownQuality,
    set: (value) => setPaintedSetting("quality", value),
  },
  camera: {
    get: () => getPaintedSetting("camera"),
    set: (value) => setPaintedSetting("camera", value),
  },
  sound: {
    get: () => (isSoundOn() ? "on" : "off"),
    set: (value) => setSoundOn(value === "on"),
  },
};

function getButtons(name) {
  return document.querySelectorAll(`[data-${name}]`);
}

function showRow(name) {
  const picked = ROWS[name].get();
  getButtons(name).forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset[name] === picked));
  });
}

export function startPaintedRows() {
  for (const [name, { set }] of Object.entries(ROWS)) {
    getButtons(name).forEach((button) => {
      button.addEventListener("click", () => {
        set(button.dataset[name]);
        showRow(name);
      });
    });
    showRow(name);
  }
  // Without the graphics card only the coarse picture is fast enough, so there is no pick.
  if (getPaintedSetting("quality") !== getShownQuality()) {
    const fine = document.querySelector('[data-quality="fine"]');
    fine.disabled = true;
    fine.title = "This browser draws without the graphics card, so the scenes stay coarse";
  }
}
