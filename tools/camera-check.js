// Checks all live videos and picture cameras, prints what it found, and gives the new down.json, or the last one without what works again, when
// the new one cannot be right.
import { EMPTY, hidesTooMuch, isSourceOut, keepLastDown, makeDownList } from "./down-list.js";
import { lookAtPictures } from "./picture-state.js";
import { findDeadFilms, printDeadFilms } from "./youtube-state.js";

const ANSWER_MS = 20000;
const MOST_EXAMPLES = 4;

// Without an address, or when nothing useful comes back, it starts empty.
export async function loadLast(address) {
  try {
    const response = await fetch(address, { signal: AbortSignal.timeout(ANSWER_MS) });
    const { checkedAt, hidden, failing } = await response.json();
    return Array.isArray(hidden) && failing ? { checkedAt, hidden, failing } : EMPTY;
  } catch {
    return EMPTY;
  }
}

async function checkFilms(films) {
  const source = { name: "YouTube", ids: films.map(({ id }) => id), hidesAtOnce: true };
  if (!process.env.YOUTUBE_KEY) {
    console.log("No YOUTUBE_KEY: the live videos keep their last state.");
    return { ...source, problems: new Map() };
  }
  try {
    const dead = await findDeadFilms(films);
    const problems = new Map(films.map(({ id }) => [id, null]));
    for (const { film, problem } of dead) {
      problems.set(film.id, problem);
    }
    await printDeadFilms(dead, films);
    return { ...source, problems };
  } catch (error) {
    console.log(`The live videos keep their last state. ${error.message}`);
    return { ...source, problems: new Map() };
  }
}

// So many of a list, spread over all of it.
const takeSome = (list, most) =>
  list.length <= most
    ? list
    : Array.from({ length: most }, (_, i) => list[Math.floor((i * list.length) / most)]);

async function checkPictures(cameras, mostOfSource) {
  const sources = [...Map.groupBy(cameras, ({ source }) => source.name)];
  const asked = sources.flatMap(([, group]) => takeSome(group, mostOfSource));
  const problems = await lookAtPictures(asked);
  return sources.map(([name, group]) => {
    const ids = group.map(({ id }) => id);
    const known = ids.filter((id) => problems.has(id)).map((id) => [id, problems.get(id)]);
    return { name, ids, problems: new Map(known), hidesAtOnce: false };
  });
}

function printSource({ name, problems }) {
  const failing = [...problems].filter(([, problem]) => problem !== null);
  if (failing.length === 0) {
    return;
  }
  const end = isSourceOut(problems) ? ". Too many: all keep their last state" : "";
  console.log(`${name}: ${failing.length} of ${problems.size} fail${end}`);
  for (const [problem, group] of Map.groupBy(failing, ([, problem]) => problem)) {
    const examples = group.slice(0, MOST_EXAMPLES).map(([id]) => id);
    console.log(`  ${group.length} ${problem}: ${examples.join(", ")}`);
  }
}

// lists: { pictures, films }. mostOfSource: ask only so many cameras of each source.
export async function checkCameras({ pictures, films }, last, now, mostOfSource = Infinity) {
  // A camera without a picture has only a video of its own, and nobody asks for it here.
  const cameras = pictures.filter(({ fullPicture }) => fullPicture !== null);
  const [ofFilms, ofPictures] = await Promise.all([
    checkFilms(films),
    checkPictures(cameras, mostOfSource),
  ]);
  const sources = [ofFilms, ...ofPictures];
  sources.forEach(printSource);
  const down = makeDownList(sources, last, now);
  if (hidesTooMuch(down, films, cameras)) {
    const kept = keepLastDown(down, last);
    // GitHub shows a line that starts like this on the page of the job.
    console.log(
      `::warning::The check would hide ${down.hidden.length}: that is too much, so it hides nothing new. ${kept.hidden.length} stay hidden, ${last.hidden.length - kept.hidden.length} show again.`,
    );
    return kept;
  }
  console.log(
    `${Object.keys(down.failing).length} fail, ${down.hidden.length} of ${films.length + cameras.length} are hidden.`,
  );
  return down;
}
