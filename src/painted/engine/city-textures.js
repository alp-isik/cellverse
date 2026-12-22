// The 2 pictures of a painted skyline on the graphics card, for both kinds of painted views (see painted-city.js).

import { makeTexture } from "./graphics.js";

// picture and mask: the numbers of 2 free texture slots. Gives setCity(city): city is { id, picture, mask } or null. It is sent only
// when it is a new one.
export function makeCityTextures(gl, slots) {
  let shownId = null;
  let textures = [];

  function send(slot, source) {
    const isEmpty = source === null;
    const { width, height } = isEmpty ? { width: 1, height: 1 } : source;
    const levels = isEmpty ? 1 : Math.floor(Math.log2(Math.max(width, height))) + 1;
    const texture = makeTexture(gl, slot, gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, width, height);
    if (!isEmpty) {
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    return texture;
  }

  function sendBoth(city) {
    textures.forEach((texture) => gl.deleteTexture(texture));
    textures = [send(slots.picture, city?.picture ?? null), send(slots.mask, city?.mask ?? null)];
  }

  sendBoth(null);
  return function setCity(city) {
    if (city !== null && city.id !== shownId) {
      shownId = city.id;
      sendBoth(city);
    }
  };
}
