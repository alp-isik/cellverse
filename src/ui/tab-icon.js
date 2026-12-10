// The icon in the browser tab (the favicon). It shows the season and the day or night of the page, so
// it follows the demo panel and a searched city too. The picture is in icon-picture.js.
// The page draws it on a small canvas and gives it to the icon link in index.html as a PNG data URL.

import { getPageTime, getCurrentHour } from "../core/time.js";
import { getSeason } from "../background/world/season.js";
import { getSunDate, getSunTimes, isSunUp } from "../background/sky/sun.js";
import { place } from "../place/place.js";
import { makeIconPicture, drawIconPicture, ICON_GRID_SIZE } from "./icon-picture.js";

const tabIconLink = document.getElementById("tab-icon");
const iconCanvas = document.createElement("canvas");
iconCanvas.width = ICON_GRID_SIZE;
iconCanvas.height = ICON_GRID_SIZE;
const iconCtx = iconCanvas.getContext("2d");
let shownLookKey = "";

function getPageLook() {
  const now = getPageTime();
  const sunTimes = getSunTimes(getSunDate(now), place.latitude, place.longitude);
  const light = isSunUp(getCurrentHour(now), sunTimes) ? "day" : "night";
  return { season: getSeason(now), leftLight: light, rightLight: light };
}

function updateTabIcon() {
  const look = getPageLook();
  // The icon is drawn again only when its look changes: at sunrise, at sunset and with a new season.
  const lookKey = `${look.season} ${look.leftLight}`;
  if (lookKey === shownLookKey) {
    return;
  }
  shownLookKey = lookKey;
  drawIconPicture(iconCtx, makeIconPicture(look));
  tabIconLink.href = iconCanvas.toDataURL("image/png");
}

updateTabIcon();
// Each second, so the icon keeps up when the demo speeds up the time.
setInterval(updateTabIcon, 1000);
