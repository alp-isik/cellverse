// "10 hours ahead of you" in the title: how far the clock of the shown place is from the clock of the visitor's device. It says
// nothing where both clocks are the same.

import { getPageTime, getShownUtcOffsetMinutes } from "../core/time.js";
import { addTitlePart } from "./title-extra.js";

const QUARTERS = ["", "¼", "½", "¾"];

// 330 is "5½ hours ahead of you", -60 "1 hour behind you", 30 "30 minutes ahead of you" and 0 "".
export function getHoursAheadText(minutes) {
  const size = Math.abs(minutes);
  if (size === 0) {
    return "";
  }
  const hours = `${Math.floor(size / 60)}${QUARTERS[Math.floor((size % 60) / 15)]}`;
  const amount = size < 60 ? `${size} minutes` : `${hours} ${size === 60 ? "hour" : "hours"}`;
  return `${amount} ${minutes > 0 ? "ahead of" : "behind"} you`;
}

const note = document.createElement("span");
note.id = "hours-ahead";
note.className = "title-line";

export function hasOtherClock() {
  const now = getPageTime();
  const text = getHoursAheadText(getShownUtcOffsetMinutes(now) + now.getTimezoneOffset());
  if (note.textContent !== text) {
    note.textContent = text;
  }
  return text !== "";
}

addTitlePart({ order: 4, element: note, isWanted: hasOtherClock });
