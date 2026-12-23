// The painted globe on the page: it loads the maps of public/globe/ (made by tools/globe/build-earth.py), and draws the Earth
// on a canvas of its own over the scene. globe.js holds the view. Without a graphics card, or when the maps do not load,
// the coarse globe of globe-picture.js shows.

import { isTimeToAskAgain } from "../../core/retry-wait.js";
import { prefersLessMotion } from "../../core/device.js";
import { toShownTime } from "../../core/time.js";
import { fetchFile } from "../../painted/engine/art.js";
import {
  makePrograms,
  makeShower,
  makeTexture,
  openCanvas,
} from "../../painted/engine/graphics.js";
import { CORNERS, SHOW } from "../../painted/engine/shaders.js";
import { WIND_POINTS } from "../../painted/engine/wind.js";
import { getShownQuality, hasGraphicsCard } from "../../painted/painted-pictures.js";
import { place } from "../../place/place.js";
import { canvas as background, getCoverScale } from "../drawing/canvas.js";
import { MAGNETIC_POLE, getStorm } from "../sky/aurora.js";
import { getMoonPhase } from "../sky/moon.js";
import { getCloudTurns } from "./clouds.js";
import { GLOBE, GRAIN_SIZE } from "./globe-shader.js";
import { getDirection, getMoonPoint, getStarTurn } from "./sky-bodies.js";

// How many pixels make a unit, like in a painted view (whole/scene.js).
const UNITS = { fine: 2.4, pixel: 1 };
const SLOTS = { earth: 0, relief: 1, seasons: 2, picture: 3, old: 4, grain: 5 };
const RELIEF = { width: 2048, height: 1024, layers: 4 };
const SEASONS = { width: 720, height: 360, layers: 12 };
const ART_FADE_SECONDS = 0.9;
const FIRST_RETRY_SECONDS = 4;

// The globe on its canvas: { canvas, quality, draw, setMaps, artMs }. artMs: when its maps came, or null.
let globe = null;
let isStarting = false;
let failure = { failures: 0, failedAt: null };

async function readMaps() {
  const read = async (name) => {
    const answer = await fetchFile("globe/" + name + ".webp");
    return createImageBitmap(await answer.blob(), { colorSpaceConversion: "none" });
  };
  const [earth, relief, seasons] = await Promise.all(["earth", "relief", "seasons"].map(read));
  return { earth, relief, seasons };
}

function makeCanvas() {
  const canvas = document.createElement("canvas");
  canvas.className = "globe-view";
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = true;
  background.after(canvas);
  return canvas;
}

// A block of random numbers that repeats (see grainIn in globe-shader.js). The same ones each time.
function sendGrain(gl) {
  const target = gl.TEXTURE_3D;
  gl.activeTexture(gl.TEXTURE0 + SLOTS.grain);
  gl.bindTexture(target, gl.createTexture());
  gl.texStorage3D(target, 1, gl.R8, GRAIN_SIZE, GRAIN_SIZE, GRAIN_SIZE);
  const values = new Uint8Array(GRAIN_SIZE ** 3);
  // A generator in whole numbers: 260,000 sines would take 50 ms at the start.
  let state = 1;
  for (let i = 0; i < values.length; i++) {
    state = Math.imul(state, 1664525) + 1013904223;
    values[i] = state >>> 24;
  }
  const size = [GRAIN_SIZE, GRAIN_SIZE, GRAIN_SIZE];
  gl.texSubImage3D(target, 0, 0, 0, 0, ...size, gl.RED, gl.UNSIGNED_BYTE, values);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}

async function startGlobe(quality) {
  const canvas = makeCanvas();
  const pixels = UNITS[quality];
  const grid = { width: background.width * pixels, height: background.height * pixels };
  const gl = openCanvas(canvas);
  const [earth, showProgram] = await makePrograms(gl, [
    [CORNERS, GLOBE],
    [CORNERS, SHOW],
  ]);
  const frame = gl.createFramebuffer();
  const shower = makeShower(gl, showProgram, { canvas, grid, slots: SLOTS, frame });
  const empty = gl.createVertexArray();
  gl.useProgram(earth.program);
  gl.uniform2i(earth.at("uSize"), grid.width, grid.height);
  gl.uniform1f(earth.at("uPixels"), pixels);
  gl.uniform1i(earth.at("uFine"), 1);
  gl.uniform1fv(earth.at("uWind"), new Float32Array(WIND_POINTS));
  gl.uniform1i(earth.at("uEarth"), SLOTS.earth);
  gl.uniform1i(earth.at("uRelief"), SLOTS.relief);
  gl.uniform1i(earth.at("uSeasons"), SLOTS.seasons);
  gl.uniform1i(earth.at("uGrain"), SLOTS.grain);
  sendGrain(gl);

  // The map goes around: at longitude 180 it starts again.
  function goAround(target, isSmall) {
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, isSmall ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    const sharper = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharper !== null && !isSmall) {
      const most = gl.getParameter(sharper.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
      gl.texParameterf(target, sharper.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, most));
    }
  }

  // Grey maps that lie one under the other in a picture, as the layers of one texture.
  function sendLayers(slot, picture, { width, height, layers }, isSmall) {
    const target = gl.TEXTURE_2D_ARRAY;
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(target, gl.createTexture());
    const levels = isSmall ? 1 : Math.log2(width) + 1;
    gl.texStorage3D(target, levels, gl.R8, width, height, layers);
    gl.texSubImage3D(target, 0, 0, 0, 0, width, height, layers, gl.RED, gl.UNSIGNED_BYTE, picture);
    goAround(target, isSmall);
    if (!isSmall) {
      gl.generateMipmap(target);
    }
  }

  function setMaps(maps) {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    makeTexture(gl, SLOTS.earth, gl.LINEAR);
    const { width, height } = maps.earth;
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(width) + 1, gl.RGBA8, width, height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, maps.earth);
    gl.generateMipmap(gl.TEXTURE_2D);
    goAround(gl.TEXTURE_2D, false);
    sendLayers(SLOTS.relief, maps.relief, RELIEF, false);
    sendLayers(SLOTS.seasons, maps.seasons, SEASONS, true);
    // The graphics card has its own copy now.
    Object.values(maps).forEach((map) => map.close());
  }

  // values: numbers and lists of numbers by their names in the shader. cut: the part of the picture that shows, in units.
  function draw(values, cut) {
    gl.useProgram(earth.program);
    for (const [name, value] of Object.entries(values)) {
      if (typeof value === "number") {
        gl.uniform1f(earth.at(name), value);
      } else {
        gl[`uniform${value.length}fv`](earth.at(name), value);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    shower.show({
      x: cut.x * pixels,
      y: cut.y * pixels,
      width: cut.width * pixels,
      height: cut.height * pixels,
    });
  }

  return { canvas, quality, draw, setMaps, artMs: null };
}

async function start() {
  isStarting = true;
  const old = globe;
  let made = null;
  try {
    const maps = readMaps();
    // A failure of the maps counts below, also when the graphics card fails first.
    maps.catch(() => {});
    made = await startGlobe(getShownQuality());
    made.canvas.addEventListener("webglcontextlost", () => forget(made));
    // A calm blue ball shows until the maps are here. An old globe in another quality stays until then.
    if (old === null) {
      globe = made;
    }
    made.setMaps(await maps);
    made.artMs = old === null ? performance.now() : -Infinity;
    globe = made;
    if (old !== null) {
      forget(old);
    }
    failure = { failures: 0, failedAt: null };
  } catch (error) {
    console.warn("The painted globe did not load. " + error.message);
    failure = { failures: failure.failures + 1, failedAt: Date.now() };
    if (made !== null) {
      forget(made);
    }
  }
  isStarting = false;
}

// The browser can take the graphics card away, for example after a sleep. Then the globe starts again.
function forget(old) {
  old.canvas.remove();
  if (globe === old) {
    globe = null;
  }
}

// True when the painted globe can be drawn now. It starts the loading, and tries again some time after a failure.
export function isPaintedGlobeReady() {
  if (!hasGraphicsCard()) {
    return false;
  }
  const isWaiting = failure.failedAt !== null && !isTimeToAskAgain(failure, FIRST_RETRY_SECONDS);
  const isOther = globe !== null && globe.quality !== getShownQuality();
  if ((globe === null || isOther) && !isStarting && !isWaiting) {
    start();
  }
  return globe !== null;
}

// True while the graphics card gets its program for the first time: then only the space shows for a moment.
export function isPaintedGlobeComing() {
  return globe === null && isStarting && failure.failures === 0;
}

// For the tools, which take a picture once the maps are there. It gives up when they do not come.
export async function waitForPaintedGlobe() {
  while (isPaintedGlobeReady() ? globe.artMs === null : isStarting) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  if (globe !== null) {
    globe.artMs = -Infinity;
  }
}

function getDayOfYear(date) {
  const shown = toShownTime(date);
  return (shown - new Date(shown.getFullYear(), 0, 1)) / (24 * 3600 * 1000);
}

// The month with its share, for the maps of the seasons: 0 is the middle of January.
function getMonth(date) {
  const shown = toShownTime(date);
  const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
  return (shown.getMonth() + (shown.getDate() - 0.5) / days + 11.5) % 12;
}

// The painting fades in over the blue ball.
function getArtShare() {
  if (globe.artMs === null) {
    return 0;
  }
  return Math.min(1, (performance.now() - globe.artMs) / 1000 / ART_FADE_SECONDS);
}

// Draws the Earth for the page time now. view: see globe-math.js. opacity: how much of it shows over the scene. Gives its
// canvas.
export function drawPaintedGlobe(now, view, sunPoint, opacity) {
  const { canvas } = globe;
  const day = getDayOfYear(now);
  const seconds = performance.now() / 1000;
  const phase = getMoonPhase(now);
  const moonPoint = getMoonPoint(sunPoint, phase, day);
  const centerLatitude = (view.centerLatitude * Math.PI) / 180;
  const values = {
    uTime: prefersLessMotion() ? 0 : seconds % 86400,
    uArt: getArtShare(),
    uBall: [view.centerX, view.centerY, view.radius],
    uTurn: [
      Math.sin(centerLatitude),
      Math.cos(centerLatitude),
      (view.centerLongitude * Math.PI) / 180,
    ],
    uSunWay: getDirection(sunPoint.latitude, sunPoint.longitude, view),
    uMoonWay: getDirection(moonPoint.latitude, moonPoint.longitude, view),
    uStarTurn: getStarTurn(sunPoint, day),
    uMonth: getMonth(now),
    uPlace: getDirection(place.latitude, place.longitude, view),
    uClouds: getCloudTurns(now),
    uAurora: [
      ...getDirection(MAGNETIC_POLE.latitude, MAGNETIC_POLE.longitude, view),
      getStorm(now, place.longitude),
    ],
  };
  const scale = getCoverScale();
  const shown = { width: window.innerWidth / scale, height: window.innerHeight / scale };
  const pixelRatio = scale * window.devicePixelRatio;
  setCanvasSize(canvas, shown.width * pixelRatio, shown.height * pixelRatio);
  globe.draw(values, {
    x: (background.width - shown.width) / 2,
    y: (background.height - shown.height) / 2,
    ...shown,
  });
  canvas.hidden = false;
  canvas.style.opacity = opacity;
  return canvas;
}

function setCanvasSize(canvas, width, height) {
  if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) {
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
  }
}

// The scene shows again, or the globe of globe-picture.js.
export function hidePaintedGlobe() {
  if (globe !== null) {
    globe.canvas.hidden = true;
  }
}
