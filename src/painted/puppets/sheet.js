// The sheet of the puppets: in each frame every person and animal is put together on it from its bent parts, each one in a
// cell of its own. Then the sprites take them from there, like any other painted piece (see screen.js).

import { makeTexture } from "../engine/graphics.js";
import { CORNER_NUMBERS } from "./skin.js";

export const SHEET = { width: 2048, height: 1024 };

export const PUPPET_CORNERS = `#version 300 es
layout(location = 0) in vec2 aPlace;
layout(location = 1) in vec2 aSheet;
layout(location = 2) in float aRow;
layout(location = 3) in vec4 aColor;
out vec2 vSheet;
flat out int vRow;
out vec4 vColor;
void main() {
  vSheet = aSheet;
  vRow = int(floor(aRow + 0.5));
  vColor = aColor;
  gl_Position = vec4(aPlace.x / ${SHEET.width / 2}.0 - 1.0, aPlace.y / ${SHEET.height / 2}.0 - 1.0, 0.0, 1.0);
}`;

// A row from 0 on: the part holds numbers, and the row of the palettes has their colors. -1: a part in its own colors, and
// -2: the shape of a part of numbers, in one color. -3: the shape of a part in its own colors. -4: a part in its own light and
// shade, dyed in one color. -5: a part of a bird. -6: one flat color.
export const PUPPETS = `#version 300 es
precision highp float;
precision highp int;
in vec2 vSheet;
flat in int vRow;
in vec4 vColor;
out vec4 color;
uniform sampler2D uPeople, uThings, uPuppetColors, uBirds;
vec4 colorAt(ivec2 place) {
  int value = int(texelFetch(uPeople, place, 0).r * 255.0 + 0.5);
  if (value == 0) return vec4(0.0);
  return vRow < 0 ? vec4(1.0) : vec4(texelFetch(uPuppetColors, ivec2(value, vRow), 0).rgb, 1.0);
}
void main() {
  vec4 own;
  if (vRow == -6) {
    own = vec4(1.0);
  } else if (vRow == -5) {
    own = texture(uBirds, vSheet / vec2(textureSize(uBirds, 0)));
    own.a = smoothstep(0.25, 0.75, own.a);
  } else if (vRow == -1 || vRow < -2) {
    own = texture(uThings, vSheet / vec2(textureSize(uThings, 0)));
    own.a = smoothstep(0.3, 0.7, own.a);
    if (vRow == -4) own.rgb = vec3(1.35 * dot(own.rgb, vec3(0.3, 0.59, 0.11)) + 0.04);
  } else {
    // The 4 numbers around a place, mixed as colors.
    vec2 at = vSheet - 0.5;
    ivec2 corner = ivec2(floor(at));
    vec2 share = fract(at);
    own = mix(mix(colorAt(corner), colorAt(corner + ivec2(1, 0)), share.x), mix(colorAt(corner + ivec2(0, 1)), colorAt(corner + ivec2(1, 1)), share.x), share.y);
    own.rgb /= max(own.a, 0.001);
    own.a = smoothstep(0.3, 0.7, own.a);
  }
  if (own.a < 0.01) discard;
  color = vec4(own.rgb * vColor.rgb, 1.0) * own.a * vColor.a;
}`;

const PIECES = ["uPeople", "uThings", "uPuppetColors", "uBirds"];
// So many squares of skin fit in a frame.
export const MOST_SQUARES = 9000;

// program: { program, at } of the shaders above. slots: the numbers of free texture slots, for PIECES and for the sheet. Gives
// setArt, setColors and draw(list), which draws nothing before the art is there.
export function makePuppetSheet(gl, { program, at }, slots) {
  let hasArt = false;
  const send = (name, source) => {
    const texture = makeTexture(gl, slots[name], name === "uPeople" ? gl.NEAREST : gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texStorage2D(
      gl.TEXTURE_2D,
      name === "uBirds" ? 5 : 1,
      gl.RGBA8,
      source.width,
      source.height,
    );
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return texture;
  };
  const sheet = makeTexture(gl, slots.uPuppets, gl.LINEAR);
  const levels = 5;
  gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, SHEET.width, SHEET.height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, levels - 1);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0);
  const corners = makeCorners();
  gl.useProgram(program);
  PIECES.forEach((name) => gl.uniform1i(at(name), slots[name]));

  // The pictures: a view has people and things, or birds, or all.
  function setArt({ people, things, birds }) {
    if (people !== undefined) {
      send("uPeople", people);
      send("uThings", things);
    }
    if (birds !== undefined) {
      send("uBirds", birds);
      // A bird far away is much smaller than its painting.
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    hasArt = true;
  }

  // Four corners make a square of 2 triangles.
  function makeCorners() {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    [2, 2, 1, 4].reduce((from, size, place) => {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, CORNER_NUMBERS * 4, from * 4);
      return from + size;
    }, 0);
    const order = new Uint16Array(MOST_SQUARES * 6);
    for (let i = 0; i < MOST_SQUARES; i++) {
      order.set(
        [0, 1, 2, 2, 1, 3].map((corner) => corner + i * 4),
        i * 6,
      );
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { array, buffer };
  }

  // The colors of all looks: a row for each one.
  function setColors(bytes, width) {
    makeTexture(gl, slots.uPuppetColors, gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, bytes.length / 4 / width);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      width,
      bytes.length / 4 / width,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      bytes,
    );
  }

  // Puts all puppets of a frame together. list: see take in skin.js.
  function draw({ numbers, squares }) {
    if (squares === 0 || !hasArt) {
      return;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, SHEET.width, SHEET.height);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(program);
    gl.bindVertexArray(corners.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners.buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      numbers.subarray(0, squares * 4 * CORNER_NUMBERS),
      gl.DYNAMIC_DRAW,
    );
    gl.drawElements(gl.TRIANGLES, squares * 6, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.BLEND);
    // Far away a puppet is small: the smaller copies of the sheet keep it calm.
    gl.activeTexture(gl.TEXTURE0 + slots.uPuppets);
    gl.bindTexture(gl.TEXTURE_2D, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  return { draw, setArt, setColors };
}
