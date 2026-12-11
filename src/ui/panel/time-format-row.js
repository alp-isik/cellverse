// The time format row of the settings tab (see panel.js): Auto, 24 h or 12 h, for the clock and every
// time in the panel. Auto follows the country of the visitor's time zone. The pick and its saved
// value are in visitor-format.js.

import { getTimeFormat, setTimeFormat } from "../visitor-format.js";
import { showWorldTab } from "./world-tab.js";

const timeFormatButtons = document.querySelectorAll("[data-time-format]");

// Lights the picked time format.
function showTimeFormatButtons() {
  const timeFormat = getTimeFormat();
  timeFormatButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.timeFormat === timeFormat));
  });
}

// The clock follows at its next update, a tenth of a second later (see clock.js). The status line,
// the sun times and the hour slider follow at once.
function pickTimeFormat(timeFormat) {
  setTimeFormat(timeFormat);
  showTimeFormatButtons();
  showWorldTab();
}

export function startTimeFormatRow() {
  timeFormatButtons.forEach((button) => {
    button.addEventListener("click", () => pickTimeFormat(button.dataset.timeFormat));
  });
  showTimeFormatButtons();
}
