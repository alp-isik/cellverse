// The words at the bottom of the page: what this is, or a place with its clock and its weather, and for a camera the age of its
// picture. Everything has its room from the start, so nothing moves when an answer comes.
import { KEEP_MS, getWeather } from "../data/weather.js";
import { formatKm } from "../places/places.js";
import { formatAge, formatTime } from "./clock.js";
import { showCameraCredit } from "./credits.js";

const get = (id) => document.getElementById(id);
const [title, clock, weather, spot, age, note] = [
  "title",
  "clock",
  "weather",
  "spot",
  "age",
  "note",
].map(get);

const HOUR_MS = 60 * 60 * 1000;
// Some cameras take a picture each hour.
const OLD_MS = 2 * HOUR_MS;

// The camera or the place that the words tell about, or null for the whole globe.
let here = null;
// { takenAtMs, loadedAtMs } of the picture on the screen.
let picture = null;
let weatherAskedAtMs = 0;

// "in Rovaniemi", or "at Kilauea" for a camera that has its own word.
export const nameHere = ({ before = "in", name }) => `${before} ${name}`;

function setText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function getAgeText(now) {
  if (picture === null) {
    return "";
  }
  const { takenAtMs, loadedAtMs } = picture;
  if (takenAtMs === null) {
    return `Loaded ${formatAge(now - loadedAtMs)}. Time taken: unknown.`;
  }
  const old = now - takenAtMs > OLD_MS ? "This picture is old. It was taken" : "Taken";
  return `${old} ${formatAge(now - takenAtMs)}`;
}

async function showWeather() {
  const place = here;
  weatherAskedAtMs = Date.now();
  const answer = await getWeather(place);
  if (here === place) {
    setText(weather, answer === null ? "" : `${answer.temperature} ${answer.words}`);
  }
}

// Runs each second. Who stays for hours sees the weather of now too.
export function updateWords() {
  if (here !== null) {
    const now = new Date();
    setText(clock, formatTime(now, here.zone));
    setText(age, getAgeText(now.getTime()));
    if (!document.hidden && now.getTime() - weatherAskedAtMs >= KEEP_MS) {
      showWeather();
    }
  }
}

export function showNote(text) {
  setText(note, text);
}

export function showGlobeWords() {
  here = null;
  setText(title, "Meanwhile");
  document.title = "Meanwhile";
  document.body.classList.remove("is-at-place");
  showNote("");
}

// For a browser that cannot draw on the graphics card.
export function showNoGlobe() {
  document.body.classList.add("has-no-globe");
  document.body.classList.remove("is-home");
  setText(
    get("hint"),
    "This browser cannot draw the globe. Turn on graphics acceleration (WebGL) in its settings, or try another browser.",
  );
}

function showHere(place, spotText) {
  here = place;
  picture = null;
  setText(title, `Meanwhile ${nameHere(place)}`);
  document.title = title.textContent;
  setText(spot, spotText);
  setText(weather, "");
  showNote("");
  showWeather();
  updateWords();
}

export function showCameraWords(camera) {
  document.body.classList.remove("is-at-place");
  showCameraCredit(camera);
  showHere(camera, camera.spot);
}

// A place without a camera of its own, and the way to the nearest one: "The nearest camera is in Hanko, 1,900 km away."
export function showPlaceWords(place, spotText, { camera, km }) {
  document.body.classList.add("is-at-place");
  showHere(place, spotText);
  const link = document.createElement("a");
  link.href = `#${camera.id}`;
  link.textContent = camera.name;
  note.replaceChildren(
    `The nearest camera is ${camera.before ?? "in"} `,
    link,
    `, ${formatKm(km)} away.`,
  );
}

export function showPictureTime(nextPicture) {
  picture = nextPicture;
  updateWords();
}
