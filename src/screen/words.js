// The words at the bottom of the page: what this is, or a place with its clock and its weather, and for a camera the age of its
// picture. Everything has its room from the start, so nothing moves when an answer comes.
import { createWeatherWatch } from "../data/weather.js";
import { isFilm } from "../films/films.js";
import { formatKm, nameAlone } from "../places/places.js";
import { formatAge, formatTime } from "./clock.js";
import { showCameraCredit } from "./credits.js";
import { createTemperature } from "./temperature.js";

const get = (id) => document.getElementById(id);
const [title, spot, note] = ["title", "spot", "note"].map(get);
const [factTime, factWeather, factAge] = ["fact-time", "fact-weather", "fact-age"].map(get);
const [ageStart, ageEnd] = factAge.querySelectorAll("span");

const HOUR_MS = 60 * 60 * 1000;
// Some cameras take a picture each hour.
const OLD_MS = 2 * HOUR_MS;
const FADE_MS = 260;
const HERE_KM = 1;
// So long the age of the picture waits for the weather, which stands before it.
const WAIT_MS = 1500;
const NO_NETWORK = ["No network. It goes on by itself."];

// The camera or the place that the words tell about, or null for the whole globe.
let here = null;
// { takenAtMs, loadedAtMs } of the picture on the screen.
let picture = null;
// True as soon as the weather came, or did not come.
let isWeatherHere = false;
let cameAtMs = 0;
// What the note says as long as there is a network: texts and links.
let noteParts = [];
let shownParts = [];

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

// In two parts: a phone shows only the second one.
function getAgeWords(now) {
  const { takenAtMs, loadedAtMs } = picture;
  if (takenAtMs === null) {
    return [`loaded ${formatAge(now - loadedAtMs)}, `, "age unknown"];
  }
  const isOld = now - takenAtMs > OLD_MS;
  return [isOld ? "an old picture, taken " : "taken ", formatAge(now - takenAtMs)];
}

// Each fact in a frame of its own: 07:13 | 14 °C mostly clear | taken 2 minutes ago. The age waits a bit for the weather, so it does
// not move.
function showFacts() {
  const now = new Date();
  const isWaiting = !isWeatherHere && now.getTime() - cameAtMs < WAIT_MS;
  setText(factTime, formatTime(now, here.zone));
  factTime.hidden = factTime.textContent === "";
  factAge.hidden = picture === null || isWaiting;
  if (!factAge.hidden) {
    const [start, end] = getAgeWords(now.getTime());
    setText(ageStart, start);
    setText(ageEnd, end);
  }
}

// The first weather of a place comes softly, together with the age after it.
function showWeather(answer) {
  const isFirst = factWeather.hidden && answer !== null;
  isWeatherHere = true;
  factWeather.hidden = answer === null;
  factWeather.replaceChildren(
    ...(answer === null ? [] : [createTemperature(answer.degrees), ` ${answer.words}`]),
  );
  showFacts();
  if (isFirst) {
    [factWeather, factAge].forEach((part) => part.animate({ opacity: [0, 1] }, FADE_MS));
  }
}

const weather = createWeatherWatch(showWeather);

// Runs each second. Who stays for hours sees the weather of now too.
export function updateWords() {
  if (here !== null) {
    showFacts();
    weather.update();
  }
}

// At a camera or a place nothing new can come without a network, so that stands there in place of the note.
function updateNote() {
  const isCutOff = here !== null && navigator.onLine === false;
  const parts = isCutOff ? NO_NETWORK : noteParts;
  if (parts !== shownParts) {
    shownParts = parts;
    note.replaceChildren(...parts);
  }
}

addEventListener("online", updateNote);
addEventListener("offline", updateNote);

export function showNote(text) {
  noteParts = text === "" ? [] : [text];
  updateNote();
}

export function showSpot(text) {
  setText(spot, text);
}

export function showGlobeWords() {
  here = null;
  weather.watch(null);
  document.body.classList.remove("is-at-place");
  showTitle("Meanwhile", "Meanwhile");
  showNote("");
}

// The words wait for the camera of a shared address (index.html). When it cannot show, they say why.
const stopWaiting = () => document.documentElement.classList.remove("is-opening");

export function showNoCameras() {
  stopWaiting();
  showNote("The cameras did not load. Reload to try again.");
}

// For a browser that cannot draw on the graphics card.
export function showNoGlobe() {
  stopWaiting();
  document.body.classList.add("has-no-globe");
  setText(
    get("hint"),
    "This browser cannot draw the globe. Turn on graphics acceleration (WebGL) in its settings, or try another browser.",
  );
}

function showHere(place, spotText) {
  here = place;
  picture = null;
  isWeatherHere = false;
  cameAtMs = Date.now();
  factWeather.hidden = true;
  showTitle(nameAlone(place), `Meanwhile ${nameHere(place)}`);
  setText(spot, spotText);
  showNote("");
  weather.watch(place);
  showFacts();
}

export function showCameraWords(camera) {
  document.body.classList.remove("is-at-place");
  showCameraCredit(camera);
  showHere(camera, camera.spot);
}

// A place without a camera of its own, and the way to the nearest one: "Nearest camera: Hanko, 1,900 km away."
// nearest: { camera, km }, or undefined without the list of the cameras.
export function showPlaceWords(place, spotText, nearest) {
  document.body.classList.add("is-at-place");
  showHere(place, spotText);
  if (nearest === undefined) {
    return;
  }
  const { camera, km } = nearest;
  const link = document.createElement("a");
  link.href = `#${camera.id}`;
  link.textContent = nameAlone(camera);
  noteParts = [
    isFilm(camera) ? "Nearest live video: " : "Nearest camera: ",
    link,
    km < HERE_KM ? ", here." : `, ${formatKm(km)} away.`,
  ];
  updateNote();
}

export function showPictureTime(nextPicture) {
  picture = nextPicture;
  updateWords();
}
