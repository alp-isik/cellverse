// The Quality row behind More in the menu: how fine the paintings are (see painted/painted-settings.js).

import { getPickedQuality, pickQuality } from "../../painted/painted-settings.js";
import { getShownQuality } from "../../painted/painted-pictures.js";

const buttons = document.querySelectorAll("[data-quality]");

function showQuality() {
  const shown = getShownQuality();
  buttons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.quality === shown));
  });
}

export function startQualityRow() {
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      pickQuality(button.dataset.quality);
      showQuality();
    });
  });
  showQuality();
  // Without the graphics card only the coarse picture is fast enough, so there is no pick.
  if (getPickedQuality() !== getShownQuality()) {
    const fine = document.querySelector('[data-quality="fine"]');
    fine.disabled = true;
    fine.title = "This browser draws without the graphics card, so only the sky shows";
  }
}
