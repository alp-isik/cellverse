// The line that says who made what is on the screen.
import { isFilm } from "../films/films.js";

const get = (id) => document.getElementById(id);

// The line waits until it is known if there are clouds, and of which day, so it does not jump. day: 2026-12-24, or null without clouds.
export function showGlobeCredit(day) {
  get("cloud-day").textContent = day === null ? "" : ` and clouds of ${day}`;
  get("globe-credit").classList.add("is-ready");
}

function setLink(element, text, address) {
  element.textContent = text;
  element.href = address;
}

// Names the source of a camera, and says it when the app does not show the whole picture: the license asks for that. The link goes to
// the page of the camera itself when the source asks for that.
export function showCameraCredit(camera) {
  const { source, page, crop } = camera;
  get("picture-kind").textContent = isFilm(camera) ? "Live video" : "Picture";
  setLink(get("picture-source"), source.name, page ?? source.link);
  setLink(get("picture-license"), source.license, source.licenseLink);
  get("picture-crop").textContent = crop === undefined ? "" : ", cropped";
}
