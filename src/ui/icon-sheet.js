// A test page over the scene, to judge the weather icons at a big size: ?icons shows every one by day and by night, like the
// one under the clock.

import { getTestValue } from "../core/test-values.js";
import { WEATHER_ICON_KINDS, showWeatherIcon } from "./weather-icon.js";

function makeLabel(text) {
  const label = document.createElement("span");
  label.textContent = text;
  return label;
}

function makeBigWeatherIcon(kind, isNight) {
  const sheet = document.createElement("div");
  sheet.innerHTML = '<svg class="weather-icon big-weather-icon" viewBox="0 0 24 24"><path /></svg>';
  const [icon] = sheet.children;
  showWeatherIcon(icon, kind, isNight);
  return icon;
}

// A row with the names of the kinds, then a row of day icons and a row of night icons, each with its
// name in front.
function showWeatherIconSheet() {
  const sheet = document.createElement("div");
  sheet.className = "icon-sheet";
  sheet.style.gridTemplateColumns = `repeat(${WEATHER_ICON_KINDS.length + 1}, auto)`;
  document.body.append(sheet);
  sheet.append(document.createElement("span"));
  WEATHER_ICON_KINDS.forEach((kind) => sheet.append(makeLabel(kind)));
  sheet.append(makeLabel("day"));
  WEATHER_ICON_KINDS.forEach((kind) => sheet.append(makeBigWeatherIcon(kind, false)));
  sheet.append(makeLabel("night"));
  WEATHER_ICON_KINDS.forEach((kind) => sheet.append(makeBigWeatherIcon(kind, true)));
}

if (getTestValue("icons") !== null) {
  showWeatherIconSheet();
}
