// The Season row of the menu. A pick moves the page date to a day of that season. With ?season= in the address, the page date
// moves too, also without the menu. Only the seasons that the place has can be picked.

import { getTestValue, pickTestValue } from "../../core/test-values.js";
import {
  getCurrentHour,
  getDateAtHour,
  getPageTime,
  getShownDate,
  isHourOfNow,
  resetPageTime,
  setPageTime,
  toShownTime,
} from "../../core/time.js";
import { getSeasonInView } from "../../world/camera.js";
import { placeHasSeason } from "../../world/season.js";
import { getMiddleMonthOfSeason, getTestSeason } from "../../world/sky/sun.js";

const seasonButtons = document.querySelectorAll("[data-season]");
// The season and the month the page date was last moved to for ?season= (see followTestSeason).
let seasonDateKey = "";

// Moves the page date to the 15th of the middle month of a season at the place (see getMiddleMonthOfSeason in sun.js), at the
// same time of day. Then the date in the menu belongs to the season. The hour of now is read from the real clock: a jump leaves out
// the part of a second, and after some jumps the page would no longer be at the hour of now.
function jumpToSeasonDate(season) {
  const now = getPageTime();
  const hour = getCurrentHour(isHourOfNow() ? new Date() : now);
  const year = toShownTime(now).getFullYear();
  const month = getMiddleMonthOfSeason(season);
  setPageTime(getShownDate(year, month, 15, hour));
  seasonDateKey = season + " " + month;
}

// The middle month of a season changes when the place or its climate comes in, so this runs a few times a second. It moves the
// date only when the season or its month changed, so the visitor can still move the time.
function followTestSeason() {
  const season = getTestSeason();
  if (season === null) {
    seasonDateKey = "";
    return;
  }
  if (season + " " + getMiddleMonthOfSeason(season) !== seasonDateKey) {
    jumpToSeasonDate(season);
  }
}

// Picking a season ends the tour. A season the place does not have has no button, and its key does nothing.
export function setSeason(season) {
  if (!placeHasSeason(season)) {
    return;
  }
  pickTestValue("tour", null);
  pickTestValue("season", season);
  jumpToSeasonDate(season);
  showSeasonRow();
}

// A picked season that the place does not have, like winter after a flight to Singapore, goes back to the real one, and its date
// to the one of today, at the same hour. At the hour of now, that is now.
export function dropSeasonThePlaceLacks() {
  if (getTestValue("season") !== null && !placeHasSeason(getTestSeason())) {
    pickTestValue("season", null);
    if (isHourOfNow()) {
      resetPageTime();
      return;
    }
    setPageTime(getDateAtHour(new Date(), getCurrentHour(getPageTime())));
  }
}

// Lights the season that shows.
export function showSeasonRow() {
  const shownSeason = getSeasonInView(getPageTime());
  seasonButtons.forEach((button) => {
    const { season } = button.dataset;
    button.hidden = !placeHasSeason(season);
    button.setAttribute("aria-pressed", String(season === shownSeason));
  });
}

export function startSeasonRow() {
  seasonButtons.forEach((button) => {
    button.addEventListener("click", () => setSeason(button.dataset.season));
  });
}

followTestSeason();
setInterval(followTestSeason, 200);
