// The sharp parts of the Earth as pictures. The land from NASA (500 m a pixel) and its city lights are our own files. Nearer than
// that comes Sentinel-2 cloudless of 2016 by EOX (CC BY 4.0). The browser unpacks the pictures beside the page, so the globe keeps
// moving.
import { TILE_PIXELS } from "../globe/tile-math.js";

const LAND = "/globe/land/";
// Its WMTS has only pictures of 256 pixels. Its WMS puts four of them together, so a part is one question.
const DEEP =
  "https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless_3857&styles=&srs=EPSG:900913&format=image/jpeg";
// Half the width of the world on that map, in meters.
const HALF_WORLD = 20037508.342789;
// The last files stay in memory, still packed, so a way back loads nothing: about 20 MB.
const MOST_FILES = 600;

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

function getDeepAddress({ level, row, column }) {
  const side = (2 * HALF_WORLD) / level.columns;
  const west = column * side - HALF_WORLD;
  const north = HALF_WORLD - row * side;
  const box = [west, north - side, west + side, north].map((meters) => meters.toFixed(3));
  return `${DEEP}&width=${TILE_PIXELS}&height=${TILE_PIXELS}&bbox=${box}`;
}

async function loadDeep(tile, signal) {
  const picture = await createImageBitmap(await getFile(getDeepAddress(tile), signal));
  return { picture, lights: null };
}

// Gives { picture, lights }: the land of the part, and its city lights or null. It gives null for open sea.
export const loadTile = (tile, signal) =>
  tile.level.source === "land" ? loadLand(tile, signal) : loadDeep(tile, signal);
