// The round button beside the menu button that turns the sound on and off (see painted/sound.js). It is off at every start: a
// browser gives sound only after a click. The key A does the same (see menu/menu.js).

import { isSoundOn, setSoundOn } from "../painted/sound.js";

const button = document.getElementById("sound-button");

export function toggleSound() {
  setSoundOn(!isSoundOn());
  button.setAttribute("aria-pressed", String(isSoundOn()));
}

button.addEventListener("click", toggleSound);
