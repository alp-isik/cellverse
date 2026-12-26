// The sharp parts of the Earth as pictures. The land from NASA (500 m a pixel) and its city lights are our own files. Nearer than
// that comes Sentinel-2 cloudless of 2016 by EOX (CC BY 4.0). The browser unpacks the pictures beside the page, so the globe keeps
// moving.
import { TILE_PIXELS } from "../globe/earth/tile-math.js";

const LAND = "./globe/land/";
// Ready-made pictures of half a part. Its service also joins them to larger ones, but it sends each answer at only about 100 KB a
// second, so many small ones at a time come much sooner.
const DEEP = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/";
const HALF = TILE_PIXELS / 2;
const QUARTERS = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
];
// The last files stay in memory, still packed, so a way back loads nothing: about 8 MB.
const MOST_FILES = 600;
// A file that is not here by then counts as failed, or it would keep its place for good. On a slow line many come side by side, so each
// one takes long.
const ANSWER_MS = 30000;

// Safari before 17.4 cannot join two signals. There only the one of the view counts.
function addLimit(signal) {
  const limit = AbortSignal.timeout(ANSWER_MS);
  return signal === undefined ? limit : (AbortSignal.any?.([signal, limit]) ?? signal);
}

const files = new Map();
let landList = null;

async function getFile(address, signal, cache = "default") {
  let file = files.get(address);
  if (file === undefined) {
    const answer = await fetch(address, { signal: addLimit(signal), cache });
    if (!answer.ok) {
      const error = new Error(`${address} answered ${answer.status}`);
      throw Object.assign(error, { status: answer.status });
    }
    file = await answer.blob();
  }
  // The newest stands last.
  files.delete(address);
  files.set(address, file);
  if (files.size > MOST_FILES) {
    files.delete(files.keys().next().value);
  }
  return file;
}

// The worker answers in any order, so each question has a number.
const waiting = new Map();
let worker = null;
let lastId = 0;

// Without its worker no answer comes any more. The next question starts a new one.
function dropWorker() {
  worker.terminate();
  worker = null;
  for (const { reject } of waiting.values()) {
    reject(new Error("The worker of the land stopped"));
  }
  waiting.clear();
}

function startWorker() {
  worker = new Worker(new URL("./land-worker.js", import.meta.url), { type: "module" });
  worker.addEventListener("message", ({ data: { id, pictures } }) => {
    const { resolve, reject } = waiting.get(id);
    waiting.delete(id);
    if (pictures === null) {
      reject(new Error("A part of the land is not a picture"));
    } else {
      resolve(pictures);
    }
  });
  worker.addEventListener("error", dropWorker);
}

// Gives the land and the lights of a file.
function unpack(file) {
  if (worker === null) {
    startWorker();
  }
  return new Promise((resolve, reject) => {
    lastId += 1;
    waiting.set(lastId, { resolve, reject });
    worker.postMessage({ id: lastId, file });
  });
}

// A file that cannot be read must not stay in memory, or each new try would read it again.
async function readFile(address, signal, read) {
  const file = await getFile(address, signal);
  try {
    return await read(file);
  } catch (error) {
    files.delete(address);
    throw error;
  }
}

const readList = async (file) => JSON.parse(await file.text());

// The parts with land. The others are open sea, and there is nothing to load.
async function hasLand({ level, row, column }) {
  landList ??= readFile(`${LAND}tiles.json`, undefined, readList);
  try {
    return (await landList)[level.zoom][row][column] === "1";
  } catch (error) {
    landList = null;
    throw error;
  }
}

async function loadLand(tile, signal) {
  if (!(await hasLand(tile))) {
    return null;
  }
  const { level, row, column } = tile;
  const address = `${LAND}${level.zoom}/${row}-${column}.webp`;
  const [picture, lights] = await readFile(address, signal, unpack);
  return { pictures: [{ picture, x: 0, y: 0 }], lights };
}

async function getPicture(address, signal) {
  const file = await getFile(address, signal);
  try {
    return await createImageBitmap(file);
  } catch {
    // When many pictures come at once, the service sometimes cuts one off after 15 KB, with no error. It must not stay in memory.
    files.delete(address);
    return createImageBitmap(await getFile(address, signal, "reload"));
  }
}

async function loadDeep({ level, row, column }, signal) {
  const pictures = await Promise.all(
    QUARTERS.map(async ([right, down]) => {
      const place = `${level.zoom + 1}/${2 * row + down}/${2 * column + right}`;
      const picture = await getPicture(`${DEEP}${place}.jpg`, signal);
      return { picture, x: right * HALF, y: down * HALF };
    }),
  );
  return { pictures, lights: null };
}

// Gives { pictures, lights }: the pictures that fill the part, and its city lights or null. It gives null for open sea.
export const loadTile = (tile, signal) =>
  tile.level.source === "land" ? loadLand(tile, signal) : loadDeep(tile, signal);
