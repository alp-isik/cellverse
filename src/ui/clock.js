// The clock on the page: it shows the page time (see time.js) as HH:MM:SS, in the shown time zone.

import { getPageTime, toShownTime } from "../core/time.js";

function updateClock() {
  // The page time is the real time, unless the demo panel has moved or sped it up.
  const now = toShownTime(getPageTime());
  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  const seconds = now.getSeconds().toString().padStart(2, "0");

  const timeString = `${hours}:${minutes}:${seconds}`;
  document.getElementById("clock").textContent = timeString;
}

updateClock();
// 10 times per second, so the seconds keep up when the demo speeds up the time.
setInterval(updateClock, 100);
