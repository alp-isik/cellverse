// Films the painted views frame by frame and finds what moves wrong:
//   node tools/world-check/film.js films.json out-folder [seconds]
// films.json: a list of { name, place, time, weather, address }, see world-page.js. It steps the clock of the page by a
// sixtieth of a second, so no frame is lost on a slow PC. For each film it writes a report and the frames before, at and
// after each spot that it found:
// - jumps: a frame that differs far more from the last one than its neighbors do,
// - pops: the same in one block of 16 x 16 units,
// - loop: after how many seconds the picture comes closest to itself again, and how close (0 is the same picture). A weak
//   measure: a loop of a small part hides in the rest,
// - flow: how fast each row of blocks moves to the right, in units a second,
// - still: the share of the blocks where nothing moves in the whole film.

const fs = require("fs");
const path = require("path");
const { startTestServer, startChrome } = require("../test-browser.js");
const { openWorld } = require("./world-page.js");

const FRAMES_A_SECOND = 60;
const MOST_SPOTS = 14;

// Runs in the page: draws all frames, and measures each one against the last one.
function measure(frames) {
  const [WIDTH, HEIGHT, BLOCK] = [640, 360, 16];
  const [across, down] = [WIDTH / BLOCK, Math.floor(HEIGHT / BLOCK)];
  const small = document.createElement("canvas");
  Object.assign(small, { width: WIDTH, height: HEIGHT });
  const context = small.getContext("2d", { willReadFrequently: true });
  const tiny = document.createElement("canvas");
  Object.assign(tiny, { width: 80, height: 45 });
  const tinyContext = tiny.getContext("2d", { willReadFrequently: true });
  let last = null;
  const found = { frames: [], blocks: [], signs: [], same: 0, upper: [], lower: [] };
  const upper = new Float64Array(down);
  const lower = new Float64Array(down);
  for (let frame = 0; frame < frames; frame++) {
    window.moveClock(1000 / 60);
    const canvas = document.querySelector("canvas.painted-view:not([hidden])");
    context.drawImage(canvas, 0, 0, WIDTH, HEIGHT);
    const { data } = context.getImageData(0, 0, WIDTH, HEIGHT);
    const grey = new Float32Array(WIDTH * HEIGHT);
    for (let i = 0; i < grey.length; i++) {
      grey[i] = 0.3 * data[4 * i] + 0.59 * data[4 * i + 1] + 0.11 * data[4 * i + 2];
    }
    if (last !== null) {
      const sums = new Float32Array(across * down);
      let all = 0;
      for (let y = 0; y < down * BLOCK; y++) {
        const row = Math.floor(y / BLOCK);
        for (let x = 0; x < WIDTH; x++) {
          const i = y * WIDTH + x;
          const change = grey[i] - last[i];
          sums[row * across + Math.floor(x / BLOCK)] += Math.abs(change);
          all += Math.abs(change);
          if (x > 0 && x < WIDTH - 1 && Math.abs(change) > 0.6) {
            const slope = (grey[i + 1] - grey[i - 1]) / 2;
            upper[row] -= change * slope;
            lower[row] += slope * slope;
          }
        }
      }
      if (all === 0) {
        found.same += 1;
      } else {
        found.frames.push([frame, all / grey.length]);
        found.blocks.push(Array.from(sums, (sum) => Math.round((sum / BLOCK / BLOCK) * 100) / 100));
        if (frame % 6 < 2) {
          tinyContext.drawImage(small, 0, 0, 80, 45);
          const sign = tinyContext.getImageData(0, 0, 80, 45).data;
          found.signs.push([frame, Array.from({ length: 3600 }, (_, i) => sign[4 * i + 1])]);
        }
      }
    }
    last = grey;
  }
  found.flow = Array.from(upper, (sum, i) => (lower[i] > 2000 ? (sum / lower[i]) * 30 : 0));
  return found;
}

const getMedian = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

function findSpots({ frames, blocks, signs, same, flow }, count) {
  const values = frames.map(([, value]) => value);
  const around = (list, i, reach) =>
    list.slice(Math.max(0, i - reach), i).concat(list.slice(i + 1, i + 1 + reach));
  const jumps = [];
  const pops = [];
  values.forEach((value, i) => {
    const usual = getMedian(around(values, i, 8));
    // The first frame has only the empty canvas before it.
    if (i > 0 && value > 0.25 && value > 1.9 * usual) {
      jumps.push({ frame: frames[i][0], change: Number((value / usual).toFixed(1)) });
    }
  });
  const jumpFrames = new Set(jumps.map(({ frame }) => frame));
  const size = blocks[0].length;
  const moving = new Array(size).fill(0);
  for (let block = 0; block < size; block++) {
    const own = blocks.map((list) => list[block]);
    moving[block] = Math.max(...own);
    own.forEach((value, i) => {
      if (value < 3.5 || jumpFrames.has(frames[i][0])) {
        return;
      }
      const usual = Math.max(...around(own, i, 4));
      if (value > 3 * Math.max(0.6, usual)) {
        const [x, y] = [(block % 40) * 16, Math.floor(block / 40) * 16];
        pops.push({ frame: frames[i][0], x, y, change: value });
      }
    });
  }
  pops.sort((a, b) => b.change - a.change);
  // The closest later picture to each of the first ones.
  let loop = { seconds: 0, share: 1 };
  const differ = (a, b) => a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length;
  const usual = getMedian(signs.slice(10).map(([, sign]) => differ(sign, signs[0][1])));
  for (let step = 15; step < signs.length - 20; step++) {
    let sum = 0;
    for (const first of [0, 5, 10, 15]) {
      sum += differ(signs[first][1], signs[first + step][1]) / 4;
    }
    const share = sum / Math.max(0.01, usual);
    if (share < loop.share) {
      loop = { seconds: (signs[step][0] - signs[0][0]) / 60, share: Number(share.toFixed(2)) };
    }
  }
  return {
    count,
    drawn: frames.length,
    same,
    jumps,
    popCount: pops.length,
    pops: pops.slice(0, 40),
    loop,
    flow: flow.map((value) => Number(value.toFixed(1))),
    still: Number((moving.filter((value) => value < 0.3).length / size).toFixed(2)),
  };
}

async function main() {
  const [filmsFile, outDir, seconds = "20"] = process.argv.slice(2);
  const count = Number(seconds) * FRAMES_A_SECOND;
  fs.mkdirSync(outDir, { recursive: true });
  const server = await startTestServer();
  const browser = await startChrome({ withGraphicsCard: true });
  for (const { name, ...world } of JSON.parse(fs.readFileSync(filmsFile, "utf8"))) {
    const reportFile = path.join(outDir, name + ".json");
    if (fs.existsSync(reportFile)) {
      continue;
    }
    const first = await openWorld(browser, server.url, world);
    const found = await first.page.evaluate(measure, count);
    await first.close();
    const report = { ...findSpots(found, count), errors: first.errors };
    fs.writeFileSync(reportFile, JSON.stringify(report));
    // The same film again, for the pictures of the spots: the clock makes it the same.
    const wanted = new Set([0, 300, 600, 900]);
    for (const { frame } of [...report.jumps.slice(0, 6), ...report.pops.slice(0, MOST_SPOTS)]) {
      for (const at of [frame - 2, frame, frame + 2]) wanted.add(at);
    }
    const second = await openWorld(browser, server.url, world);
    let at = -1;
    for (const frame of [...wanted].filter((n) => n >= 0 && n < count).sort((a, b) => a - b)) {
      const data = await second.page.evaluate((steps) => {
        for (let i = 0; i < steps; i++) window.moveClock(1000 / 60);
        const canvas = document.querySelector("canvas.painted-view:not([hidden])");
        const copy = document.createElement("canvas");
        Object.assign(copy, { width: canvas.width, height: canvas.height });
        copy.getContext("2d").drawImage(canvas, 0, 0);
        return copy.toDataURL("image/png");
      }, frame - at);
      at = frame;
      fs.writeFileSync(
        path.join(outDir, `${name}-${String(frame).padStart(4, "0")}.png`),
        Buffer.from(data.split(",")[1], "base64"),
      );
    }
    await second.close();
    console.log(
      name,
      `drawn ${report.drawn}/${count} jumps ${report.jumps.length} pops ${report.popCount} loop ${report.loop.seconds}s@${report.loop.share} still ${report.still} ${report.errors.join(" ")}`,
    );
  }
  await browser.close();
  await server.close();
}

main();
