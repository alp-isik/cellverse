// Shows a whole painting with the graphics card (WebGL 2): first the land, then every sprite on top of it, then the
// rain and the light in the air. The land also writes its depth, so a sprite hides behind what is nearer.

import { makeCityTextures } from "../engine/city-textures.js";
import { CLOUD_PROGRAMS, makeCloudMaker } from "../engine/cloud-maker.js";
import { makePrograms, makeShower, makeTexture, openCanvas } from "../engine/graphics.js";
import { WIDTH } from "../engine/grid.js";
import { CORNERS, SHOW } from "../engine/shader-tools.js";
import { sendStars } from "../engine/star-sky.js";
import { FRONT } from "./shaders/front.js";
import { PUPPETS, PUPPET_CORNERS, makePuppetSheet } from "../puppets/sheet.js";
import { getLandPrograms } from "./shaders/land.js";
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
  uStreetLamps: 4,
};
const TEXTURES = [
  "uPainting",
  "uBare",
  "uMask",
  "uMore",
  "uSheet",
  "uFigures",
  "uPalettes",
  "uCity",
  "uCityMask",
  "uPuppets",
];
const SHOW_SLOTS = { picture: TEXTURES.length, old: TEXTURES.length + 1 };
// The pictures of the parts of the puppets, for their own program.
const PUPPET_TEXTURES = ["uPeople", "uThings", "uPuppetColors", "uBirds"];
const FIRST_PUPPET_SLOT = SHOW_SLOTS.old + 1;

// grid: { width, height, unit }. water: the code of the water of the view (shaders/sea.js and others). skyRow: where the sky
// ends, in units. hasPuppets: people, animals or birds that are put together (see puppets/sheet.js). It shows nothing before
// setArt.
export async function createWholeScreen(canvas, grid, { water, skyRow, hasPuppets }) {
  const gl = openCanvas(canvas);
  const [
    waterPainter,
    landPainter,
    sprites,
    front,
    showProgram,
    cloudPainter,
    cloudShaper,
    puppets,
  ] = await makePrograms(gl, [
    ...getLandPrograms(water).map((text) => [CORNERS, text]),
    [SPRITE_CORNERS, SPRITES],
    [CORNERS, FRONT],
    [CORNERS, SHOW],
    ...CLOUD_PROGRAMS,
    ...(hasPuppets ? [[PUPPET_CORNERS, PUPPETS]] : []),
  ]);
  const lands = [waterPainter, landPainter];
  const painters = [...lands, sprites, front];
  const empty = gl.createVertexArray();
  const clouds = makeCloudMaker(gl, [cloudPainter, cloudShaper], skyRow);
  const frame = gl.createFramebuffer();
  const shower = makeShower(gl, showProgram, { canvas, grid, slots: SHOW_SLOTS, frame });
  addDepth();
  const artTextures = new Map();
  const setCity = makeCityTextures(gl, {
    picture: TEXTURES.indexOf("uCity"),
    mask: TEXTURES.indexOf("uCityMask"),
  });
  const puppetSheet = hasPuppets ? startPuppets() : null;
  const list = makeSpriteList();
  setValues({
    uSize: { integers: [grid.width, grid.height] },
    uFine: grid.unit > 1,
    uUnit: { integer: Math.floor(grid.unit) },
    uPixels: grid.unit,
    uClouds: { integer: clouds.slot },
    uStars: { integer: sendStars(gl) },
    ...Object.fromEntries(TEXTURES.map((name, slot) => [name, { integer: slot }])),
  });

  function startPuppets() {
    const slots = PUPPET_TEXTURES.map((name, i) => [name, FIRST_PUPPET_SLOT + i]);
    const all = { ...Object.fromEntries(slots), uPuppets: TEXTURES.indexOf("uPuppets") };
    return makePuppetSheet(gl, puppets, all);
  }

  // The picture also knows how far away each of its pixels is.
  function addDepth() {
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, grid.width, grid.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }

  // The pictures of the view, also in place of the ones that are there. art: see loadPictures in art.js. sheetScale: how many
  // times smaller its sheet of sprites is than the boxes of the sprites say.
  function setArt(art, { sheetScale }) {
    sendPicture("uPainting", art.painting, { isSmooth: true });
    sendPicture("uBare", art.bare, { isSmooth: true });
    sendPicture("uMask", art.mask, {});
    sendPicture("uMore", art.more, {});
    sendPicture("uSheet", art.sprites, { isSmooth: true });
    sendPicture("uFigures", art.figures, {});
    if (art.people !== undefined || art.birds !== undefined) {
      puppetSheet.setArt(art);
    }
    setValues({
      uScale: art.painting.width / WIDTH,
      uHasBare: art.bare !== undefined,
      uSheetSize: [art.sprites.width * sheetScale, art.sprites.height * sheetScale],
    });
    // The graphics card has its own copy of the pictures now.
    Object.values(art).forEach((picture) => picture.close());
  }

  // Sends a picture of the art. isSmooth: it is also read between its pixels, and smaller.
  function sendPicture(name, source, { isSmooth = false }) {
    const slot = TEXTURES.indexOf(name);
    gl.deleteTexture(artTextures.get(name) ?? null);
    artTextures.set(name, makeTexture(gl, slot, gl.NEAREST));
    if (source === undefined) {
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1);
      return;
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

  // Paints the picture and shows it. stage: { numbers, count, puppets }, see stage.js. hasFront: something lies before it all.
  function draw(stage, cut, hasFront) {
    puppetSheet?.draw(stage.puppets);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.ALWAYS);
    gl.depthMask(true);
    gl.bindVertexArray(empty);
    for (const { program } of lands) {
      gl.useProgram(program);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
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
    shower.show(cut);
  }

  // Before draw: the next part of the clouds, see cloud-maker.js.
  const drawClouds = (values, way) => setValues(clouds.draw(values, way));

  const { keepPicture, setFade } = shower;
  const setPuppetColors = (bytes, width) => puppetSheet.setColors(bytes, width);

  return {
    setArt,
    setValues,
    setPalettes,
    setPuppetColors,
    setCity,
    keepPicture,
    setFade,
    drawClouds,
    draw,
  };
}
