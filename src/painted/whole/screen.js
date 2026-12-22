// Shows a whole painting with the graphics card (WebGL 2): first the land, then every sprite on top of it, then the
// rain and the light in the air. The land also writes its depth, so a sprite hides behind what is nearer.

import { copyFrame, makePrograms, makeTexture, openCanvas } from "../engine/graphics.js";
import { CORNERS, SHOW } from "../engine/shaders.js";
import { FRONT } from "./shaders/front.js";
import { PUPPETS, PUPPET_CORNERS, makePuppetSheet } from "../puppets/sheet.js";
import { getLandProgram } from "./shaders/land.js";
import { SPRITES, SPRITE_CORNERS } from "./shaders/sprites.js";
import { NUMBERS_EACH } from "./stage.js";

// The numbers of a list that the programs know, by its name: how many each item has.
const LISTS = {
  uLamps: 4,
  uBands: 3,
  uBeamLine: 4,
  uBeamLook: 3,
  uBoats: 4,
  uRing: 4,
  uPosts: 3,
  uShoreLights: 1,
  uStreaks: 4,
};
const TEXTURES = [
  "uPainting",
  "uBare",
  "uMask",
  "uMore",
  "uOld",
  "uSheet",
  "uFigures",
  "uPalettes",
  "uCity",
  "uPuppets",
];
// The pictures of the parts of the puppets, for their own program.
const PUPPET_TEXTURES = ["uPeople", "uThings", "uPuppetColors", "uBirds"];
const PICTURE_SLOT = TEXTURES.length;
const FIRST_PUPPET_SLOT = PICTURE_SLOT + 1;

// art: see art.js. grid: { width, height, unit }. artScale: how many pixels of the painting make one unit. water: the
// code of the water of the view (shaders/sea.js and others).
export async function createWholeScreen(canvas, grid, { art, artScale, water }) {
  const gl = openCanvas(canvas);
  const hasPuppets = art.people !== undefined || art.birds !== undefined;
  const [land, sprites, front, shower, puppets] = await makePrograms(gl, [
    [CORNERS, getLandProgram(water)],
    [SPRITE_CORNERS, SPRITES],
    [CORNERS, FRONT],
    [CORNERS, SHOW],
    ...(hasPuppets ? [[PUPPET_CORNERS, PUPPETS]] : []),
  ]);
  const painters = [land, sprites, front];
  const empty = gl.createVertexArray();
  const picture = makeEmpty(PICTURE_SLOT);
  const old = makeEmpty(TEXTURES.indexOf("uOld"));
  const frame = makeFrame(picture, true);
  const oldFrame = makeFrame(old, false);
  sendPicture("uPainting", art.painting, { isSmooth: true });
  sendPicture("uBare", art.bare, { isSmooth: true });
  sendPicture("uMask", art.mask, {});
  sendPicture("uMore", art.more, {});
  sendPicture("uSheet", art.sprites, { isSmooth: true });
  sendPicture("uFigures", art.figures, {});
  let cityTexture = sendPicture("uCity", undefined, {});
  let cityVersion = null;
  const puppetSheet = hasPuppets ? startPuppets() : null;
  const list = makeSpriteList();
  setValues({
    uSize: { integers: [grid.width, grid.height] },
    uFine: grid.unit > 1,
    uUnit: { integer: Math.floor(grid.unit) },
    uPixels: grid.unit,
    uScale: artScale,
    uHasBare: art.bare !== undefined,
    ...Object.fromEntries(TEXTURES.map((name, slot) => [name, { integer: slot }])),
  });

  function startPuppets() {
    const slots = PUPPET_TEXTURES.map((name, i) => [name, FIRST_PUPPET_SLOT + i]);
    const all = { ...Object.fromEntries(slots), uPuppets: TEXTURES.indexOf("uPuppets") };
    return makePuppetSheet(gl, puppets, all, art);
  }

  function makeEmpty(slot) {
    const texture = makeTexture(gl, slot, slot === PICTURE_SLOT ? gl.LINEAR : gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, grid.width, grid.height);
    return texture;
  }

  function makeFrame(texture, hasDepth) {
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (hasDepth) {
      const depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, grid.width, grid.height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    }
    return buffer;
  }

  // Sends a picture of the art, and gives its texture. isSmooth: it is also read between its pixels, and smaller.
  function sendPicture(name, source, { isSmooth = false }) {
    const slot = TEXTURES.indexOf(name);
    const texture = makeTexture(gl, slot, gl.NEAREST);
    if (source === undefined) {
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1);
      return texture;
    }
    const levels = isSmooth ? Math.floor(Math.log2(Math.max(source.width, source.height))) + 1 : 1;
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, source.width, source.height);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (isSmooth) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    return texture;
  }

  // The city of the place: { picture, version, haze }, see painted-city.js, or null. It is sent only when it is a new one.
  function setCity(city) {
    setValues({ uHasCity: city !== null, uCityHaze: city?.haze ?? 0 });
    if (city === null || city.version === cityVersion) {
      return;
    }
    cityVersion = city.version;
    gl.deleteTexture(cityTexture);
    cityTexture = sendPicture("uCity", city.picture, { isSmooth: true });
  }

  // The colors of the figures: 65 colors for each row (see figures.js).
  function setPalettes(bytes, width) {
    makeTexture(gl, TEXTURES.indexOf("uPalettes"), gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, bytes.length / 4 / width);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const height = bytes.length / 4 / width;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  }

  // One small square, drawn once for each sprite with 4 times 4 numbers of its own.
  function makeSpriteList() {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (let place = 0; place < NUMBERS_EACH / 4; place++) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, 4, gl.FLOAT, false, NUMBERS_EACH * 4, place * 16);
      gl.vertexAttribDivisor(place, 1);
    }
    return { array, buffer };
  }

  // Gives the values of a frame to each program that knows them, by their name in the shaders.
  function setValues(values) {
    for (const { program, at } of painters) {
      gl.useProgram(program);
      for (const [name, value] of Object.entries(values)) {
        const place = at(name);
        if (place !== null) {
          setValue(place, name, value);
        }
      }
    }
  }

  function setValue(place, name, value) {
    if (name in LISTS) {
      gl[`uniform${LISTS[name]}fv`](place, value.flat());
    } else if (typeof value === "boolean") {
      gl.uniform1i(place, value ? 1 : 0);
    } else if (typeof value === "number") {
      gl.uniform1f(place, value);
    } else if (value.integer !== undefined) {
      gl.uniform1i(place, value.integer);
    } else if (value.integers !== undefined) {
      gl[`uniform${value.integers.length}iv`](place, value.integers);
    } else if (value instanceof Float32Array) {
      gl.uniform1fv(place, value);
    } else {
      gl[`uniform${value.length}fv`](place, value);
    }
  }

  // Keeps the picture of the last frame as the old one, for a change that comes over it pixel by pixel.
  function keepPicture() {
    copyFrame(gl, frame, oldFrame, grid);
  }

  // Paints the picture and shows it. stage: { numbers, count, puppets }, see stage.js. hasFront: something lies before it all.
  function draw(stage, cut, hasFront) {
    puppetSheet?.draw(stage.puppets);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.ALWAYS);
    gl.depthMask(true);
    gl.useProgram(land.program);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(false);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (stage.count > 0) {
      gl.useProgram(sprites.program);
      gl.bindVertexArray(list.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer);
      const numbers = stage.numbers.subarray(0, stage.count * NUMBERS_EACH);
      gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, stage.count);
    }
    gl.disable(gl.DEPTH_TEST);
    if (hasFront) {
      gl.useProgram(front.program);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    show(cut);
  }

  // Shows a part of the last painted picture: cut is { x, y, width, height } in pixels of the picture.
  function show(cut) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(shower.program);
    gl.bindVertexArray(empty);
    gl.uniform1i(shower.at("uPicture"), PICTURE_SLOT);
    gl.uniform4f(shower.at("uCut"), cut.x, cut.y, cut.width, cut.height);
    gl.uniform2f(shower.at("uWindow"), canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const setPuppetColors = (bytes, width) => puppetSheet.setColors(bytes, width);

  return { setValues, setPalettes, setPuppetColors, setCity, keepPicture, draw, show };
}
