// Shows the numbers of a frame with the graphics card (WebGL 2). The numbers are textures, and the colors of the hour
// are one small texture, so a new hour changes 256 x 256 colors and not a million pixels.

import { makeCityTextures } from "../engine/city-textures.js";
import { CLOUD_PROGRAMS, makeCloudMaker } from "../engine/cloud-maker.js";
import { makePrograms, makeShower, makeTexture, openCanvas } from "../engine/graphics.js";
import { CORNERS, SHOW } from "../engine/shader-tools.js";
import { LAMPS, PAINT, PATHS, RINGS } from "./shaders.js";
import { sendStars } from "../engine/star-sky.js";

const TABLE_SIZE = 256;
// The slots of the finished picture and of the one before it, after the ones of the numbers.
const SHOW_SLOTS = { picture: 8, old: 9 };
const CITY_SLOTS = { picture: 10, mask: 11 };

// horizon: the row where the sky ends, in units.
export async function createScreen(canvas, grid, horizon) {
  const gl = openCanvas(canvas);
  const [paint, showProgram, cloudPainter, cloudShaper] = await makePrograms(gl, [
    [CORNERS, PAINT],
    [CORNERS, SHOW],
    ...CLOUD_PROGRAMS,
  ]);
  const empty = gl.createVertexArray();
  const clouds = makeCloudMaker(gl, [cloudPainter, cloudShaper], horizon);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const names = ["uNear", "uFar", "uWater", "uTable", "uBoat", "uBoatRoom"];
  const textures = Object.fromEntries(
    names.map((name) => [name, makeTexture(gl, SHOW_SLOTS.picture, gl.NEAREST)]),
  );
  const frame = gl.createFramebuffer();
  const shower = makeShower(gl, showProgram, { canvas, grid, slots: SHOW_SLOTS, frame });
  startNumbers("uNear", grid.stride, grid.height);
  use("uTable");
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, TABLE_SIZE, TABLE_SIZE);
  gl.useProgram(paint.program);
  names.forEach((name, i) => gl.uniform1i(paint.at(name), i));
  gl.uniform1i(paint.at("uClouds"), clouds.slot);
  gl.uniform1i(paint.at("uStars"), sendStars(gl));
  gl.uniform1i(paint.at("uCity"), CITY_SLOTS.picture);
  gl.uniform1i(paint.at("uCityMask"), CITY_SLOTS.mask);
  const setCity = makeCityTextures(gl, CITY_SLOTS);
  gl.uniform2i(paint.at("uSize"), grid.width, grid.height);
  gl.uniform1i(paint.at("uUnit"), grid.unit);
  gl.uniform1i(paint.at("uMargin"), grid.margin);
  gl.uniform1i(paint.at("uFine"), grid.unit > 1 ? 1 : 0);

  function use(name) {
    gl.activeTexture(gl.TEXTURE0 + names.indexOf(name));
    gl.bindTexture(gl.TEXTURE_2D, textures[name]);
  }

  function startNumbers(name, width, height) {
    use(name);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16UI, width, height);
  }

  // Sends a whole picture of numbers, like "uFar" or "uWater". Its size is always the same.
  const started = new Set();
  function setNumbers(name, numbers, width) {
    const height = numbers.length / width;
    if (!started.has(name)) {
      startNumbers(name, width, height);
    }
    started.add(name);
    use(name);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      width,
      height,
      gl.RED_INTEGER,
      gl.UNSIGNED_SHORT,
      numbers,
    );
  }

  // Sends only the boxes of the near land where something changed: { x, y, width, height }, from the left margin on.
  function setNear(numbers, boxes) {
    use("uNear");
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, grid.stride);
    for (const { x, y, width, height } of boxes) {
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        x,
        y,
        width,
        height,
        gl.RED_INTEGER,
        gl.UNSIGNED_SHORT,
        numbers,
      );
    }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  }

  // Sends the colors, or only some rows of 256 of them.
  function setTable(table, from = 0, to = TABLE_SIZE) {
    use("uTable");
    const bytes = new Uint8Array(table.buffer, from * TABLE_SIZE * 4, (to - from) * TABLE_SIZE * 4);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      from,
      TABLE_SIZE,
      to - from,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      bytes,
    );
  }

  const lists = { uHalo: 4, uPool: 4, uLampPower: 3, uPath: 4, uPathLook: 2, uRing: 4, uBands: 3 };
  const counts = {
    uHalo: LAMPS,
    uPool: LAMPS,
    uLampPower: LAMPS,
    uPath: PATHS,
    uPathLook: PATHS,
    uRing: RINGS,
  };

  // Gives the values of a frame to the program: numbers, colors and places, by their name in shaders.js.
  function setValues(values) {
    gl.useProgram(paint.program);
    for (const [name, value] of Object.entries(values)) {
      const place = paint.at(name);
      if (name in lists) {
        const flat = new Float32Array((counts[name] ?? value.length) * lists[name]);
        value.slice(0, counts[name]).forEach((item, i) => flat.set(item, i * lists[name]));
        gl[`uniform${lists[name]}fv`](place, flat);
      } else if (typeof value === "boolean") {
        gl.uniform1i(place, value ? 1 : 0);
      } else if (typeof value === "number") {
        gl.uniform1f(place, value);
      } else if (value instanceof Float32Array) {
        gl.uniform1fv(place, value);
      } else {
        gl[`uniform${value.length}fv`](place, value);
      }
    }
  }

  function setPlaces(places) {
    gl.useProgram(paint.program);
    for (const [name, value] of Object.entries(places)) {
      gl.uniform1i(paint.at(name), value);
    }
  }

  // Paints the picture, and shows it.
  function draw(cut) {
    gl.useProgram(paint.program);
    gl.bindVertexArray(empty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    shower.show(cut);
  }

  // Before draw: the next part of the clouds, see cloud-maker.js.
  const drawClouds = (values, way) => setValues(clouds.draw(values, way));

  // Only for tests: waits until the graphics card is done.
  function finish() {
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  return {
    setNumbers,
    setNear,
    setTable,
    setCity,
    setValues,
    setPlaces,
    keepPicture: shower.keepPicture,
    setFade: shower.setFade,
    drawClouds,
    draw,
    show: shower.show,
    finish,
  };
}
