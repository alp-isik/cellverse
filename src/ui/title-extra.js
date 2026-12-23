// The one extra line of the title, beside the weather, or over the time where the window is narrow (see title.css). Never more
// than one shows, so the title stays calm: the part with the lowest order that has something to say. With ?menu=off there is none.

import { getTestValue } from "../core/test-values.js";

const slot = document.getElementById("title-extra");
const parts = [];

function showFirstPart() {
  const shown =
    getTestValue("menu") === "off" ? undefined : parts.find(({ isWanted }) => isWanted());
  parts.forEach((part) => {
    part.element.hidden = part !== shown;
  });
}

// part: { order, element, isWanted }. isWanted() is asked a few times a second.
export function addTitlePart(part) {
  parts.push(part);
  parts.sort((first, second) => first.order - second.order);
  slot.append(part.element);
  showFirstPart();
}

setInterval(showFirstPart, 250);
