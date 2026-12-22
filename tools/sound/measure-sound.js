// Works out how the lake sounds at some moments, without a speaker, and measures it:
//   node tools/sound/measure-sound.js              prints a table
//   node tools/sound/measure-sound.js <folder>     writes a WAV file of each moment too
// level: how loud it is, in dB under the loudest a file can hold. peak: its loudest sample. low, middle and high: the share of
// its power under 300 Hz, up to 2 kHz, and over it. life: how far the loud moments stand over the quiet ones, in dB. Plain
// wind has about 2, water that laps has more.
// It needs Chrome and the packages (run npm install once), see ../test-browser.js.

const fs = require("fs");
const path = require("path");
const { newTestPage, startChrome, startTestServer } = require("../test-browser.js");

const SECONDS = 24;
const RATE = 44100;
const MOMENTS = [
  { name: "summer-noon", clock: 13, night: 0, at: 1, kind: "clear" },
  { name: "windy-noon", clock: 13, night: 0, at: 1, kind: "clear", wind: 32 },
  { name: "rain", clock: 13, night: 0, at: 1, kind: "rain" },
  { name: "storm", clock: 15, night: 0, at: 1, kind: "storm" },
  { name: "summer-night", clock: 23.5, night: 1, at: 1, kind: "clear" },
  { name: "snow", clock: 13, night: 0, at: 3.4, kind: "snow" },
];

// Runs in the page: plays one moment on a clock that runs faster than the real one, and gives its samples.
async function renderMoment({ moment, seconds, rate }) {
  const { getSeason } = await import("/src/painted/engine/season.js");
  const { getPaintedWeather } = await import("/src/painted/painted-state.js");
  const { WEATHER_LOOKS } = await import("/src/world/weather/weather.js");
  const { getStrike } = await import("/src/world/weather/thunder.js");
  const ctx = new OfflineAudioContext(2, seconds * rate, rate);
  const goOn = ctx.resume.bind(ctx);
  ctx.resume = () => {};
  ctx.suspendAt = ctx.suspend.bind(ctx);
  window.AudioContext = function () {
    return ctx;
  };
  // This clock runs faster than a recording loads, so it waits for each one.
  let loading = 0;
  const load = async (work) => {
    loading++;
    try {
      return await work();
    } finally {
      loading--;
    }
  };
  window.realFetch ??= window.fetch;
  window.fetch = (url) =>
    load(async () => {
      const answer = await window.realFetch(url);
      const bytes = await answer.arrayBuffer();
      return { ok: answer.ok, status: answer.status, arrayBuffer: async () => bytes };
    });
  const decode = ctx.decodeAudioData.bind(ctx);
  ctx.decodeAudioData = (bytes) => load(() => decode(bytes));
  const waitForRecordings = async () => {
    do {
      await new Promise((resolve) => setTimeout(resolve));
    } while (loading > 0);
  };
  // Another address gives a new copy of the module, with no sound started yet.
  const sound = await import("/src/painted/sound.js?moment=" + moment.name);
  const look = WEATHER_LOOKS[moment.kind];
  const weather = getPaintedWeather(look, moment.wind ?? look.wind, look.thunder);
  const start = 1000000;
  const getState = (now) => {
    const { number, fade } = getStrike(now);
    return {
      time: start + now,
      clock: moment.clock,
      weather,
      sky: { hour: moment.clock, sunTimes: { sunrise: 4.5, sunset: 21.8 } },
      strike: look.thunder && fade > 0 ? { x: 420, seed: number, fade } : null,
    };
  };
  const info = { season: getSeason({ at: moment.at }), hour: { night: moment.night }, sounds: {} };
  sound.setSoundOn(true);
  sound.playSound(getState(0), info);
  await waitForRecordings();
  for (let now = 0.05; now < seconds; now += 0.05) {
    ctx.suspendAt(now).then(async () => {
      sound.playSound(getState(ctx.currentTime), info);
      await waitForRecordings();
      goOn();
    });
  }
  const buffer = await ctx.startRendering();
  const samples = [0, 1].map((channel) => buffer.getChannelData(channel));
  // Whole numbers of 16 bits, one channel after the other, as text: a list of numbers would be slow to hand over.
  const bytes = new Uint8Array(new Int16Array(samples[0].length * 2).buffer);
  const numbers = new Int16Array(bytes.buffer);
  samples.forEach((channel, c) =>
    channel.forEach((value, i) => {
      numbers[i * 2 + c] = Math.round(32767 * Math.max(-1, Math.min(1, value)));
    }),
  );
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) {
    text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(text);
}

const toDecibel = (value) => 20 * Math.log10(Math.max(1e-6, value));
const getPower = (list) =>
  Math.sqrt(list.reduce((sum, value) => sum + value * value, 0) / list.length);

// The samples under a frequency: a simple filter, run 2 times.
function getLow(samples, hertz) {
  const share = 1 - Math.exp((-2 * Math.PI * hertz) / RATE);
  let first = 0;
  let second = 0;
  return samples.map((value) => {
    first += share * (value - first);
    second += share * (first - second);
    return second;
  });
}

function measure(numbers) {
  // The first 3 seconds fade in.
  const samples = Float32Array.from({ length: numbers.length / 2 - 3 * RATE }, (_, i) => {
    const at = (i + 3 * RATE) * 2;
    return (numbers[at] + numbers[at + 1]) / 65534;
  });
  const all = getPower(samples) ** 2;
  const low = getPower(getLow(samples, 300)) ** 2 / all;
  const middle = getPower(getLow(samples, 2000)) ** 2 / all - low;
  const parts = [];
  for (let i = 0; i + RATE / 20 <= samples.length; i += RATE / 20) {
    parts.push(getPower(samples.subarray(i, i + RATE / 20)));
  }
  parts.sort((a, b) => a - b);
  const at = (share) => toDecibel(parts[Math.floor(parts.length * share)]);
  return {
    level: toDecibel(Math.sqrt(all)),
    peak: toDecibel(samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0)),
    low,
    middle,
    high: 1 - low - middle,
    life: at(0.95) - at(0.2),
  };
}

function writeWav(file, numbers) {
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + numbers.byteLength, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 4, 28);
  head.writeUInt16LE(4, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(numbers.byteLength, 40);
  fs.writeFileSync(file, Buffer.concat([head, Buffer.from(numbers.buffer)]));
}

async function main() {
  const folder = process.argv[2];
  const server = await startTestServer();
  const browser = await startChrome();
  const page = await newTestPage(browser);
  await page.goto(server.url + "?hour=12&menu=off&painted=off");
  console.log("moment         level   peak    low  middle  high   life");
  for (const moment of MOMENTS) {
    const text = await page.evaluate(renderMoment, { moment, seconds: SECONDS, rate: RATE });
    const bytes = Buffer.from(text, "base64");
    const numbers = new Int16Array(new Uint8Array(bytes).buffer);
    const { level, peak, low, middle, high, life } = measure(numbers);
    const shares = [low, middle, high].map((share) => share.toFixed(2).padStart(6)).join("  ");
    console.log(
      `${moment.name.padEnd(13)}${level.toFixed(1).padStart(7)}${peak.toFixed(1).padStart(7)}${shares}${life.toFixed(1).padStart(7)}`,
    );
    if (folder !== undefined) {
      fs.mkdirSync(folder, { recursive: true });
      writeWav(path.join(folder, moment.name + ".wav"), numbers);
    }
  }
  await browser.close();
  await server.close();
}

main();
