// "No postcard of Berlin yet. This is its real sky." in the title, at a place with no painting. It has the line first. Where the
// clock of the place is another one, the hours between them have it after some seconds, like the name of a scene goes.

import { hasOtherClock } from "./hours-ahead.js";
import { getNoPostcardText, isSceneNameTime } from "./scene-name.js";
import { addTitlePart } from "./title-extra.js";

const note = document.createElement("span");
note.id = "no-postcard";
note.className = "title-line";
// A screen reader hears it once, in place of the name of a scene (see scene-name.js).
note.setAttribute("aria-hidden", "true");

let shownText = null;

// On a narrow screen the line breaks between its 2 sentences.
function setText(text) {
  const [first, second] = text.split(/ (?=This is)/).map((sentence) => {
    const part = document.createElement("span");
    part.textContent = sentence;
    return part;
  });
  note.replaceChildren(first, " ", second);
  shownText = text;
}

function isWanted() {
  const text = getNoPostcardText();
  if (text !== null && text !== shownText) {
    setText(text);
  }
  return text !== null && (isSceneNameTime() || !hasOtherClock());
}

addTitlePart({ order: 3, element: note, isWanted });
