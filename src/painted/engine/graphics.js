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

// Copies the last picture into the frame of the old one, for a change that comes over it pixel by pixel.
export function copyFrame(gl, from, to, { width, height }) {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
  gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
}
