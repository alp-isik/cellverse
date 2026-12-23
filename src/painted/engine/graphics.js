// The start of a picture on the graphics card (WebGL 2), the same for both engines: the canvas, its programs and its
// textures.

export function openCanvas(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
  });
  if (gl === null) {
    throw new Error("The graphics card gave no canvas.");
  }
  return gl;
}

// Compiles programs. It takes a second the first time, so the browser does it beside the page: asking for the result too
// early would stop the page until it is there. codes: [corners, colors] of each one. Gives { program, at } for each one:
// at gives the place of a value by its name.
export async function makePrograms(gl, codes) {
  const programs = codes.map((texts) => {
    const program = gl.createProgram();
    const shaders = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((type, i) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, texts[i]);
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

// An empty texture on a slot. It stays bound there.
export function makeTexture(gl, slot, filter) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + slot);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

// Another place, and any change for a visitor who asked for less motion: the old picture fades into the new one.
export const FADE_SECONDS = 1.2;

// Shows a painted picture in the window (SHOW in shader-tools.js), and keeps an old one for a soft fade to a new picture.
// shower: the program. slots: the texture slots of the picture and of the old one. frame: where the picture is painted.
export function makeShower(gl, shower, { canvas, grid, slots, frame }) {
  const { width, height } = grid;
  const picture = makeTexture(gl, slots.picture, gl.LINEAR);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  const old = makeTexture(gl, slots.old, gl.LINEAR);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  attach(frame, picture);
  const oldFrame = gl.createFramebuffer();
  attach(oldFrame, old);
  const copyArray = gl.createVertexArray();
  const whole = { x: 0, y: 0, width, height };
  // How much of the picture shows over the old one.
  let fade = 1;
  // The part that showed last, and how far to the side and down the old picture lies under the new one, in pixels.
  let lastCut = whole;
  let shift = { x: 0, y: 0 };
  let isOldElsewhere = false;

  function attach(buffer, texture) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  }

  // Keeps what shows now as the old picture, also in the middle of a fade. isOtherPlace: the next picture shows another part
  // of itself (see its cut), and the old one stays where it is on the screen.
  function keepPicture({ isOtherPlace = false } = {}) {
    if (fade < 1) {
      // The old picture is laid over the new one, as far as it still shows.
      gl.enable(gl.BLEND);
      gl.blendColor(0, 0, 0, 1 - fade);
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      paint(frame, whole, { ...whole, ...shift }, { slot: slots.old, share: 1 });
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, oldFrame);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    fade = 0;
    shift = { x: 0, y: 0 };
    isOldElsewhere = isOtherPlace;
  }

  // slot: the picture that is painted. share: how much of it shows over the old one.
  function paint(target, size, cut, { slot, share }) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, size.width, size.height);
    gl.useProgram(shower.program);
    gl.bindVertexArray(copyArray);
    gl.uniform1i(shower.at("uOld"), slots.old);
    gl.uniform1i(shower.at("uPicture"), slot);
    gl.uniform1f(shower.at("uFade"), share);
    // The rows of a texture go up.
    gl.uniform2f(shower.at("uOldShift"), shift.x / width, -shift.y / height);
    gl.uniform4f(shower.at("uCut"), cut.x, cut.y, cut.width, cut.height);
    gl.uniform2f(shower.at("uWindow"), size.width, size.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Shows a part of the picture: cut is { x, y, width, height } in its pixels. Over its top edge the sky goes on in one
  // color.
  function show(cut) {
    if (isOldElsewhere) {
      shift = { x: lastCut.x - cut.x, y: lastCut.y - cut.y };
      isOldElsewhere = false;
    }
    lastCut = cut;
    paint(null, canvas, cut, { slot: slots.picture, share: fade });
  }

  return { keepPicture, show, setFade: (value) => (fade = value) };
}
