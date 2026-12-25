// The words at the bottom of the page: what this is, or the place of the camera with its clock, its weather and the age of the
// picture. Everything has its room from the start, so nothing moves when an answer comes.
import { getWeather } from "../data/weather.js";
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
const OLD_MS = HOUR_MS;

let camera = null;
let takenAtMs = null;

function setText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function getAgeText(now) {
  if (takenAtMs === null) {
    return "";
  }
  const old = now - takenAtMs > OLD_MS ? "This picture is old. It was taken" : "Taken";
  return `${old} ${formatAge(now - takenAtMs)}`;
}

// Runs each second.
export function updateWords() {
  if (camera !== null) {
    const now = new Date();
    setText(clock, formatTime(now, camera.zone));
    setText(age, getAgeText(now.getTime()));
  }
}

export function showNote(text) {
  setText(note, text);
}

export function showGlobeWords() {
  camera = null;
  setText(title, "Meanwhile");
  document.title = "Meanwhile";
  showNote("");
}

export async function showCameraWords(nextCamera) {
  camera = nextCamera;
  takenAtMs = null;
  setText(title, `Meanwhile in ${camera.name}`);
  document.title = `Meanwhile in ${camera.name}`;
  setText(spot, camera.spot);
  showCameraCredit(camera);
  setText(weather, "");
  showNote("");
  updateWords();
  const answer = await getWeather(nextCamera);
  if (camera === nextCamera && answer !== null) {
    setText(weather, `${answer.temperature} ${answer.words}`);
  }
}

export function showPictureTime(ms) {
  takenAtMs = ms;
  updateWords();
}
