// The temperature with its small thermometer, the same everywhere in the app. Its look is in page.css (.temperature).
import { formatTemperature } from "../data/weather.js";

const COLD_BELOW = 5;
const WARM_ABOVE = 20;
// Where the liquid ends in the drawing: only the ball is full, half of the tube, or all of it.
const LIQUID_TOP = { cold: 10, mild: 6, warm: 3 };

export function nameWarmth(degrees) {
  const shown = Math.round(degrees);
  if (shown < COLD_BELOW) {
    return "cold";
  }
  return shown > WARM_ABOVE ? "warm" : "mild";
}

// Gives a <span> with the icon and "14 °C". A screen reader hears only the words.
export function createTemperature(degrees) {
  const element = document.createElement("span");
  element.className = "temperature";
  element.innerHTML = `<svg viewBox="0 0 9 14" aria-hidden="true"><path d="M2.5 7.25V2.6a2 2 0 0 1 4 0v4.65a3.4 3.4 0 1 1-4 0z" /><path class="liquid" d="M4.5 10V${LIQUID_TOP[nameWarmth(degrees)]}" /><circle class="ball" cx="4.5" cy="10" r="1.8" /></svg>`;
  element.append(formatTemperature(degrees));
  return element;
}
