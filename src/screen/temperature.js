// The temperature with its small thermometer, the same everywhere in the app. Its look is in page.css (.temperature).
import { formatTemperature } from "../data/weather.js";

const COLD_BELOW = 5;
const WARM_ABOVE = 20;
// Where the liquid ends in the drawing: only the ball is full, half of the tube, or all of it.
const LIQUID_TOP = { cold: 13.3, mild: 9.3, warm: 5.4 };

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
  element.innerHTML = `<svg viewBox="0 0 13.4 24" aria-hidden="true"><path d="M3.4 13.3V4.8a3.3 3.3 0 0 1 6.6 0v8.5a5.2 5.2 0 1 1-6.6 0z" /><path class="liquid" d="M3.4 ${LIQUID_TOP[nameWarmth(degrees)]}H10V13.3a5.2 5.2 0 1 1-6.6 0z" /></svg>`;
  element.append(formatTemperature(degrees));
  return element;
}
