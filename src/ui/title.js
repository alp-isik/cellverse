// The title in the lower left corner: the name of the scene (see scene-name.js), the place, the time and the weather, like the
// caption of a postcard. The seconds show only while the mouse or the keyboard is on the time, or after a tap. The place is
// the way into the city search (see city-search.js). title.css has its look, and title-shade.js picks light or dark letters.

import { getPageTime, toShownTime } from "../core/time.js";
import { place } from "../place/place.js";
import { shortenPlaceName } from "./place-name.js";
import { formatTimeOfDay, getTimeParts } from "./visitor-format.js";
import { getTitleWeather } from "./weather-line.js";

const title = document.getElementById("title");
const clockButton = document.getElementById("clock");
const clockText = document.getElementById("clock-text");
const timeText = document.getElementById("time");
const [hoursText, minutesText] = document.querySelectorAll("#time .digits");
const periodText = document.getElementById("time-period");
const secondsText = document.getElementById("time-seconds");
const placeLine = document.getElementById("place-line");
const weatherLine = document.getElementById("weather-line");

// The page writes a text again only when it changed.
function setText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function updateTitle() {
  // The page time is the real time, unless the menu has moved or sped it up.
  const now = toShownTime(getPageTime());
  const clock = [now.getHours(), now.getMinutes(), now.getSeconds()];
  const { hours, minutes, seconds, period } = getTimeParts(...clock);
  setText(clockText, formatTimeOfDay(...clock));
  setText(hoursText, hours);
  setText(minutesText, minutes);
  setText(secondsText, seconds);
  setText(periodText, period);
  // Every digit has the same room, so a 1 at the start stands a bit too far to the right (see title.css).
  timeText.classList.toggle("starts-with-1", hours.startsWith("1"));
  setText(placeLine, shortenPlaceName(place.name));
  setText(weatherLine, getTitleWeather());
}

// The city search opens over the name of the place.
function placeSearch() {
  const { left, top } = document.getElementById("place").getBoundingClientRect();
  title.style.setProperty("--search-left", `${left}px`);
  title.style.setProperty("--search-bottom", `${window.innerHeight - top + 8}px`);
}

// With no hover, a tap shows the seconds, and the next one, here or elsewhere, hides them.
function startSeconds() {
  const setSeconds = (isShown) => clockButton.classList.toggle("has-seconds", isShown);
  clockButton.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") {
      setSeconds(true);
    }
  });
  clockButton.addEventListener("pointerleave", () => {
    setSeconds(document.activeElement === clockButton);
  });
  clockButton.addEventListener("focus", () => setSeconds(true));
  clockButton.addEventListener("blur", () => setSeconds(false));
}

startSeconds();
updateTitle();
placeSearch();
// 10 times per second, so the title keeps up when the menu speeds up the time.
setInterval(updateTitle, 100);
new ResizeObserver(placeSearch).observe(document.getElementById("title-text"));
window.addEventListener("resize", placeSearch);
