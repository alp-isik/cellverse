// The sharp parts of the Earth as pictures. The land from NASA (500 m a pixel) and its city lights are our own files. Nearer than
// that comes Sentinel-2 cloudless of 2016 by EOX (CC BY 4.0). The browser unpacks the pictures beside the page, so the globe keeps
// moving.
import { TILE_PIXELS } from "../globe/earth/tile-math.js";

const LAND = "./globe/land/";
// Its WMTS has only pictures of 256 pixels. Its WMS puts 16 of them together, so a square of four parts is one question.
const DEEP =
  "https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless_3857&styles=&srs=EPSG:900913&format=image/jpeg";
// Half the width of the world on that map, in meters.
const HALF_WORLD = 20037508.342789;
// The last files stay in memory, still packed, so a way back loads nothing: about 20 MB.
const MOST_FILES = 300;

const files = new Map();
let landList = null;

async function getFile(address, signal) {
  let file = files.get(address);
  if (file === undefined) {
    const answer = await fetch(address, { signal });
    if (!answer.ok) {
      throw new Error(`${address} answered ${answer.status}`);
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

// The parts with land. The others are open sea, and there is nothing to load.
async function hasLand({ level, row, column }) {
  landList ??= getFile(`${LAND}tiles.json`).then(async (file) => JSON.parse(await file.text()));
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
  const file = await getFile(`${LAND}${level.zoom}/${row}-${column}.webp`, signal);
  const [picture, lights] = await unpack(file);
  return { picture, lights };
}

// The question to the service of EOX for a part. Four parts have the same one. Null for our own land.
export function getQuestion({ level, row, column }) {
  if (level.source === "land") {
    return null;
  }
  const side = (2 * 2 * HALF_WORLD) / level.columns;
  const west = Math.floor(column / 2) * side - HALF_WORLD;
  const north = HALF_WORLD - Math.floor(row / 2) * side;
  const box = [west, north - side, west + side, north].map((meters) => meters.toFixed(3));
  return `${DEEP}&width=${2 * TILE_PIXELS}&height=${2 * TILE_PIXELS}&bbox=${box}`;
}

// The questions on the way. One stops only when no part needs it any more.
const questions = new Map();

function askOnce(address, signal) {
  let question = questions.get(address);
  if (question === undefined) {
    const stop = new AbortController();
    question = { stop, users: 0, file: getFile(address, stop.signal) };
    questions.set(address, question);
    const end = () => questions.get(address) === question && questions.delete(address);
    question.file.then(end, end);
  }
  question.users += 1;
  signal.addEventListener("abort", () => {
    question.users -= 1;
    if (question.users === 0 && questions.get(address) === question) {
      questions.delete(address);
      question.stop.abort();
    }
  });
  return question.file;
}

async function loadDeep(tile, signal) {
  const file = await askOnce(getQuestion(tile), signal);
  const left = (tile.column % 2) * TILE_PIXELS;
  const top = (tile.row % 2) * TILE_PIXELS;
  const picture = await createImageBitmap(file, left, top, TILE_PIXELS, TILE_PIXELS);
  return { picture, lights: null };
}

// Gives { picture, lights }: the land of the part, and its city lights or null. It gives null for open sea.
export const loadTile = (tile, signal) =>
  tile.level.source === "land" ? loadLand(tile, signal) : loadDeep(tile, signal);
