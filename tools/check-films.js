// Asks YouTube which live films still play, and names the ones that do not. When the channel of a dead one sends other live films now,
// their ids stand under it: often it is the same camera with a new id. It changes no file. The key is for the YouTube Data API:
//
//   YOUTUBE_KEY=... in a file .env, then: node --env-file=.env tools/check-films.js
import moreFilms from "../src/films/more-films.json" with { type: "json" };
import { FILMS, toFilm } from "../src/films/films.js";

const API = "https://www.googleapis.com/youtube/v3/";
// So many ids fit into one question.
const MOST_IDS = 50;

async function ask(what, options) {
  const response = await fetch(`${API}${what}?${new URLSearchParams(options)}`, {
    headers: { "X-Goog-Api-Key": process.env.YOUTUBE_KEY },
  });
  const answer = await response.json();
  if (!response.ok) {
    throw new Error(`YouTube says: ${answer.error.message}`);
  }
  return answer.items;
}

async function askVideos(ids) {
  const videos = [];
  for (let start = 0; start < ids.length; start += MOST_IDS) {
    const id = ids.slice(start, start + MOST_IDS).join(",");
    videos.push(...(await ask("videos", { part: "snippet,status", id })));
  }
  return videos;
}

const films = [
  ...FILMS,
  ...moreFilms.map(([youtube, name, , , , , by]) => toFilm({ id: name, youtube, by })),
];

const isLive = ({ snippet }) => snippet.liveBroadcastContent === "live";

function findProblem(video) {
  if (video === undefined) {
    return "is gone";
  }
  if (!isLive(video)) {
    return "is not live";
  }
  return video.status.embeddable ? null : "may not be shown here any more";
}

// The newest films of a channel stand in a playlist, with the id of the channel in its name: "UCabc" has "UUabc".
async function findLiveOfChannel(channelId) {
  const playlistId = channelId.replace(/^UC/, "UU");
  const newest = await ask("playlistItems", {
    part: "contentDetails",
    playlistId,
    maxResults: MOST_IDS,
  });
  const videos = await askVideos(newest.map(({ contentDetails }) => contentDetails.videoId));
  return videos.filter((video) => findProblem(video) === null);
}

if (!process.env.YOUTUBE_KEY) {
  throw new Error(
    "The key YOUTUBE_KEY is missing. The first lines of this file say how to give it.",
  );
}

const videos = new Map((await askVideos(films.map((film) => film.youtube))).map((v) => [v.id, v]));
const used = new Set(videos.keys());
let count = 0;
for (const { id, youtube, source } of films) {
  const video = videos.get(youtube);
  const problem = findProblem(video);
  if (problem === null) {
    continue;
  }
  count += 1;
  console.log(`${id} (${youtube}, ${source.name}) ${problem}`);
  const others = video === undefined ? [] : await findLiveOfChannel(video.snippet.channelId);
  for (const other of others.filter((one) => !used.has(one.id))) {
    console.log(`  live now: ${other.id} ${other.snippet.title}`);
  }
}
console.log(`${films.length - count} of ${films.length} films play.`);
