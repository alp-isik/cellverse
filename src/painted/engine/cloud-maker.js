// Runs the clouds on the graphics card (cloud-shaders.js). Clouds are slow and cost a lot of work, so a new picture of them
// is made in strips over some frames, and the last 2 pictures are mixed into each other in the meantime.

import { CLOUDS, CLOUD_GRAIN, CLOUD_SHAPES, SHAPE_SIZE } from "./cloud-shaders.js";
import { WIDTH } from "./grid.js";
import { CORNERS } from "./shader-tools.js";

// These come after the slots of all other textures.
const SLOTS = { clouds: 16, shapes: 17 };
const COLUMNS = WIDTH * CLOUD_GRAIN;
// Each picture has 2 layers (heaps, thin clouds), and there are 3 pictures: the last 2, and the next one.
const LAYERS = 2;
const PICTURES = 3;
// A picture of the clouds takes so many frames, and fewer while the weather or the hour runs.
const STRIPS = 10;
const QUICK_STRIPS = 3;

// The programs of the clouds, for makePrograms.
export const CLOUD_PROGRAMS = [
  [CORNERS, CLOUDS],
  [CORNERS, CLOUD_SHAPES],
];

// programs: the 2 of CLOUD_PROGRAMS. horizon: the row where the sky ends, in units. Without it, setHorizon comes before draw.
export function makeCloudMaker(gl, [painter, shaper], horizon = null) {
  const array = gl.createVertexArray();
  const shapes = startTexture(gl.TEXTURE_3D, SLOTS.shapes, gl.LINEAR, gl.REPEAT);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, SHAPE_SIZE, SHAPE_SIZE, SHAPE_SIZE);
  makeShapes();
  gl.useProgram(painter.program);
  gl.uniform1i(painter.at("uShapes"), SLOTS.shapes);

  // The room of the clouds: so many rows, their texture and the frames that they are painted in.
  let rows = 0;
  let clouds = null;
  let frames = [];

  // The numbers of the pictures: the older one that shows, the newer one, and the one in work.
  let order = [0, 1, 2];
  let done = 0;
  // The clouds of the picture in work. It is one moment, also when it takes some frames.
  let work = null;
  let isEmpty = true;
  if (horizon !== null) {
    setHorizon(horizon);
  }

  // The sky ends at another row. The clouds that were there are gone.
  function setHorizon(row) {
    isEmpty = true;
    const needed = Math.ceil(row * CLOUD_GRAIN);
    if (needed === rows) {
      return;
    }
    rows = needed;
    gl.deleteTexture(clouds);
    frames.forEach((frame) => gl.deleteFramebuffer(frame));
    clouds = startTexture(gl.TEXTURE_2D_ARRAY, SLOTS.clouds, gl.NEAREST, gl.CLAMP_TO_EDGE);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, COLUMNS, rows, LAYERS * PICTURES);
    frames = Array.from({ length: PICTURES }, (_, picture) =>
      makeFrame(clouds, picture * LAYERS, LAYERS),
    );
    gl.useProgram(painter.program);
    gl.uniform1f(painter.at("uRows"), rows);
  }

  function startTexture(kind, slot, filter, wrap) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(kind, texture);
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, filter);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) {
      gl.texParameteri(kind, side, wrap);
    }
    return texture;
  }

  function makeFrame(texture, first, count) {
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    const places = Array.from({ length: count }, (_, i) => gl.COLOR_ATTACHMENT0 + i);
    places.forEach((place, i) =>
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, place, texture, 0, first + i),
    );
    gl.drawBuffers(places);
    return frame;
  }

  // The block of noise, once.
  function makeShapes() {
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, SHAPE_SIZE, SHAPE_SIZE);
    gl.useProgram(shaper.program);
    gl.bindVertexArray(array);
    for (let slice = 0; slice < SHAPE_SIZE; slice++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, shapes, 0, slice);
      gl.uniform1f(shaper.at("uSlice"), slice);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.deleteFramebuffer(frame);
  }

  // Paints a share of the rows of the picture in work, from one share to another.
  function paint(from, to) {
    const first = Math.floor(from * rows);
    const last = Math.ceil(to * rows);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frames[order[2]]);
    gl.viewport(0, 0, COLUMNS, rows);
    gl.useProgram(painter.program);
    gl.bindVertexArray(array);
    for (const [name, value] of Object.entries(work)) {
      gl[`uniform${value.length}fv`](painter.at(name), value);
    }
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, first, COLUMNS, last - first);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }

  // One frame. values: see getCloudValues in lights.js. isAtOnce: another picture, with no way from the last one to it.
  // isQuick: the weather or the light runs. Gives the values for cloudsOver.
  function draw(values, { isAtOnce, isQuick }) {
    if (values.uHeaps[0] <= 0 && values.uHigh[0] + values.uHigh[1] <= 0) {
      isEmpty = true;
      return { uHasClouds: 0, uCloudLayers: [0, 0, 0] };
    }
    if (isAtOnce || isEmpty) {
      work = values;
      paint(0, 1);
      const made = order[2];
      order = [made, made, (made + 1) % PICTURES];
      done = 0;
      isEmpty = false;
    } else {
      work = done === 0 ? values : work;
      const next = Math.min(1, done + 1 / (isQuick ? QUICK_STRIPS : STRIPS));
      paint(done, next);
      done = next;
    }
    const layers = [order[0] * LAYERS, order[1] * LAYERS, done];
    if (done >= 1) {
      const [older, newer, made] = order;
      // The older one is free, but not when both were the same picture.
      const free = older === newer ? [0, 1, 2].find((i) => i !== newer && i !== made) : older;
      order = [newer, made, free];
      done = 0;
    }
    return { uHasClouds: 1, uCloudLayers: layers };
  }

  return { draw, setHorizon, slot: SLOTS.clouds };
}
