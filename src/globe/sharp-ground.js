// Makes the Earth sharp from near. When the view rests, or nearly, it loads the parts of the Earth that are in the window, the middle
// first, and lays them softly over the maps of the whole world. The old parts stay until the new ones are there. Without an answer
// the maps of the whole world simply stay.
import { loadTile } from "../data/ground-tiles.js";
import { CLOUD_LEVELS, GROUND_LEVELS, findTiles, pickLevel } from "./tile-math.js";
import { createTileStore } from "./tile-store.js";

// From farther the maps of the whole world are sharp enough. In degrees for one pixel of the screen.
const NEAR_DEGREES = 0.045;
const NEAR_CLOUD_DEGREES = 0.03;
// Nearer than this there are no clouds (see earth-shader.js).
const NO_CLOUDS_HEIGHT = 0.3;
// Clouds are soft, so their pixels may be larger.
const CLOUD_STRETCH = 1.6;
// The window is asked at a point each so many pixels, and a bit around it.
const LOOK_PIXELS = 56;
const LOOK_AROUND = 60;
// The view is looked at so often, and rests nearly when it moved less than these since the last time.
const LOOK_MS = 140;
const REST_PIXELS = 90;
const REST_ZOOM = 0.12;
const FADE_MS = 450;
// So much of the room holds the parts in the window. The rest keeps parts that somebody saw before.
const WINDOW_SHARE = 0.8;
const LEAST_ROOM = 32;
const MOST_ROOM = 128;
// On a slow line, or when the visitor saves data, the pixels are this much larger.
const SLOW_LINE_PIXELS = 2;

const FINEST_LAND = GROUND_LEVELS.findLast(({ source }) => source === "land");

function isSlowLine() {
  const { saveData = false, effectiveType = "4g" } = navigator.connection ?? {};
  return saveData || effectiveType !== "4g";
}

// The most parts that a window shows, with some more.
function getRoom({ width, height }, ratio) {
  const count = 1.6 * ((width * ratio) / 400 + 2) * ((height * ratio) / 400 + 2);
  return Math.min(MOST_ROOM, Math.max(LEAST_ROOM, Math.ceil(count)));
}

export function createSharpGround(globe, uniforms) {
  const { renderer, view, size } = globe;
  // The parts that are on the way or here, by their key.
  const tiles = new Map();
  let store = null;
  let cloudDay = null;
  let wanted = [];
  let groundLevel = -1;
  let timer = null;
  let looked = { ...view };
  let seen = { ...view };
  let lastMs = 0;

  function startStore() {
    store = createTileStore(renderer, getRoom(size, renderer.getPixelRatio()));
    uniforms.uGround.value = store.ground;
    uniforms.uLamps.value = store.lights;
    uniforms.uTable.value = store.table;
  }

  // The places in the window, from its middle to its edge.
  function getPlaces() {
    const middle = globe.getMiddle();
    const points = [];
    for (let y = -LOOK_AROUND; y <= size.height + LOOK_AROUND; y += LOOK_PIXELS) {
      for (let x = -LOOK_AROUND; x <= size.width + LOOK_AROUND; x += LOOK_PIXELS) {
        points.push({ x, y, away: Math.hypot(x - middle.x, y - middle.y) });
      }
    }
    points.sort((a, b) => a.away - b.away);
    return points.map(({ x, y }) => globe.pick(x, y)).filter((place) => place !== null);
  }

  function findWanted() {
    const pixel = globe.getDegreesPerPixel() / renderer.getPixelRatio();
    const degrees = isSlowLine() ? pixel * SLOW_LINE_PIXELS : pixel;
    if (degrees > NEAR_DEGREES) {
      groundLevel = -1;
      return [];
    }
    const places = getPlaces();
    const level = pickLevel(GROUND_LEVELS, degrees, view.latitude);
    groundLevel = GROUND_LEVELS.indexOf(level);
    const found = findTiles(level, places);
    if (level.source === "deep") {
      // The lights are only in the land of NASA, and it shows until the finer parts are there.
      found.unshift(...findTiles(FINEST_LAND, places));
    }
    if (cloudDay !== null && degrees < NEAR_CLOUD_DEGREES && view.distance - 1 > NO_CLOUDS_HEIGHT) {
      found.push(
        ...findTiles(pickLevel(CLOUD_LEVELS, degrees * CLOUD_STRETCH, view.latitude), places),
      );
    }
    return found;
  }

  function forget(tile) {
    tile.stop.abort();
    tile.pictures?.forEach(({ picture }) => picture.close());
    tile.lights?.close();
    tiles.delete(tile.key);
  }

  async function load(tile) {
    try {
      const loaded = await loadTile(tile, tile.stop.signal, cloudDay);
      if (loaded === null) {
        tile.state = "sea";
      } else if (tiles.get(tile.key) === tile) {
        Object.assign(tile, loaded, { state: "loaded" });
        globe.requestDraw();
      }
    } catch {
      // It is asked again when the view moves on.
      if (tiles.get(tile.key) === tile) {
        tiles.delete(tile.key);
      }
    }
  }

  function look() {
    const found = findWanted();
    if (found.length > 0 && store === null) {
      startStore();
    }
    wanted = found.slice(0, Math.floor((store?.count ?? 0) * WINDOW_SHARE));
    const keys = new Set(wanted.map(({ key }) => key));
    for (const tile of [...tiles.values()]) {
      tile.isWanted = keys.has(tile.key);
      if (!tile.isWanted && (tile.state === "asked" || tile.state === "loaded")) {
        forget(tile);
      }
    }
    for (const part of wanted) {
      if (!tiles.has(part.key)) {
        const tile = { ...part, state: "asked", isWanted: true, share: 0 };
        tile.stop = new AbortController();
        tiles.set(tile.key, tile);
        load(tile);
      }
    }
    globe.requestDraw();
  }

  // Looks again and again until the view rests nearly.
  function lookSoon() {
    timer ??= setTimeout(() => {
      timer = null;
      const pixel = globe.getDegreesPerPixel();
      const degrees = Math.hypot(
        view.latitude - looked.latitude,
        (view.longitude - looked.longitude) * Math.cos((view.latitude * Math.PI) / 180),
      );
      const zoom = Math.abs(Math.log((view.distance - 1) / (looked.distance - 1)));
      looked = { ...view };
      if (degrees / pixel < REST_PIXELS && zoom < REST_ZOOM) {
        look();
      } else {
        lookSoon();
      }
    }, LOOK_MS);
  }

  // An empty picture of the pile, else the one that nobody looked at for the longest time.
  function findRoom() {
    const here = [...tiles.values()].filter(({ state }) => state === "here");
    if (here.length < store.count) {
      const taken = new Set(here.map(({ layer }) => layer));
      return Array.from({ length: store.count }, (_, i) => i).find((i) => !taken.has(i));
    }
    const olds = here.filter(({ isWanted }) => !isWanted);
    const oldest = olds.reduce((a, b) => (b.seenMs < a.seenMs ? b : a));
    store.show(oldest, oldest.layer, 0);
    tiles.delete(oldest.key);
    return oldest.layer;
  }

  // One part in each frame, so no frame gets long.
  function bringOne(nowMs) {
    const tile = wanted.map(({ key }) => tiles.get(key)).find((one) => one?.state === "loaded");
    if (tile === undefined) {
      return false;
    }
    tile.layer = findRoom();
    store.fill(tile.layer, tile);
    Object.assign(tile, { state: "here", pictures: null, lights: null, seenMs: nowMs });
    return true;
  }

  // The parts that are finer than the view needs go when all others are there. Too fine parts would glitter.
  function fade(nowMs, ms) {
    const isComplete = wanted.every(({ key }) => ["here", "sea"].includes(tiles.get(key)?.state));
    let isMoving = false;
    for (const tile of tiles.values()) {
      if (tile.state !== "here") {
        continue;
      }
      if (tile.isWanted) {
        tile.seenMs = nowMs;
      }
      const isTooFine = GROUND_LEVELS.indexOf(tile.level) > groundLevel;
      const target = isTooFine && isComplete ? 0 : 1;
      if (tile.share !== target) {
        const step = ms / FADE_MS;
        tile.share += Math.min(step, Math.max(-step, target - tile.share));
        store.show(tile, tile.layer, tile.share);
        isMoving = true;
      }
    }
    return isMoving;
  }

  globe.onFrame((nowMs) => {
    const ms = Math.min(50, nowMs - lastMs);
    lastMs = nowMs;
    const isMoved = ["latitude", "longitude", "distance"].some((name) => view[name] !== seen[name]);
    if (isMoved) {
      seen = { ...view };
      lookSoon();
    }
    if (store === null) {
      return false;
    }
    const isBringing = bringOne(nowMs);
    return fade(nowMs, ms) || isBringing;
  });
  addEventListener("resize", lookSoon);
  // The graphics card lost all the parts.
  globe.canvas.addEventListener("webglcontextrestored", () => {
    [...tiles.values()].forEach(forget);
    store = null;
    lookSoon();
  });

  return {
    // The whole Earth stands now, so the parts may come. day: the day of the clouds, or null as long as there are none.
    start(day) {
      cloudDay = day;
      lookSoon();
    },
  };
}
