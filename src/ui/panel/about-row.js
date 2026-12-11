// The About row of the settings tab (see panel.js): a button that shows who made the clock and the
// data sources in place of the settings, and the settings again. In place, not under them: the
// credits and the settings together are taller than the Scene tab, and all tabs share one height.

const aboutButton = document.getElementById("about-button");
const settingsList = document.getElementById("settings-list");
const aboutCredits = document.getElementById("about-credits");

// Key I opens About, key O closes it (see handleKey in panel.js).
export function setAboutOpen(isOpen) {
  // A button of the settings that hides would take the keyboard focus with it.
  const hadFocus = settingsList.contains(document.activeElement);
  aboutButton.setAttribute("aria-expanded", String(isOpen));
  settingsList.hidden = isOpen;
  aboutCredits.hidden = !isOpen;
  if (hadFocus && isOpen) {
    aboutButton.focus();
  }
}

function isAboutOpen() {
  if (aboutButton.getAttribute("aria-expanded") === "true") {
    return true;
  }
  return false;
}

export function startAboutRow() {
  aboutButton.addEventListener("click", () => setAboutOpen(!isAboutOpen()));
}
