// About, behind More in the menu: a button that shows who made the page and where the data comes from, in place of the settings.

const aboutButton = document.getElementById("about-button");
const settingsList = document.getElementById("settings-list");
const aboutCredits = document.getElementById("about-credits");

export function setAboutOpen(isOpen) {
  aboutButton.setAttribute("aria-expanded", String(isOpen));
  settingsList.hidden = isOpen;
  aboutCredits.hidden = !isOpen;
}

export function startAboutRow() {
  aboutButton.addEventListener("click", () => setAboutOpen(aboutCredits.hidden));
}
