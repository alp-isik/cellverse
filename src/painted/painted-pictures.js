// The painted views on the page: it loads the art of a view when it is needed, and draws the view on a canvas of its own
// under #background. A canvas keeps its graphics card program, so each view has one for each quality.

import { isTimeToAskAgain } from "../core/retry-wait.js";
import { getTestValue } from "../core/test-values.js";
import { getCoverScale } from "../world/drawing/canvas.js";
import { loadFigures, loadPieces } from "./engine/art.js";
import { HEIGHT, WIDTH } from "./engine/grid.js";
import { PAINTED_CHOICES, getPaintedSetting } from "./painted-settings.js";

const background = document.getElementById("background");
// What is loaded or on its way, by view and quality: { canvas, scene, failures, failedAt, wantedAt, loading }. scene is null
// until the art is here. wantedAt: when a frame asked for it last. loading: an AbortController that stops it.
const pictures = new Map();
// The tour of a place has up to 3 views. So many stay ready. Each view holds about 50 MB of the graphics card, and a browser
// takes only 16 of them, a phone fewer: the one that nobody asked for the longest time goes.
const MOST_READY = 3;
// A view that nobody asks for any more stops loading after this long, so the next place gets the whole line.
const LEFT_MS = 3000;
let shownPicture = null;
let lastDrawnMs = 0;
// Without the graphics card the processor paints each pixel, so it draws a new picture only so often.
const SLOW_EVERY_MS = 1000;
// How long the last view fades over the new one. The same as in page.css.
const LEAVE_MS = 1200;
// A failed view, or a card that gave no context, is tried again after 4 seconds, then 8, 16 and so on: a graphics card
// that wakes up needs only a moment, and the art is on our own page.
const FIRST_RETRY_SECONDS = 4;

// The figures and the clouds, the same for every view.
function getSharedArt(name, quality) {
  return {
    picture: new URL(`./shared/${quality}/${name}.webp`, import.meta.url).href,
    list: new URL(`./shared/${quality}/${name}.json`, import.meta.url).href,
  };
}

// A graphics card runs the programs of the engine. A browser can also run them with the processor, but then a picture
// takes about 0.2 seconds, so only the sky shows. ?webgl=software counts the processor as a card, for the screenshot tool: it gives the same pixels on every PC.
const SOFTWARE_CARDS = /swiftshader|llvmpipe|software|basic render/i;

// Gives { hasCard, canDraw }. canDraw: false when the browser has no WebGL 2 at all.
function testWebGl() {
  const isSoftwareFine = getTestValue("webgl") === "software";
  const context = document.createElement("canvas").getContext("webgl2", {
    failIfMajorPerformanceCaveat: !isSoftwareFine,
  });
  // Not every browser keeps to the rule above, so the name of the card counts too.
  const info = context?.getExtension("WEBGL_debug_renderer_info");
  const card = info ? context.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
  // Some browsers have only a few contexts for a page, so this one goes back at once.
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  const hasCard = context !== null && (isSoftwareFine || !SOFTWARE_CARDS.test(card));
  if (hasCard) {
    return { hasCard, canDraw: true };
  }
  const slow = document.createElement("canvas").getContext("webgl2");
  slow?.getExtension("WEBGL_lose_context")?.loseContext();
  return { hasCard, canDraw: slow !== null };
}

// The last answer of testWebGl, or null before the first question.
let webGl = null;
let cardFailure = { failures: 0, failedAt: 0 };

// A yes stays, and a no is asked again.
function askWebGl() {
  if (webGl === null || (!webGl.hasCard && isTimeToAskAgain(cardFailure, FIRST_RETRY_SECONDS))) {
    webGl = testWebGl();
    if (!webGl.hasCard) {
      cardFailure = { failures: cardFailure.failures + 1, failedAt: Date.now() };
    }
  }
  return webGl;
}

// A painting needs the graphics card (see painted-scenes.js).
export function hasGraphicsCard() {
  return askWebGl().hasCard;
}

// False in a browser that can draw no view at all, also not the sky.
export function canDrawPictures() {
  return askWebGl().canDraw;
}

// True when it is no short failure: the graphics card of a laptop that wakes up says no once.
export function isWithoutPictures() {
  return !canDrawPictures() && cardFailure.failures > 1;
}

// Without the graphics card, only the coarse picture is fast enough.
export function getShownQuality() {
  return hasGraphicsCard() ? getPaintedSetting("quality") : "pixel";
}

// A view of many painted pieces, like the lake.
async function makePiecesScene(view, quality, canvas) {
  const engine = import("./engine/scene.js");
  const [pieces, sky, figures] = await Promise.all([
    loadPieces(view.getArt(quality)),
    loadPieces(getSharedArt("sky", quality)),
    loadFigures(getSharedArt("people", quality)),
  ]);
  const { makeScene } = await engine;
  const art = { view: pieces, sky, figures };
  return makeScene(view, art, { quality, canvas });
}

// Each kind of scene has an engine of its own, which loads with its first view.
async function makeSceneOf(view, quality, { canvas, signal }) {
  if (view.isWhole) {
    const { makeWholeScene } = await import("./whole/scene.js");
    return makeWholeScene(view, { quality, canvas, signal });
  }
  if (view.isSky) {
    const [sky, { makeSkyScene }] = await Promise.all([
      loadPieces(getSharedArt("sky", quality)),
      import("./sky/scene.js"),
    ]);
    return makeSkyScene(view, { sky }, { quality, canvas });
  }
  return makePiecesScene(view, quality, canvas);
}

async function load(view, quality) {
  const key = view.id + " " + quality;
  const failures = pictures.get(key)?.failures ?? 0;
  const entry = {
    canvas: null,
    scene: null,
    failures,
    failedAt: null,
    wantedAt: performance.now(),
    loading: new AbortController(),
  };
  const { signal } = entry.loading;
  const canvas = document.createElement("canvas");
  pictures.set(key, entry);
  try {
    canvas.className = "painted-view";
    canvas.dataset.view = view.id;
    canvas.setAttribute("aria-hidden", "true");
    canvas.hidden = true;
    const scene = await makeSceneOf(view, quality, { canvas, signal });
    if (signal.aborted) {
      giveBack(canvas);
      return;
    }
    Object.assign(entry, { canvas, scene });
    background.before(canvas);
    // The browser can take the graphics card away, for example after a sleep. Then the view starts again.
    canvas.addEventListener("webglcontextlost", () => forget(key, entry));
    giveBackOldPictures();
  } catch (error) {
    if (signal.aborted) {
      giveBack(canvas);
      return;
    }
    // The plain sky shows, and a later try can bring the art (see hasPaintedFailed).
    console.warn("The painted view did not load. " + error.message);
    entry.failures += 1;
    entry.failedAt = Date.now();
  }
}

function forget(key, entry) {
  entry.canvas.remove();
  // The view can be on its way again already.
  if (pictures.get(key) === entry) {
    pictures.delete(key);
  }
}

// Only a lost context gives its memory back at once.
function giveBack(canvas) {
  canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
}

// Stops what is still loading for a view that nobody asks for any more. An engine with no isLoaded has all its art from the start.
function stopLeftViews() {
  const nowMs = performance.now();
  for (const [key, entry] of pictures) {
    const { scene, canvas, failedAt, wantedAt, loading } = entry;
    const isLoading = scene === null ? failedAt === null : scene.isLoaded?.() === false;
    if (isLoading && nowMs - wantedAt > LEFT_MS) {
      loading.abort();
      pictures.delete(key);
      if (canvas !== null) {
        canvas.remove();
        giveBack(canvas);
      }
    }
  }
}

function giveBackOldPictures() {
  const ready = [...pictures]
    .filter(([, { scene }]) => scene !== null)
    .sort(([, a], [, b]) => b.wantedAt - a.wantedAt);
  for (const [key, entry] of ready.slice(MOST_READY)) {
    forget(key, entry);
    giveBack(entry.canvas);
  }
}

// The picture of a view in the picked quality: { canvas, scene }, or null while its art is on its way. It starts the
// loading, and starts it again some time after a failure. While another quality loads, the old one stays.
function getPicture(view) {
  const quality = getShownQuality();
  const entry = pictures.get(view.id + " " + quality);
  if (entry !== undefined) {
    entry.wantedAt = performance.now();
  }
  stopLeftViews();
  if (entry?.scene) {
    return entry;
  }
  if (
    entry === undefined ||
    (entry.failedAt !== null && isTimeToAskAgain(entry, FIRST_RETRY_SECONDS))
  ) {
    load(view, quality);
  }
  const other = PAINTED_CHOICES.quality
    .map((name) => pictures.get(view.id + " " + name))
    .find((picture) => picture?.scene);
  if (other !== undefined) {
    other.wantedAt = performance.now();
  }
  return other;
}

// True when all the art of a view is here, not only the first small copy. It loads nothing.
export function isPaintedLoaded(view) {
  const scene = pictures.get(view.id + " " + getShownQuality())?.scene;
  return Boolean(scene) && scene.isLoaded?.() !== false;
}

// True when the view can be drawn now. It does not start the loading.
export function isPaintedThere(view) {
  return PAINTED_CHOICES.quality.some((quality) => pictures.get(`${view.id} ${quality}`)?.scene);
}

// The same, and it starts the loading.
export function isPaintedReady(view) {
  if (getPicture(view)) {
    return true;
  }
  return false;
}

// True when the view did not load: then the plain sky shows, until a later try brings it. It starts that try, because
// nothing else asks for a view that does not show.
export function hasPaintedFailed(view) {
  if (getPicture(view)) {
    return false;
  }
  const entry = pictures.get(view.id + " " + getShownQuality());
  if (entry.failures > 0) {
    return true;
  }
  return false;
}

// Draws the part of a view that covers the window on its canvas, sharp at the size of the screen, and shows that canvas.
// state: see draw in engine/scene.js. tiltUnits: how far the camera looks up, on the way from the globe. isAtOnce: true for no
// soft fade. Gives { canvas, info }, info is what the scene tells about its light, for the sound, or null while the last picture
// of a slow processor stays.
export function drawPainted(view, state, { tiltUnits, isAtOnce }) {
  const { canvas, scene } = getPicture(view);
  const { unit } = scene.grid;
  const scale = getCoverScale();
  const shown = { width: window.innerWidth / scale, height: window.innerHeight / scale };
  const isNewSize = setCanvasSize(
    canvas,
    window.innerWidth * window.devicePixelRatio,
    window.innerHeight * window.devicePixelRatio,
  );
  const nowMs = performance.now();
  const isResting =
    shownPicture?.canvas === canvas && nowMs - lastDrawnMs < SLOW_EVERY_MS && !isNewSize;
  if (!hasGraphicsCard() && isResting && !isAtOnce && tiltUnits === 0) {
    return null;
  }
  const info = scene.draw({
    ...state,
    // A view that was not there has no old picture.
    isAtOnce: isAtOnce || shownPicture?.canvas !== canvas,
    // A picture that rested goes on from where it was.
    realSeconds: Math.min(0.2, (nowMs - lastDrawnMs) / 1000),
    cut: {
      x: getLeft(state.focus ?? view.focus ?? WIDTH / 2, shown.width) * unit,
      y: ((HEIGHT - shown.height) / 2 - tiltUnits) * unit,
      width: shown.width * unit,
      height: shown.height * unit,
    },
  });
  lastDrawnMs = nowMs;
  if (shownPicture?.canvas !== canvas) {
    leaveOldView(isAtOnce);
    canvas.hidden = false;
    canvas.classList.remove("is-leaving");
    shownPicture = { canvas };
  }
  return { canvas, info };
}

// The last view lies over the new one and fades away (.is-leaving in page.css).
function leaveOldView(isAtOnce) {
  if (shownPicture === null) {
    return;
  }
  const { canvas } = shownPicture;
  if (isAtOnce) {
    canvas.hidden = true;
    return;
  }
  canvas.classList.add("is-leaving");
  setTimeout(() => {
    if (canvas !== shownPicture?.canvas) {
      canvas.hidden = true;
      canvas.classList.remove("is-leaving");
    }
  }, LEAVE_MS);
}

// The left edge of the shown part. A narrow screen shows what the view is about (its focus), and not always its middle.
function getLeft(focus, shownWidth) {
  const most = WIDTH - shownWidth;
  if (most <= 0) {
    return most / 2;
  }
  return Math.min(most, Math.max(0, focus - shownWidth / 2));
}

// True when the size changed. That clears the canvas.
function setCanvasSize(canvas, width, height) {
  if (canvas.width === Math.round(width) && canvas.height === Math.round(height)) {
    return false;
  }
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  return true;
}

// The globe or the plain sky covers the page, so the painted canvas rests.
export function hidePainted() {
  stopLeftViews();
  if (shownPicture !== null) {
    shownPicture.canvas.hidden = true;
    shownPicture = null;
  }
}
