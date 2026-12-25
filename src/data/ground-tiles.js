// The sharp parts of the Earth as pictures. The land from NASA (500 m a pixel) and its city lights are our own files. Nearer than
// that comes Sentinel-2 cloudless of 2016 by EOX (CC BY 4.0), and the clouds of the day come from NASA GIBS.
const LAND = "/globe/land/";
const DEEP = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/";
const CLOUDS =
  "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/";
const TILE = 512;
const HALF = TILE / 2;
// Under the land in a file comes a gap of 16 rows, and then the lights (see tools/build-land.py).
const LIGHTS_TOP = TILE + 16;
const LIGHTS_ROWS = 256;
const QUARTERS = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
];

let landList = null;

async function get(address, signal) {
  const answer = await fetch(address, { signal, priority: "low" });
  if (!answer.ok) {
    throw new Error(`${address} answered ${answer.status}`);
  }
  return answer;
}

// The parts with land. The others are open sea, and there is nothing to load.
async function hasLand({ level, row, column }) {
  landList ??= get(`${LAND}tiles.json`).then((answer) => answer.json());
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
  const file = await (await get(`${LAND}${level.zoom}/${row}-${column}.webp`, signal)).blob();
  const whole = await createImageBitmap(file);
  const [ground, lights] = await Promise.all([
    createImageBitmap(whole, 0, 0, whole.width, TILE, { resizeWidth: TILE, resizeHeight: TILE }),
    createImageBitmap(whole, 0, LIGHTS_TOP, whole.width, LIGHTS_ROWS, {
      resizeWidth: LIGHTS_ROWS,
      resizeHeight: LIGHTS_ROWS,
    }),
  ]);
  whole.close();
  return { pictures: [{ picture: ground, x: 0, y: 0 }], lights };
}

export function getDeepAddresses({ level, row, column }) {
  return QUARTERS.map(
    ([right, down]) => `${DEEP}${level.zoom + 1}/${2 * row + down}/${2 * column + right}.jpg`,
  );
}

async function loadDeep(tile, signal) {
  const pictures = await Promise.all(
    getDeepAddresses(tile).map(async (address, i) => {
      const picture = await createImageBitmap(await (await get(address, signal)).blob());
      return { picture, x: QUARTERS[i][0] * HALF, y: QUARTERS[i][1] * HALF };
    }),
  );
  return { pictures, lights: null };
}

async function loadClouds({ level, row, column }, signal, day) {
  const address = `${CLOUDS}${day}/250m/${level.zoom}/${row}/${column}.jpg`;
  const picture = await createImageBitmap(await (await get(address, signal)).blob());
  return { pictures: [{ picture, x: 0, y: 0 }], lights: null };
}

const LOADERS = { land: loadLand, deep: loadDeep, clouds: loadClouds };

// Gives { pictures, lights }: the pictures that fill the part, and its city lights or null. It gives null for open sea.
export const loadTile = (tile, signal, day) => LOADERS[tile.level.source](tile, signal, day);
