// Shows the numbers of a frame with the graphics card (WebGL 2). The numbers are textures, and the colors of the hour
// are one small texture, so a new hour changes 256 x 256 colors and not a million pixels.

import { HEIGHT, WIDTH } from "./grid.js";
import { CORNERS, LAMPS, PAINT, PATHS, RINGS, SHOW } from "./shaders.js";

const TABLE_SIZE = 256;

// Compiles the 2 programs. It takes a second the first time, so the browser does it beside the page: asking for the
// result too early would stop the page until it is there.
async function makePrograms(gl) {
  const programs = [PAINT, SHOW].map((code) => {
    const program = gl.createProgram();
    const shaders = [
      [gl.VERTEX_SHADER, CORNERS],
      [gl.FRAGMENT_SHADER, code],
    ].map(([type, text]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    return { program, shaders };
  });
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const isDone = ({ program }) =>
    parallel === null || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR);
  while (!programs.every(isDone) && !gl.isContextLost()) {
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  return programs.map(({ program, shaders }) => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const reasons = shaders.map((shader) => gl.getShaderInfoLog(shader));
      throw new Error("The shaders do not work: " + [gl.getProgramInfoLog(program), ...reasons]);
    }
    const places = new Map();
    const at = (name) => {
      if (!places.has(name)) {
        places.set(name, gl.getUniformLocation(program, name));
      }
      return places.get(name);
    };
    return { program, at };
  });
}

export async function createScreen(canvas, grid) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
  });
  if (gl === null) {
    throw new Error("The graphics card gave no canvas.");
  }
  const [paint, shower] = await makePrograms(gl);
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const names = ["uNear", "uFar", "uClouds", "uWater", "uTable", "uCity", "uOld"];
  const textures = Object.fromEntries(names.map((name) => [name, makeTexture(gl.NEAREST)]));
  const picture = makeTexture(gl.LINEAR);
  const frame = makeFrame(picture);
  const oldFrame = makeFrame(textures.uOld);
  use("uOld");
  use("uCity");
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, WIDTH, HEIGHT);
  startNumbers("uNear", grid.stride, grid.height);
  use("uTable");
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, TABLE_SIZE, TABLE_SIZE);
  gl.useProgram(paint.program);
  names.forEach((name, i) => gl.uniform1i(paint.at(name), i));
  gl.uniform2i(paint.at("uSize"), grid.width, grid.height);
  gl.uniform1i(paint.at("uUnit"), grid.unit);
  gl.uniform1i(paint.at("uMargin"), grid.margin);
  gl.uniform1i(paint.at("uFine"), grid.unit > 1 ? 1 : 0);

  function makeTexture(filter) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + 8);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  // A texture as big as the picture, to paint in.
  function makeFrame(texture) {
    gl.activeTexture(gl.TEXTURE0 + 8);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, grid.width, grid.height);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return buffer;
  }

  function use(name) {
    gl.activeTexture(gl.TEXTURE0 + names.indexOf(name));
    gl.bindTexture(gl.TEXTURE_2D, textures[name]);
  }

  function startNumbers(name, width, height) {
    use(name);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16UI, width, height);
  }

  // Sends a whole picture of numbers: "uFar", "uClouds" or "uWater". Its size is always the same.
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

  // The city: a canvas of 1 pixel for a unit, sent only when its version is a new one. null: no city.
  let cityVersion = null;
  function setCity(picture, version) {
    gl.useProgram(paint.program);
    gl.uniform1i(paint.at("uHasCity"), picture === null ? 0 : 1);
    if (picture === null || version === cityVersion) {
      return;
    }
    cityVersion = version;
    use("uCity");
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  }

  // Keeps the picture of the last frame as the old one, for a change that comes over it pixel by pixel.
  function keepPicture() {
    const { width, height } = grid;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, oldFrame);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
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
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    show(cut);
  }

  // Shows a part of the last painted picture on the canvas: cut is { x, y, width, height } in pixels of the picture.
  // Over its top edge the sky goes on in one color.
  function show(cut) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(shower.program);
    gl.activeTexture(gl.TEXTURE0 + 8);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.uniform1i(shower.at("uPicture"), 8);
    gl.uniform4f(shower.at("uCut"), cut.x, cut.y, cut.width, cut.height);
    gl.uniform2f(shower.at("uWindow"), canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Only for tests: waits until the graphics card is done.
  function finish() {
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  return {
    isFlat: false,
    setNumbers,
    setNear,
    setTable,
    setCity,
    setValues,
    setPlaces,
    keepPicture,
    draw,
    show,
    finish,
  };
}
