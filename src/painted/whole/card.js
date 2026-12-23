// The graphics card of all whole paintings: one canvas with its programs, its clouds and stars, and the pictures of the people
// and birds. To compile the programs takes a Windows PC seconds, so the views share them, and the next view only brings its art
// (see screen.js).

import { makeCityTextures } from "../engine/city-textures.js";
import { CLOUD_PROGRAMS, makeCloudMaker } from "../engine/cloud-maker.js";
import { makePrograms, makeShower, makeTexture, openCanvas } from "../engine/graphics.js";
import { HEIGHT, WIDTH } from "../engine/grid.js";
import { CORNERS, SHOW } from "../engine/shader-tools.js";
import { sendStars } from "../engine/star-sky.js";
import { PUPPETS, PUPPET_CORNERS, PUPPET_PICTURES, makePuppetSheet } from "../puppets/sheet.js";
import { loadPicture } from "./art.js";
import { FRONT } from "./shaders/front.js";
import { getLandProgram } from "./shaders/land.js";
import { SPRITES, SPRITE_CORNERS } from "./shaders/sprites.js";
import { NUMBERS_EACH } from "./stage.js";

// How many pixels make a unit. "fine" shows the painting pixel for pixel.
const UNITS = { fine: 2.4, pixel: 1 };
// The pictures that the programs read, each on a texture slot of its own. The clouds and the stars have the slots 16 to 18.
const PICTURES = [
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
const SHOW_SLOTS = { picture: PICTURES.length, old: PICTURES.length + 1 };
const FIRST_PUPPET_SLOT = SHOW_SLOTS.old + 1;
const SLOTS = Object.fromEntries([
  ...PICTURES.map((name, slot) => [name, slot]),
  ...PUPPET_PICTURES.map((name, i) => [name, FIRST_PUPPET_SLOT + i]),
]);
// Here a picture is sent, while the others stay where the view that shows reads them.
const SENDING_SLOT = 19;

// By quality.
const cards = new Map();

// The card for a quality. makeCanvas: gives the canvas for a new one.
export function getCard(quality, makeCanvas) {
  if (!cards.has(quality)) {
    cards.set(quality, makeCard(quality, makeCanvas()));
  }
  return cards.get(quality);
}

function makeCard(quality, canvas) {
  const unit = UNITS[quality];
  const grid = { quality, unit, width: WIDTH * unit, height: HEIGHT * unit };
  const gl = openCanvas(canvas);
  const programs = new Map();
  const sharedPictures = new Map();
  let puppetSheet = null;
  // The screens of the views that have their art here (see screen.js), and the one that was drawn last.
  const screens = new Set();
  const frame = gl.createFramebuffer();
  const emptyPicture = send(null);
  const card = {
    canvas,
    grid,
    gl,
    frame,
    slots: SLOTS,
    emptyPicture,
    shown: null,
    getProgram,
    getSharedPicture,
    getPuppetSheet,
    send,
    sendBytes,
    addScreen: (screen) => screens.add(screen),
    dropScreen,
    tools: null,
  };
  card.tools = startTools();
  // A failed start is told to each view that waits for it, and the next view starts again.
  card.tools.catch(forget);
  canvas.addEventListener("webglcontextlost", forget);

  // The program of 2 shaders, [corners, colors], as a promise. Each one is compiled once.
  function getProgram(texts) {
    const key = texts.join("");
    if (!programs.has(key)) {
      programs.set(
        key,
        makePrograms(gl, [texts]).then(([program]) => program),
      );
    }
    return programs.get(key);
  }

  // What every view uses. The compiling of all programs starts at once, so they are done at the same time.
  async function startTools() {
    const [land, sprites, front, showProgram, ...cloudPrograms] = await Promise.all(
      [
        [CORNERS, getLandProgram(null)],
        [SPRITE_CORNERS, SPRITES],
        [CORNERS, FRONT],
        [CORNERS, SHOW],
        ...CLOUD_PROGRAMS,
      ].map(getProgram),
    );
    const shower = makeShower(gl, showProgram, { canvas, grid, slots: SHOW_SLOTS, frame });
    addDepth();
    return {
      land,
      sprites,
      front,
      shower,
      clouds: makeCloudMaker(gl, cloudPrograms),
      starSlot: sendStars(gl),
      setCity: makeCityTextures(gl, { picture: SLOTS.uCity, mask: SLOTS.uCityMask }),
      spriteList: makeSpriteList(),
      noList: gl.createVertexArray(),
    };
  }

  // The picture also knows how far away each of its pixels is.
  function addDepth() {
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, grid.width, grid.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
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

  // Where the people, animals and birds are put together, for the views that have some.
  function getPuppetSheet() {
    puppetSheet ??= getProgram([PUPPET_CORNERS, PUPPETS]).then((program) =>
      makePuppetSheet(gl, program, SLOTS),
    );
    return puppetSheet;
  }

  // A picture on the card. source: null for an empty one. isSmooth: it is also read between its pixels. levels: how many smaller
  // copies of it there are, "all" for as many as it can have.
  function send(source, { isSmooth = false, levels = 1 } = {}) {
    const { width, height } = source ?? { width: 1, height: 1 };
    const most = Math.floor(Math.log2(Math.max(width, height))) + 1;
    const count = levels === "all" ? most : levels;
    const texture = makeTexture(gl, SENDING_SLOT, isSmooth ? gl.LINEAR : gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, count, gl.RGBA8, width, height);
    if (source === null) {
      return texture;
    }
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (count > 1) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    return texture;
  }

  // Colors as a picture: 4 bytes each, so many in a row.
  function sendBytes(bytes, width) {
    const height = bytes.length / 4 / width;
    const texture = makeTexture(gl, SENDING_SLOT, gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    return texture;
  }

  // A picture that more views use, by its address: it is loaded once, and stays. look: see send.
  function getSharedPicture(url, look) {
    if (!sharedPictures.has(url)) {
      const loading = loadPicture(url).then((source) => {
        const texture = send(source, look);
        source.close();
        return texture;
      });
      loading.catch(() => sharedPictures.delete(url));
      sharedPictures.set(url, loading);
    }
    return sharedPictures.get(url);
  }

  // With its last view, the card goes too.
  function dropScreen(screen) {
    screens.delete(screen);
    if (card.shown === screen) {
      card.shown = null;
    }
    if (screens.size === 0) {
      forget();
      // Only a lost context gives its memory back at once.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  }

  function forget() {
    canvas.remove();
    if (cards.get(quality) === card) {
      cards.delete(quality);
    }
  }

  return card;
}
