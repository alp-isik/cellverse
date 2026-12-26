// Asks YouTube which live films still play, and names the ones that do not, with the other live films of their channel. It changes no
// file. The key is for the YouTube Data API:
//
//   YOUTUBE_KEY=... in a file .env, then: node --env-file=.env tools/check-films.js
import moreFilms from "../src/films/more-films.json" with { type: "json" };
import { FILMS, toFilm } from "../src/films/films.js";
import { findDeadFilms, printDeadFilms } from "./youtube-state.js";

const films = [
  ...FILMS,
  ...moreFilms.map(([youtube, name, , , , , by]) => toFilm({ id: name, youtube, by })),
];

if (!process.env.YOUTUBE_KEY) {
  throw new Error(
    "The key YOUTUBE_KEY is missing. The first lines of this file say how to give it.",
  );
}

const dead = await findDeadFilms(films);
await printDeadFilms(dead, films);
console.log(`${films.length - dead.length} of ${films.length} films play.`);
