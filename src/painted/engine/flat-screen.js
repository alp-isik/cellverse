// Shows the numbers of a frame without a graphics card that has WebGL 2: the painting, its colors, the mirror of the
// water, the lamps and the city. No wind in the leaves, no soft sky, and no rain, snow or northern lights in the air.
// It has the same functions as screen.js.

import { FAMILY, KIND, LAYER, getLayer, withFamily } from "./numbers.js";
import { clamp, getDither, getNoise, getRandom, pack } from "./math.js";

const MOON_COLOR = [238, 232, 214];

export function makeFlatScreen(canvas, grid) {
  const { width, height, margin, stride, unit, getIndex } = grid;
  const picture = new OffscreenCanvas(width, height);
  const ctx = picture.getContext("2d");
  const image = ctx.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const shown = canvas.getContext("2d");
  const numbers = {};
  const widths = {};
  const values = {};
  const places = {};
  let near = null;
  let table = null;
  // The pixels of the city, 1 for a unit, or null.
  let city = null;
  let cityVersion = null;
  // The colors of the sky, and what they were made for: they change only with the hour and the weather.
  let sky = null;
  let skyKey = "";
  // The picture before a change, and at which share of the change each pixel turns.
  let old = null;
  let turns = null;

  const opaque = (color) => (color | 0xff000000) >>> 0;

  function getLamp(u, v) {
    let light = 0;
    values.uPool.forEach(([x, y, w, h], i) => {
      const [halo, pool, isFar] = values.uLampPower[i];
      if (isFar) {
        return;
      }
      const [hx, hy, hw, hh] = values.uHalo[i];
      light += Math.max(0, 1 - Math.hypot((u - x) / w, (v - y) / h)) * pool;
      light += Math.max(0, 1 - Math.hypot((u - hx) / hw, (v - hy) / hh)) * halo;
    });
    return light * 0.25 * values.uLamp;
  }

  // The sky in steps, the shine around the sun or the moon, and its disc.
  function getSky(x, y) {
    const at = clamp(y / (places.uHorizon * unit)) * 7;
    const band = Math.min(6, Math.floor(at));
    const [discX, discY, radius] = values.uDisc;
    const away = Math.hypot(x / unit - discX, y / unit - discY) - radius;
    if (away < 0) {
      return pack(values.uIsSun ? values.uSun.map((value) => value * 255) : MOON_COLOR);
    }
    const dither = getDither(x, y);
    const shine = Math.floor((0.7 * Math.exp(-away / 26) * values.uPower + dither / 8) * 8) / 8;
    const part = Math.floor((at - band) * 4 + dither) / 4;
    return pack(
      values.uBands[band].map((value, i) => {
        const color = value + (values.uBands[band + 1][i] - value) * part;
        return (color + (values.uGlow[i] - color) * clamp(shine)) * 255;
      }),
    );
  }

  function updateSky() {
    const key = [values.uBands, values.uDisc, values.uGlow, values.uSun, values.uPower].join();
    if (key === skyKey) {
      return;
    }
    skyKey = key;
    sky ??= new Uint32Array(width * places.uWaterTop);
    for (let i = 0; i < sky.length; i++) {
      sky[i] = getSky(i % width, Math.floor(i / width));
    }
  }

  // The city stands before the sky and the mountains, in the air before it. 0 where there is none.
  function getCity(x, y, far) {
    if (city === null || (far > 0 && table[far] >>> 24 !== KIND.mountain)) {
      return 0;
    }
    const at =
      (Math.floor(y / unit) * (width / unit) + Math.floor(x / unit) - values.uCityShift) * 4;
    if (city[at + 3] < 128) {
      return 0;
    }
    const haze = values.uCityHaze;
    return pack([0, 1, 2].map((i) => city[at + i] + (haze[i] * 255 - city[at + i]) * haze[3]));
  }

  function getWater(x, down) {
    const number = numbers.uWater[down * widths.uWater + x + places.uWaterSpare];
    const mirror = number >> 12;
    const row = places.uWaterTop - 1 - down;
    if (mirror === 0 || row < 0) {
      return table[withFamily(number, 0)];
    }
    const wobble = Math.sin(down * 0.55 - values.uTime * 1.1) * Math.min(2.4, down * 0.045);
    const far = numbers.uFar[row * stride + x + margin + Math.round(wobble)];
    return table[far > 0 ? withFamily(far, mirror) : withFamily(number, 0)];
  }

  function getColor(x, y) {
    const number = near[getIndex(x, y)];
    const layer = getLayer(number);
    if (number > 0 && layer !== LAYER.water && layer !== LAYER.smoke) {
      const isLit =
        values.uLamp > 0 &&
        table[number] >>> 24 !== KIND.light &&
        getLamp(x / unit, y / unit) > 0.2 + 0.6 * getDither(x, y);
      return table[isLit ? withFamily(number, FAMILY.glow) : number];
    }
    if (y >= places.uWaterTop) {
      return getWater(x, y - places.uWaterTop);
    }
    const far = numbers.uFar[getIndex(x, y)];
    const building = getCity(x, y, far);
    if (building !== 0) {
      return building;
    }
    const seen = far || numbers.uClouds[getIndex(x, y)];
    return seen > 0 ? table[seen] : sky[y * width + x];
  }

  function draw(cut) {
    updateSky();
    const isChanging = old !== null && values.uChange < 1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        pixels[i] = isChanging && turns[i] > values.uChange ? old[i] : opaque(getColor(x, y));
      }
    }
    ctx.putImageData(image, 0, 0);
    show(cut);
  }

  // Over the top edge of the picture the sky goes on in one color.
  function show({ x, y, width: cutWidth, height: cutHeight }) {
    shown.imageSmoothingEnabled = false;
    const fullWidth = canvas.width;
    const fullHeight = canvas.height;
    if (y < 0) {
      shown.drawImage(picture, x, 0, 1, 1, 0, 0, fullWidth, fullHeight);
    }
    const top = Math.max(0, y);
    const zoom = fullHeight / cutHeight;
    const shownHeight = cutHeight - (top - y);
    shown.drawImage(
      picture,
      x,
      top,
      cutWidth,
      shownHeight,
      0,
      (top - y) * zoom,
      fullWidth,
      shownHeight * zoom,
    );
  }

  function keepPicture() {
    old = pixels.slice();
    turns ??= Float32Array.from(pixels, (_, i) => {
      const x = (i % width) / unit;
      const y = Math.floor(i / width) / unit;
      const clump = 0.5 * getNoise(x / 24, y / 24) + 0.26 * getNoise(x / 6, y / 6);
      return clump + 0.24 * getRandom(x, y);
    });
  }

  function setCity(cityPicture, version) {
    if (cityPicture === null) {
      city = null;
      cityVersion = null;
    } else if (version !== cityVersion) {
      const { width: w, height: h } = cityPicture;
      city = cityPicture.getContext("2d").getImageData(0, 0, w, h).data;
      cityVersion = version;
    }
  }

  return {
    isFlat: true,
    setNumbers: (name, data, size) => {
      numbers[name] = data;
      widths[name] = size;
    },
    setNear: (data) => (near = data),
    setTable: (data) => (table = data),
    setCity,
    setValues: (data) => Object.assign(values, data),
    setPlaces: (data) => Object.assign(places, data),
    keepPicture,
    draw,
    show,
    finish: () => {},
  };
}
