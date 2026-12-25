// Makes the Earth sharp from near. It loads the parts of the Earth for the place where the view will be: the end of a flight or of a
// zoom, the middle first. So they are often there when the view arrives. Under them lies a coarser level, and the maps of the whole
// world. A level shows when all its parts for the window are there, so the window has one look. Without an answer the coarser ones
// simply stay.
import { Vector3 } from "three";
import { loadTile } from "../../data/ground-tiles.js";
import { createServiceRest } from "../../data/service-rest.js";
import { toPlace, toSpherePoint } from "../sphere.js";
import { GROUND_LEVELS, findTiles, pickLevel } from "./tile-math.js";
import { createTileStore } from "./tile-store.js";
import { NEAREST } from "../view.js";

// From farther the maps of the whole world are sharp enough. In degrees for one pixel of the screen.
const NEAR_DEGREES = 0.062;
// The window is asked at a point each so many pixels, and a bit around it.
const LOOK_PIXELS = 56;
const LOOK_AROUND = 60;
// So much of the window on each side is loaded too, after all else, so a drag shows sharp land at once.
const AHEAD_SHARE = 0.3;
// While the view moves, it is looked at so often.
const LOOK_MS = 60;
const FADE_MS = 300;
// A level waits so long for its last parts on a slow line. Then the ones that are there show, with a soft edge. When a service refuses
// a part, the level waits until it comes: the coarser level has no holes.
const WAIT_MS = 2000;
// In each frame parts go to the graphics card for so many ms, or so many of them.
const BRING_MS = 4;
const BRING_MOST = 6;
// So many parts of the finest land load at a time, four pictures each. The rest waits, and is never asked when the view goes on.
const DEEP_AT_ONCE = 24;
// A part that did not come is asked again after so long, and then each minute.
const ASK_AGAIN_MS = [1000, 3000, 9000, 60000];
const LEAST_ROOM = 64;
const MOST_ROOM = 160;
// On a slow line, or when the visitor saves data, the pixels are this much larger.
const SLOW_LINE_PIXELS = 2;

const LAND_LEVELS = GROUND_LEVELS.filter(({ source }) => source === "land");
const COARSEST = LAND_LEVELS[0];
const FINEST_LAND = LAND_LEVELS.at(-1);
const DEEP_LEVELS = GROUND_LEVELS.filter(({ source }) => source === "deep");
// Under the finest land lies one that is so many levels coarser. It has only a few parts, so it is there soon.
const UNDER_LEVELS = 2;
const NOT_FOUND = 404;

function isSlowLine() {
  const { saveData = false, effectiveType = "4g" } = navigator.connection ?? {};
  return saveData || effectiveType !== "4g";
}

// Room for the most parts that a window shows, twice.
function getRoom({ width, height }, ratio) {
  const count = 2.4 * ((width * ratio) / 400 + 2) * ((height * ratio) / 400 + 2);
  return Math.min(MOST_ROOM, Math.max(LEAST_ROOM, Math.ceil(count)));
}

// loadTone: loads the map that gives the finest land its colors. It is done also when the map does not come.
export function createSharpGround(globe, uniforms, loadTone) {
  const { renderer, view, size } = globe;
  // The parts that are on the way or here, by their key.
  const tiles = new Map();
  let store = null;
  let isStarted = false;
  let isToneAsked = false;
  let hasTone = false;
  // What the window needs, and with it what lies around it.
  let needed = [];
  let wanted = [];
  let timer = null;
  let lastTarget = { ...view };
  let seen = globe.getStand();
  let lastMs = 0;
  let isSharp = false;
  // Since when each level waits for its parts.
  const waitingSince = new Map();
  // The finest land comes from another service. Each one gets its own rest.
  const services = { land: createServiceRest(ask), deep: createServiceRest(ask) };

  function startStore() {
    store = createTileStore(renderer, getRoom(size, renderer.getPixelRatio()));
    uniforms.uGround.value = store.ground;
    uniforms.uLamps.value = store.lights;
    uniforms.uTable.value = store.table;
  }

  // ---------- What the window will show ----------

  // The Earth from another view: gives the place under a point of the window, or null beside the Earth.
  const eye = globe.camera.clone();
  function lookFrom({ latitude, longitude, distance }) {
    eye.copy(globe.camera, false);
    eye.position.set(...toSpherePoint(latitude, longitude)).setLength(distance);
    eye.lookAt(0, 0, 0);
    eye.updateMatrixWorld();
    const way = new Vector3();
    return (x, y) => {
      way.set((x / size.width) * 2 - 1, 1 - (y / size.height) * 2, 0.5).unproject(eye);
      way.sub(eye.position).normalize();
      const along = -way.dot(eye.position);
      const under = along * along - distance * distance + 1;
      return under < 0
        ? null
        : toPlace(
            way
              .multiplyScalar(along - Math.sqrt(under))
              .add(eye.position)
              .toArray(),
          );
    };
  }

  // Where the view will be at the end of its way.
  function getTarget() {
    const zoom = globe.zoomTarget;
    if (zoom === null) {
      return globe.getTarget() ?? { ...view };
    }
    const target = { ...view, distance: Math.max(NEAREST, zoom.distance) };
    const place = globe.pick(zoom.x, zoom.y);
    const there = lookFrom(target)(zoom.x, zoom.y);
    if (place !== null && there !== null) {
      target.latitude += place.latitude - there.latitude;
      target.longitude += place.longitude - there.longitude;
    }
    return target;
  }

  // The places in the window, from its middle to its edge. around: so many pixels more on each side.
  function getPlaces(target, around) {
    const pick = lookFrom(target);
    const middle = globe.getMiddle();
    const points = [];
    for (let y = -around.y; y <= size.height + around.y; y += LOOK_PIXELS) {
      for (let x = -around.x; x <= size.width + around.x; x += LOOK_PIXELS) {
        points.push({ x, y, away: Math.hypot(x - middle.x, y - middle.y) });
      }
    }
    points.sort((a, b) => a.away - b.away);
    return points.map(({ x, y }) => pick(x, y)).filter((place) => place !== null);
  }

  // The degrees of one pixel of the screen, from so far.
  function getDegrees(distance) {
    const degrees = (globe.getDegreesPerPixel() * (distance - 1)) / (view.distance - 1);
    return (degrees / renderer.getPixelRatio()) * (isSlowLine() ? SLOW_LINE_PIXELS : 1);
  }

  const getLevel = ({ latitude, distance }) => {
    const degrees = getDegrees(distance);
    return degrees > NEAR_DEGREES ? null : pickLevel(GROUND_LEVELS, degrees, latitude);
  };

  async function getTone() {
    if (!isToneAsked) {
      isToneAsked = true;
      await loadTone();
      hasTone = true;
      ask();
    }
  }

  function findWanted(target) {
    const level = getLevel(target);
    const inWindow = getPlaces(target, { x: LOOK_AROUND, y: LOOK_AROUND });
    if (level === null) {
      // From far nothing is needed yet, but the coarsest level is good to have for the way in.
      needed = [];
      wanted = isSlowLine() ? [] : findTiles(COARSEST, inWindow);
      return;
    }
    getTone();
    needed = [...findTiles(COARSEST, inWindow)];
    if (level.source === "deep") {
      // The lights are only in the land of NASA, and it shows until the finer parts are there.
      needed.push(...findTiles(FINEST_LAND, inWindow));
    }
    // Another service gets questions only for a view that rests.
    const isResting = ["latitude", "longitude", "distance"].every(
      (name) => Math.abs(target[name] - lastTarget[name]) < 0.02 * (target.distance - 1),
    );
    if (level.source === "land" || isResting) {
      const under = DEEP_LEVELS[DEEP_LEVELS.indexOf(level) - UNDER_LEVELS];
      needed.push(...(under === undefined ? [] : findTiles(under, inWindow)));
      needed.push(...(level === COARSEST ? [] : findTiles(level, inWindow)));
    }
    const around = { x: size.width * AHEAD_SHARE, y: size.height * AHEAD_SHARE };
    const land = level.source === "land" ? level : FINEST_LAND;
    wanted = [...needed, ...(isSlowLine() ? [] : findTiles(land, getPlaces(target, around)))];
  }

  // ---------- What loads ----------

  function close(loaded) {
    loaded?.pictures?.forEach(({ picture }) => picture.close());
    loaded?.lights?.close();
  }

  function forget(tile) {
    tile.stop.abort();
    close(tile);
    tiles.delete(tile.key);
  }

  // After a rest all the parts that the service refused may come at once.
  function hearWorks(source) {
    if (services[source].isDown()) {
      for (const tile of tiles.values()) {
        if (tile.state === "failed" && tile.level.source === source) {
          tile.state = "waiting";
        }
      }
    }
    services[source].works();
  }

  async function load(tile) {
    const { source } = tile.level;
    tile.state = "asked";
    try {
      const loaded = await loadTile(tile, tile.stop.signal).catch((error) => {
        if (error.status === NOT_FOUND) {
          hearWorks(source);
          return null;
        }
        throw error;
      });
      if (tiles.get(tile.key) !== tile) {
        close(loaded);
        return;
      }
      // For open sea nobody was asked.
      if (loaded !== null) {
        hearWorks(source);
      }
      Object.assign(tile, loaded ?? {}, { state: loaded === null ? "empty" : "loaded" });
    } catch {
      if (tiles.get(tile.key) !== tile) {
        return;
      }
      const waitMs = ASK_AGAIN_MS[Math.min(tile.fails, ASK_AGAIN_MS.length - 1)];
      Object.assign(tile, { state: "failed", fails: tile.fails + 1 });
      services[source].fails();
      setTimeout(() => {
        if (tiles.get(tile.key) === tile && tile.state === "failed") {
          tile.state = "waiting";
          ask();
        }
      }, waitMs);
    }
    ask();
    globe.requestDraw();
  }

  // Asks for the parts that wait, the most needed first. The finest land waits for its tone, or its colors would jump. In a hidden tab nothing is asked again, and nothing of another service.
  function ask() {
    const room = {
      land: services.land.getRoom(Infinity),
      deep: document.hidden || !hasTone ? 0 : services.deep.getRoom(DEEP_AT_ONCE),
    };
    for (const { state, level } of tiles.values()) {
      room[level.source] -= state === "asked" ? 1 : 0;
    }
    for (const { key } of wanted) {
      const tile = tiles.get(key);
      if (tile?.state !== "waiting") {
        continue;
      }
      const { source } = tile.level;
      if (room[source] <= 0 || (document.hidden && tile.fails > 0)) {
        continue;
      }
      room[source] -= 1;
      load(tile);
    }
  }

  function look() {
    const target = getTarget();
    findWanted(target);
    const isMoving = ["latitude", "longitude", "distance"].some(
      (name) => Math.abs(target[name] - lastTarget[name]) > 1e-6,
    );
    lastTarget = target;
    if (wanted.length > 0 && store === null) {
      startStore();
    }
    needed = needed.slice(0, store?.count);
    wanted = [...new Map(wanted.map((tile) => [tile.key, tile])).values()].slice(0, store?.count);
    const keys = new Set(wanted.map(({ key }) => key));
    for (const tile of [...tiles.values()]) {
      tile.isWanted = keys.has(tile.key);
      if (!tile.isWanted && tile.state !== "here") {
        forget(tile);
      }
    }
    for (const part of wanted) {
      if (!tiles.has(part.key)) {
        const stop = new AbortController();
        const tile = { ...part, state: "waiting", isWanted: true, share: 0, fails: 0, stop };
        tiles.set(tile.key, tile);
      }
    }
    ask();
    globe.requestDraw();
    if (isMoving) {
      lookSoon();
    }
  }

  function lookSoon() {
    if (isStarted) {
      timer ??= setTimeout(() => {
        timer = null;
        look();
      }, LOOK_MS);
    }
  }

  // ---------- What shows ----------

  // An empty picture of the pile, else the one that nobody looked at for the longest time. Undefined when all are in use.
  function findRoom() {
    const here = [...tiles.values()].filter(({ state }) => state === "here");
    if (here.length < store.count) {
      const taken = new Set(here.map(({ layer }) => layer));
      return Array.from({ length: store.count }, (_, i) => i).find((i) => !taken.has(i));
    }
    const olds = here.filter(({ isWanted }) => !isWanted);
    if (olds.length === 0) {
      return undefined;
    }
    const oldest = olds.reduce((a, b) => (b.seenMs < a.seenMs ? b : a));
    store.show(oldest, oldest.layer, 0);
    tiles.delete(oldest.key);
    return oldest.layer;
  }

  // Some parts in each frame, so no frame gets long. Gives true while there are more.
  function bring(nowMs) {
    const startMs = performance.now();
    const loaded = wanted
      .map(({ key }) => tiles.get(key))
      .filter((tile) => tile?.state === "loaded");
    let count = 0;
    for (const tile of loaded) {
      if (count === BRING_MOST || performance.now() - startMs > BRING_MS) {
        return true;
      }
      const layer = findRoom();
      if (layer === undefined) {
        return false;
      }
      store.fill(layer, tile);
      Object.assign(tile, { layer, state: "here", pictures: null, lights: null, seenMs: nowMs });
      count++;
    }
    return false;
  }

  // The levels that hold their new parts back, until the last one for the window is there.
  function findHeld(nowMs) {
    const held = new Set();
    const refused = new Set();
    for (const { key, level } of needed) {
      const { state, fails } = tiles.get(key) ?? {};
      if (!["here", "empty"].includes(state)) {
        held.add(level);
        if (fails > 0) {
          refused.add(level);
        }
      }
    }
    for (const level of GROUND_LEVELS) {
      if (!held.has(level)) {
        waitingSince.delete(level);
      } else if (!waitingSince.has(level)) {
        waitingSince.set(level, nowMs);
        setTimeout(globe.requestDraw, WAIT_MS + 20);
      } else if (!refused.has(level) && nowMs - waitingSince.get(level) >= WAIT_MS) {
        held.delete(level);
      }
    }
    return held;
  }

  // Parts that are much finer than the view needs would glitter, so they are hidden. The ones that are a bit finer stay until all
  // the others are there.
  function fade(nowMs, ms) {
    const held = findHeld(nowMs);
    const isComplete = waitingSince.size === 0;
    const level = GROUND_LEVELS.indexOf(getLevel(view));
    let isMoving = false;
    let showsDeep = false;
    for (const tile of tiles.values()) {
      if (tile.state !== "here") {
        continue;
      }
      if (tile.isWanted) {
        tile.seenMs = nowMs;
      }
      const isFine = GROUND_LEVELS.indexOf(tile.level) <= level + (isComplete ? 0 : 1);
      const target = isFine && (tile.share > 0 || !held.has(tile.level)) ? 1 : 0;
      if (tile.share !== target) {
        const step = ms / FADE_MS;
        tile.share += Math.min(step, Math.max(-step, target - tile.share));
        store.show(tile, tile.layer, tile.share);
        isMoving = true;
      }
      showsDeep ||= tile.level.source === "deep" && tile.share > 0;
    }
    // The source of the finest parts stands on the page as long as they show.
    document.documentElement.classList.toggle("shows-deep-land", showsDeep);
    if (isComplete && !isMoving && !isSharp) {
      performance.mark("ground-sharp");
    }
    isSharp = isComplete && !isMoving;
    return isMoving;
  }

  globe.onFrame((nowMs) => {
    const ms = Math.min(50, nowMs - lastMs);
    lastMs = nowMs;
    const stand = globe.getStand();
    const isMoved = Object.keys(stand).some((name) => stand[name] !== seen[name]);
    if (isMoved || globe.zoomTarget !== null) {
      seen = stand;
      lookSoon();
    }
    if (store === null) {
      return false;
    }
    const isBringing = bring(nowMs);
    return fade(nowMs, ms) || isBringing;
  });
  addEventListener("resize", lookSoon);
  document.addEventListener("visibilitychange", ask);
  // The graphics card lost all the parts.
  globe.canvas.addEventListener("webglcontextrestored", () => {
    [...tiles.values()].forEach(forget);
    store = null;
    lookSoon();
  });

  return {
    // The maps of the whole world are there, so the parts may load.
    start() {
      isStarted = true;
      lookSoon();
    },
  };
}
