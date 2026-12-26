// The cameras and live videos that do not work today. A daily check writes their addresses into down.json next to the page:
// { "hidden": ["live-tallinn", "road-norway-0329002-1"] }. The page leaves them out of all lists.
import { FILMS } from "../films/films.js";
import { looksLikeMoreFilm } from "../films/more-films.js";
import { findRoadCountry } from "./roads/roads.js";

// The first dots wait no longer for the file.
const MOST_WAIT_MS = 1000;

// The dev server answers with a page when a file is not there, and that is no JSON.
async function readDown() {
  const answer = await fetch("down.json");
  if (!answer.ok) {
    throw new Error(`down.json: ${answer.status}`);
  }
  const { hidden } = await answer.json();
  return new Set(hidden.filter((address) => typeof address === "string"));
}

// Asks for the file at once. Gives a function that waits a moment for the addresses. Without a good answer none is down: a camera that
// shows nothing is better than a globe without cameras.
export function askForDown() {
  const down = readDown().catch(() => new Set());
  return () =>
    Promise.race([
      down,
      new Promise((resolve) => setTimeout(() => resolve(new Set()), MOST_WAIT_MS)),
    ]);
}

// The numbers of all lists without the ones that are down. pictures: the chosen cameras. The other lists are not here yet, so the form
// of an address says if it is one of theirs.
export function countWithoutDown(counts, down, pictures) {
  const known = new Set(pictures.map(({ id }) => id));
  const best = new Set(FILMS.map(({ id }) => id));
  const addresses = [...down];
  const downPictures = addresses.filter((id) => known.has(id) || findRoadCountry(id) !== null);
  const downFilms = addresses.filter((id) => best.has(id) || looksLikeMoreFilm(id));
  return {
    all: counts.all - downPictures.length - downFilms.length,
    pictures: counts.pictures - downPictures.length,
    films: counts.films - downFilms.length,
  };
}
