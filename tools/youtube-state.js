// Asks the YouTube Data API which live videos still play. The key comes only from the environment, and stands in no error.
const API = "https://www.googleapis.com/youtube/v3/";
const ANSWER_MS = 20000;
// So many ids fit into one question.
const MOST_IDS = 50;

async function ask(what, options) {
  const response = await fetch(`${API}${what}?${new URLSearchParams(options)}`, {
    headers: { "X-Goog-Api-Key": process.env.YOUTUBE_KEY },
    signal: AbortSignal.timeout(ANSWER_MS),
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

function findProblem(video) {
  if (video === undefined) {
    return "is gone";
  }
  if (video.snippet.liveBroadcastContent !== "live") {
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

// films: { id, youtube, source } of each. Gives { film, problem, channelId } of each one that does not play. channelId is null for a
// video that is gone: YouTube does not say any more whose it was.
export async function findDeadFilms(films) {
  const videos = new Map(
    (await askVideos(films.map(({ youtube }) => youtube))).map((v) => [v.id, v]),
  );
  return films
    .map((film) => {
      const video = videos.get(film.youtube);
      return { film, problem: findProblem(video), channelId: video?.snippet.channelId ?? null };
    })
    .filter(({ problem }) => problem !== null);
}

// Names the dead films. When the channel of one sends other live films now, their ids stand under it: often it is the same camera with
// a new id.
export async function printDeadFilms(dead, films) {
  const used = new Set(films.map(({ youtube }) => youtube));
  for (const { film, problem, channelId } of dead) {
    console.log(`${film.id} (${film.youtube}, ${film.source.name}) ${problem}`);
    // A channel can hide its list. The other films still count.
    const others = channelId === null ? [] : await findLiveOfChannel(channelId).catch(() => []);
    for (const other of others.filter(({ id }) => !used.has(id))) {
      console.log(`  live now: ${other.id} ${other.snippet.title}`);
    }
  }
}
