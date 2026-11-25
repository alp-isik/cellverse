// Test pages over the scene, to judge small pictures at a big size, with sharp pixels:
// - ?icons shows every weather icon by day and by night, like the one under the clock (drawWeatherIcon).
// - ?favicon shows the icon of each season by day, by night and split (the app icon look), 6 times
//   its size, with its real sizes under it: 32 and 16 pixels, as a browser tab shows it.

import { getTestValue } from "../core/test-values.js";
import { WEATHER_ICON_KINDS, drawWeatherIcon } from "../background/weather/weather-icons.js";
import { ICON_GRID_SIZE, drawIconPicture, makeIconPicture } from "./icon-picture.js";
import { drawSmallText } from "./pixel-font.js";

// The night icons show a full moon for a clear sky (see moon.js: 0.5 is a full moon).
const NIGHT_MOON_PHASE = 0.5;
const SEASONS = ["spring", "summer", "autumn", "winter"];
// The looks of the favicon in each row: day, night, and day on the left with night on the right.
const FAVICON_LOOKS = [
  { name: "day", leftLight: "day", rightLight: "day" },
  { name: "night", leftLight: "night", rightLight: "night" },
  { name: "split", leftLight: "day", rightLight: "night" },
];
// The real sizes of the favicon, in screen pixels, shown under each big one.
const FAVICON_REAL_SIZES = [32, 16];

// A canvas with a small text in the pixel font, for a label on a sheet.
function makeLabel(text) {
  const label = document.createElement("canvas");
  label.className = "pixel-text";
  drawSmallText(label, text);
  return label;
}

// An empty sheet over the scene: a grid with this many columns.
function makeSheet(columnCount) {
  const sheet = document.createElement("div");
  sheet.className = "test-sheet";
  sheet.style.gridTemplateColumns = `repeat(${columnCount}, auto)`;
  document.body.append(sheet);
  return sheet;
}

// A big icon for a kind of weather, by day or by night.
function makeBigWeatherIcon(kind, isNight) {
  const icon = document.createElement("canvas");
  icon.className = "big-weather-icon";
  drawWeatherIcon(icon, kind, isNight, NIGHT_MOON_PHASE);
  return icon;
}

// A row with the names of the kinds, then a row of day icons and a row of night icons, each with its
// name in front.
function showWeatherIconSheet() {
  const sheet = makeSheet(WEATHER_ICON_KINDS.length + 1);
  sheet.append(document.createElement("span"));
  WEATHER_ICON_KINDS.forEach((kind) => sheet.append(makeLabel(kind)));
  sheet.append(makeLabel("day"));
  WEATHER_ICON_KINDS.forEach((kind) => sheet.append(makeBigWeatherIcon(kind, false)));
  sheet.append(makeLabel("night"));
  WEATHER_ICON_KINDS.forEach((kind) => sheet.append(makeBigWeatherIcon(kind, true)));
}

// The favicon of a season in one look, as a PNG data URL.
function makeFaviconUrl(season, look) {
  const iconCanvas = document.createElement("canvas");
  iconCanvas.width = ICON_GRID_SIZE;
  iconCanvas.height = ICON_GRID_SIZE;
  const picture = makeIconPicture({ season, leftLight: look.leftLight, rightLight: look.rightLight });
  drawIconPicture(iconCanvas.getContext("2d"), picture);
  return iconCanvas.toDataURL("image/png");
}

// One favicon look: the picture 6 times its size, and under it the same picture at its real sizes.
function makeFaviconCell(season, look) {
  const url = makeFaviconUrl(season, look);
  const cell = document.createElement("div");
  cell.className = "favicon-cell";

  const bigIcon = document.createElement("img");
  bigIcon.className = "big-favicon";
  bigIcon.src = url;
  bigIcon.alt = `The icon in ${season}, ${look.name}`;
  cell.append(bigIcon);

  const realSizes = document.createElement("div");
  FAVICON_REAL_SIZES.forEach((size) => {
    const smallIcon = document.createElement("img");
    smallIcon.src = url;
    smallIcon.width = size;
    smallIcon.height = size;
    smallIcon.alt = "";
    realSizes.append(smallIcon);
  });
  cell.append(realSizes);
  return cell;
}

// A row with the names of the looks, then a row for each season, with its name in front.
function showFaviconSheet() {
  const sheet = makeSheet(FAVICON_LOOKS.length + 1);
  sheet.append(document.createElement("span"));
  FAVICON_LOOKS.forEach((look) => sheet.append(makeLabel(look.name)));
  SEASONS.forEach((season) => {
    sheet.append(makeLabel(season));
    FAVICON_LOOKS.forEach((look) => sheet.append(makeFaviconCell(season, look)));
  });
}

if (getTestValue("icons") !== null) {
  showWeatherIconSheet();
}
if (getTestValue("favicon") !== null) {
  showFaviconSheet();
}
