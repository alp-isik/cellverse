// Shows a whole painting with the graphics card (WebGL 2): first the land, then every sprite on top of it, then the
// rain and the light in the air. The land also writes its depth, so a sprite hides behind what is nearer. All views share the
// card (see card.js). A screen holds what one view has there: its art, the program of its water, and its values.

import { WIDTH } from "../engine/grid.js";
import { CORNERS } from "../engine/shader-tools.js";
import { getWaterProgram } from "./shaders/land.js";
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
// The pictures of the art (see loadPictures in art.js): the name of each one in the programs, and how the card reads it.
const SMOOTH = { isSmooth: true, levels: "all" };
const ART = {
  painting: ["uPainting", SMOOTH],
  bare: ["uBare", SMOOTH],
  mask: ["uMask"],
  more: ["uMore"],
  sprites: ["uSheet", SMOOTH],
};

// All values of a program, listed once: { place, kind (the name of the function that sends it), zeros }.
const listedValues = new WeakMap();

function listValues(gl, { program }) {
  if (!listedValues.has(program)) {
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    const list = Array.from({ length: count }, (_, i) => {
      const { name, type, size } = gl.getActiveUniform(program, i);
      const place = gl.getUniformLocation(program, name);
      const numbers = { [gl.FLOAT]: 1, [gl.FLOAT_VEC2]: 2, [gl.FLOAT_VEC3]: 3, [gl.FLOAT_VEC4]: 4 };
      if (type in numbers) {
        const each = numbers[type];
        return { place, kind: `uniform${each}fv`, zeros: new Float32Array(size * each) };
      }
      // Whole numbers, yes or no, and the slots of pictures.
      const each = type === gl.INT_VEC2 ? 2 : 1;
      return { place, kind: `uniform${each}iv`, zeros: new Int32Array(size * each) };
    });
    listedValues.set(program, list);
  }
  return listedValues.get(program);
}

// Another task of the page can run first, so a click never waits for all pictures of a view.
const giveWay = () => new Promise((resolve) => setTimeout(resolve));

// card: see card.js. skyRow: where the sky ends, in units. hasPuppets: people, animals or birds that are put together (see
// puppets/sheet.js). start comes first, then showArt, and in each frame take, the values and draw.
export function makeWholeScreen(card, { skyRow, hasPuppets }) {
  const { gl, grid, slots } = card;
  let tools = null;
  let puppetSheet = null;
  let waterPainter = null;
  // False while the land shows the water as it is painted, because its program is not compiled yet.
  let isWaterMoving = false;
  let canFreeze = false;
  let art = null;
  // All art of this view that is on the card.
  const sent = new Set();
  // The colors of the figures and puppets, by their names in the programs.
  const colors = {};
  let isFree = false;
  const screen = {
    start,
    makeArt,
    showArt,
    dropArt,
    loadShared,
    take,
    hasNewWater: () => waterPainter !== null && !isWaterMoving,
    moveWater,
    isWaterReady: () => waterPainter !== null,
    setPalettes: (bytes, width) => setColors("uPalettes", bytes, width),
    setPuppetColors: (bytes, width) => setColors("uPuppetColors", bytes, width),
    setCity: (city) => tools.setCity(city),
    setValues: (values) => setValues(getPainters(), values),
    drawClouds,
    keepPicture: (options) => tools.shower.keepPicture(options),
    setFade: (fade) => tools.shower.setFade(fade),
    draw,
    free,
  };
  card.addScreen(screen);

  // water: the code of the water of the view (shaders/sea.js and others). It is done when the view can be drawn. Gives
  // { moving }, a promise for the program of the water, which can take longer.
  async function start(water) {
    const moving = card.getProgram([CORNERS, getWaterProgram(water)]).then((program) => {
      waterPainter = program;
      listValues(gl, program);
    });
    // Without it, the water stands still.
    moving.catch((error) => console.warn("The water does not move. " + error.message));
    canFreeze = water.includes("uIce");
    [tools, puppetSheet] = await Promise.all([
      card.tools,
      hasPuppets ? card.getPuppetSheet() : null,
    ]);
    return { moving };
  }

  // Sends the pictures of the view to the card, one after the other: see loadPictures in art.js. sheetScale: how many times
  // smaller its sheet of sprites is than the boxes of the sprites say. shared: see loadShared. Gives the art for showArt.
  async function makeArt(pictures, { sheetScale, shared = null }) {
    const { painting, sprites } = pictures;
    const made = {
      own: {},
      shared,
      values: {
        uScale: painting.width / WIDTH,
        uHasBare: pictures.bare !== undefined,
        uSheetSize: [sprites.width * sheetScale, sprites.height * sheetScale],
      },
    };
    for (const [name, picture] of Object.entries(pictures)) {
      const [nameInProgram, look] = ART[name];
      made.own[nameInProgram] = card.send(picture, look);
      // The graphics card has its own copy now.
      picture.close();
      await giveWay();
    }
    sent.add(made);
    if (isFree) {
      dropArt(made);
    }
    return made;
  }

  // The figures, people and birds of the view: see getSharedPictures in art.js.
  async function loadShared(pictures) {
    const loading = Object.entries(pictures).map(async ([name, { url, look }]) => [
      name,
      await card.getSharedPicture(url, look),
    ]);
    return Object.fromEntries(await Promise.all(loading));
  }

  const deletePictures = (pictures) =>
    Object.values(pictures).forEach((picture) => gl.deleteTexture(picture));

  function dropArt(old) {
    deletePictures(old.own);
    sent.delete(old);
  }

  // Shows this art, also in place of the one that is there.
  function showArt(next) {
    if (art !== null) {
      dropArt(art);
    }
    art = next;
    if (card.shown === screen) {
      readArt();
    }
  }

  function readArt() {
    for (const [name] of Object.values(ART)) {
      readPicture(name, art.own[name]);
    }
    for (const name of ["uFigures", "uPeople", "uThings", "uBirds"]) {
      readPicture(name, art.shared?.[name]);
    }
    setValues(getPainters(), art.values);
  }

  // The programs read this picture under its name.
  function readPicture(name, picture = card.emptyPicture) {
    gl.activeTexture(gl.TEXTURE0 + slots[name]);
    gl.bindTexture(gl.TEXTURE_2D, picture);
  }

  function setColors(name, bytes, width) {
    colors[name] = card.sendBytes(bytes, width);
  }

  // Before each frame: the card reads the art and the values of this view. Gives true when another view was there.
  function take() {
    if (card.shown === screen) {
      return false;
    }
    card.shown = screen;
    isWaterMoving = waterPainter !== null;
    tools.clouds.setHorizon(skyRow);
    getPainters().forEach(startValues);
    readArt();
    for (const name of ["uPalettes", "uPuppetColors"]) {
      readPicture(name, colors[name]);
    }
    return true;
  }

  // The program of the water takes over from the land.
  function moveWater() {
    isWaterMoving = true;
    startValues(waterPainter);
    setValues([waterPainter], art.values);
  }

  const getLands = () => (isWaterMoving ? [waterPainter, tools.land] : [tools.land]);
  const getPainters = () => [...getLands(), tools.sprites, tools.front];

  // The values that stay the same for a view. The last view can have left values that this one does not know, so all of them
  // start at 0.
  function startValues(painter) {
    gl.useProgram(painter.program);
    listValues(gl, painter).forEach(({ place, kind, zeros }) => gl[kind](place, zeros));
    setValues([painter], {
      uSize: { integers: [grid.width, grid.height] },
      uFine: grid.unit > 1,
      uUnit: { integer: Math.floor(grid.unit) },
      uPixels: grid.unit,
      uClouds: { integer: tools.clouds.slot },
      uStars: { integer: tools.starSlot },
      ...Object.fromEntries(Object.entries(slots).map(([name, slot]) => [name, { integer: slot }])),
    });
  }

  // Gives values to each program that knows them, by their name in the shaders.
  function setValues(painters, values) {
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

  // Before draw: the next part of the clouds, see cloud-maker.js.
  function drawClouds(values, way) {
    setValues(getPainters(), tools.clouds.draw(values, way));
  }

  // Paints the picture and shows it. stage: { numbers, count, puppets }, see stage.js. hasFront: something lies before it all.
  // ice: how much of the water is frozen, for a view whose water can.
  function draw(stage, cut, { hasFront, ice }) {
    drawPuppets(stage.puppets);
    gl.bindFramebuffer(gl.FRAMEBUFFER, card.frame);
    gl.viewport(0, 0, grid.width, grid.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.ALWAYS);
    gl.depthMask(true);
    gl.bindVertexArray(tools.noList);
    setValues([tools.land], { uIsWaterStill: !isWaterMoving, uStillIce: canFreeze ? ice : 0 });
    for (const { program } of getLands()) {
      gl.useProgram(program);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.depthMask(false);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (stage.count > 0) {
      gl.useProgram(tools.sprites.program);
      gl.bindVertexArray(tools.spriteList.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, tools.spriteList.buffer);
      const numbers = stage.numbers.subarray(0, stage.count * NUMBERS_EACH);
      gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, stage.count);
    }
    gl.disable(gl.DEPTH_TEST);
    if (hasFront) {
      gl.useProgram(tools.front.program);
      gl.bindVertexArray(tools.noList);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    tools.shower.show(cut);
  }

  // The first art has no pictures of them: then nobody is there.
  function drawPuppets(puppets) {
    if (puppetSheet === null) {
      return;
    }
    if (art.shared === null) {
      puppetSheet.clear();
    } else {
      puppetSheet.draw(puppets);
    }
  }

  // The view goes: its pictures leave the card.
  function free() {
    isFree = true;
    sent.forEach(dropArt);
    deletePictures(colors);
    card.dropScreen(screen);
  }

  return screen;
}
