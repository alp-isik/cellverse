// The words at the bottom of the page: what this is, or a place with its clock and its weather, and for a camera the age of its
// picture. Everything has its room from the start, so nothing moves when an answer comes.
import { KEEP_MS, getWeather } from "../data/weather.js";
import { isFilm } from "../films/films.js";
import { formatKm } from "../places/places.js";
import { formatAge, formatTime } from "./clock.js";
import { showCameraCredit } from "./credits.js";
import { createTemperature } from "./temperature.js";

const get = (id) => document.getElementById(id);
const [title, spot, facts, note] = ["title", "spot", "facts", "note"].map(get);
const [clock, temperature, rest] = facts.querySelectorAll("span");

const HOUR_MS = 60 * 60 * 1000;
// Some cameras take a picture each hour.
const OLD_MS = 2 * HOUR_MS;
const FADE_MS = 260;
// So long the age of the picture waits for the weather, which stands before it.
const WAIT_MS = 1500;

// The camera or the place that the words tell about, or null for the whole globe.
let here = null;
// { takenAtMs, loadedAtMs } of the picture on the screen.
let picture = null;
// { degrees, words }, or null when there is none.
let weather = null;
let isWeatherHere = false;
let weatherAskedAtMs = 0;

// "in Rovaniemi", or "at Kilauea" for a camera that has its own word.
export const nameHere = ({ before = "in", name }) => `${before} ${name}`;

function setText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

// The new words come softly, all of them together.
function showTitle(name, titleOfPage) {
  if (document.title !== titleOfPage) {
    title.textContent = name;
    document.title = titleOfPage;
    get("words").animate({ opacity: [0, 1] }, FADE_MS);
  }
}

function getAgeText(now) {
  const { takenAtMs, loadedAtMs } = picture;
  if (takenAtMs === null) {
    return `loaded ${formatAge(now - loadedAtMs)}, age unknown`;
  }
  const isOld = now - takenAtMs > OLD_MS;
  return `${isOld ? "an old picture, " : ""}taken ${formatAge(now - takenAtMs)}`;
}

// "07:13, 14 °C mostly clear, taken 2 minutes ago". The age waits a bit for the weather, so it does not move.
function showFacts() {
  const now = new Date();
  const isWaiting = !isWeatherHere && now.getTime() - weatherAskedAtMs < WAIT_MS;
  const age = picture === null || isWaiting ? null : getAgeText(now.getTime());
  const words = [weather?.words, age].filter(Boolean).join(", ");
  const time = formatTime(now, here.zone);
  setText(clock, weather === null && words === "" ? time : `${time}, `);
  setText(rest, weather === null ? words : ` ${words}`);
}

// The first weather of a place comes softly, together with the words after it.
function showWeather(answer) {
  const isFirst = !isWeatherHere && answer !== null;
  weather = answer;
  isWeatherHere = true;
  temperature.replaceChildren(...(answer === null ? [] : [createTemperature(answer.degrees)]));
  showFacts();
  if (isFirst) {
    [temperature, rest].forEach((part) => part.animate({ opacity: [0, 1] }, FADE_MS));
  }
}

async function askWeather() {
  const place = here;
  weatherAskedAtMs = Date.now();
  const answer = await getWeather(place);
  if (here === place) {
    showWeather(answer);
  }
}

// Runs each second. Who stays for hours sees the weather of now too.
export function updateWords() {
  if (here !== null) {
    showFacts();
    if (!document.hidden && Date.now() - weatherAskedAtMs >= KEEP_MS) {
      askWeather();
    }
  }
}

export function showNote(text) {
  setText(note, text);
}

export function showGlobeWords() {
  here = null;
  document.body.classList.remove("is-at-place");
  showTitle("Meanwhile", "Meanwhile");
  showNote("");
}

// For a browser that cannot draw on the graphics card.
export function showNoGlobe() {
  document.body.classList.add("has-no-globe");
  setText(
    get("hint"),
    "This browser cannot draw the globe. Turn on graphics acceleration (WebGL) in its settings, or try another browser.",
  );
}

function showHere(place, spotText) {
  here = place;
  picture = null;
  weather = null;
  isWeatherHere = false;
  temperature.replaceChildren();
  // A country is "the Netherlands" in a sentence.
  showTitle(place.name.replace(/^the /, "The "), `Meanwhile ${nameHere(place)}`);
  setText(spot, spotText);
  showNote("");
  askWeather();
  showFacts();
}

export function showCameraWords(camera) {
  document.body.classList.remove("is-at-place");
  showCameraCredit(camera);
  showHere(camera, camera.spot);
}

// A place without a camera of its own, and the way to the nearest one: "Nearest camera: Hanko, 1,900 km away."
export function showPlaceWords(place, spotText, { camera, km }) {
  document.body.classList.add("is-at-place");
  showHere(place, spotText);
  const link = document.createElement("a");
  link.href = `#${camera.id}`;
  link.textContent = camera.name;
  note.replaceChildren(
    isFilm(camera) ? "Nearest live video: " : "Nearest camera: ",
    link,
    `, ${formatKm(km)} away.`,
  );
}

export function showPictureTime(nextPicture) {
  picture = nextPicture;
  updateWords();
}
