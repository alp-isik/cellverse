// The line that says who made what is on the screen.
import { isFilm } from "../films/films.js";
import { isWindy } from "../windy/windy.js";

const get = (id) => document.getElementById(id);

const FADE_MS = 260;
// The line waits so long for the day of the clouds, which stands in it.
const WAIT_MS = 3000;

// The line comes with the day of the clouds. When that is late the line comes without it, and the day follows with a short fade.
export function startGlobeCredit() {
  const [line, dayText] = [get("globe-credit"), get("cloud-day")];
  const show = () => line.classList.add("is-ready");
  const timer = setTimeout(show, WAIT_MS);
  // day: 2026-12-24, or null without clouds.
  return function showCloudDay(day) {
    clearTimeout(timer);
    dayText.textContent = day === null ? "" : ` and clouds of ${day}`;
    // From near nobody sees the clouds, nor their day.
    const isLate = line.classList.contains("is-ready");
    if (isLate && dayText.offsetWidth > 0) {
      get("earth-credit").animate({ opacity: [0, 1] }, FADE_MS);
    }
    show();
  };
}

function setLink(element, text, address) {
  element.textContent = text;
  element.href = address;
}

// Names the source of a camera, and says it when the app does not show the whole picture: the license asks for that. The link goes to
// the page of the camera itself when the source asks for that.
export function showCameraCredit(camera) {
  const { source, page, crop } = camera;
  // Windy asks for words of its own.
  get("picture-credit").hidden = isWindy(camera);
  get("windy-picture-credit").hidden = !isWindy(camera);
  get("picture-kind").textContent = isFilm(camera) ? "Live video" : "Picture";
  setLink(get("picture-source"), source.name, page ?? source.link);
  setLink(get("picture-license"), source.license, source.licenseLink);
  get("picture-crop").textContent = crop === undefined ? "" : ", cropped";
}
