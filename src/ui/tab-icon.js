// The icon in the browser tab (the favicon). It shows the time, the season and the day or night of the
// page, so it follows the demo panel and a searched city too. The picture is in icon-picture.js.
// The page draws it on a small canvas and gives it to the icon link in index.html as a PNG data URL.

import { getPageTime, toShownTime, getCurrentHour } from "../core/time.js";
import { getSeason } from "../background/world/season.js";
import { getSunTimes, getSunDate, isSunUp, place } from "../background/sky/sun.js";
import { makeIconPicture, ICON_GRID_SIZE } from "./icon-picture.js";

const tabIconLink = document.getElementById("tab-icon");
const iconCanvas = document.createElement("canvas");
iconCanvas.width = ICON_GRID_SIZE;
iconCanvas.height = ICON_GRID_SIZE;
const iconCtx = iconCanvas.getContext("2d");
let shownLookKey = "";

function getPageLook() {
  const now = getPageTime();
  const shown = toShownTime(now);
  const hours = shown.getHours().toString().padStart(2, "0");
  const minutes = shown.getMinutes().toString().padStart(2, "0");
  const sunTimes = getSunTimes(getSunDate(now), place.latitude, place.longitude);
  const light = isSunUp(getCurrentHour(now), sunTimes) ? "day" : "night";
  return { clockText: `${hours}:${minutes}`, season: getSeason(now), leftLight: light, rightLight: light };
}

// One canvas pixel per picture pixel.
function drawPicture(picture) {
  for (let y = 0; y < ICON_GRID_SIZE; y++) {
    for (let x = 0; x < ICON_GRID_SIZE; x++) {
      iconCtx.fillStyle = picture[y][x];
      iconCtx.fillRect(x, y, 1, 1);
    }
  }
}

function updateTabIcon() {
  const look = getPageLook();
  // The icon is drawn again only when its look changes, about once a minute in real time.
  const lookKey = `${look.clockText} ${look.season} ${look.leftLight}`;
  if (lookKey === shownLookKey) {
    return;
  }
  shownLookKey = lookKey;
  drawPicture(makeIconPicture(look));
  tabIconLink.href = iconCanvas.toDataURL("image/png");
}

updateTabIcon();
// Each second, so the icon keeps up when the demo speeds up the time.
setInterval(updateTabIcon, 1000);
