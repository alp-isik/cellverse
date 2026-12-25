// Is there anything to see on a picture? Fog, snow on the lens, a dead camera and a plain night give one even color. Judged very small:
// there a scene keeps its edges (a ridge, a horizon), and fog has none, also when one side of it is lighter.
const WIDTH = 128;
const HEIGHT = 72;
// Many sources write a name and a time there.
const EDGE_ROWS = 8;
const EDGE_COLUMNS = 4;
// Edges are looked for between blocks of so many pixels, so the noise of a night camera is none.
const BLOCK = 4;
// This part of the steps from one block to the next is smaller than the one that counts, so a leaf or a drop makes no scene.
const COUNTED_STEP = 0.98;
// Eyes see a step against the light around it, so a small one counts in the dark. This is always added: a black picture has noise too.
const DARK_LIGHT = 24;
// Measured on 200 real pictures: fog and black ones have 0.06 or less, a snowy forest in haze 0.08, Fuji in soft light 0.12.
const LEAST_CONTRAST = 0.07;
// The lamps of a town far away are too small for an edge. In a dark picture a few lighter pixels are enough: a black one has none at all.
const DARK_MEAN = 80;
const LAMP_LIGHT = 30;
const LEAST_LAMPS = 3;
// A black picture has some noise from its JPEG.
const BLACK_LIGHT = 16;

const getMean = (numbers) => numbers.reduce((sum, number) => sum + number, 0) / numbers.length;

// Rows with the light of each pixel, from 0 to 255, without the edges of the picture.
function getRows(pixels) {
  const rows = [];
  for (let y = EDGE_ROWS; y < HEIGHT - EDGE_ROWS; y++) {
    const row = [];
    for (let x = EDGE_COLUMNS; x < WIDTH - EDGE_COLUMNS; x++) {
      const at = (y * WIDTH + x) * 4;
      row.push(0.299 * pixels[at] + 0.587 * pixels[at + 1] + 0.114 * pixels[at + 2]);
    }
    rows.push(row);
  }
  return rows;
}

// The same rows, with the mean of each block.
function toBlocks(rows) {
  const blocks = [];
  for (let y = 0; y < rows.length; y += BLOCK) {
    const lines = rows.slice(y, y + BLOCK);
    const row = [];
    for (let x = 0; x < lines[0].length; x += BLOCK) {
      row.push(getMean(lines.flatMap((line) => line.slice(x, x + BLOCK))));
    }
    blocks.push(row);
  }
  return blocks;
}

// How strong the edges are, against the light of the picture.
function getContrast(blocks, mean) {
  const steps = blocks.flatMap((row, y) =>
    row.flatMap((light, x) =>
      [row[x + 1], blocks[y + 1]?.[x]]
        .filter((next) => next !== undefined)
        .map((next) => Math.abs(next - light)),
    ),
  );
  steps.sort((a, b) => a - b);
  return steps[Math.floor(steps.length * COUNTED_STEP)] / (mean + DARK_LIGHT);
}

// pixels: red, green, blue and alpha of WIDTH x HEIGHT pixels, as a canvas gives them.
export function isEmpty(pixels) {
  const rows = getRows(pixels);
  const lights = rows.flat();
  const mean = getMean(lights);
  const lamps = lights.filter((light) => light > mean + LAMP_LIGHT).length;
  if (mean < DARK_MEAN && lamps >= LEAST_LAMPS) {
    return false;
  }
  return getContrast(toBlocks(rows), mean) < LEAST_CONTRAST;
}

// Not even one lamp. Fog and a night with one light are not black.
export const isBlack = (pixels) =>
  getRows(pixels)
    .flat()
    .every((light) => light < BLACK_LIGHT);

// A white card with a few words on it. The card of California has 83% of nearly pure white, and its snowiest picture about 25%.
const WHITE_LIGHT = 240;
const LEAST_WHITE = 0.6;
export function isWhiteCard(pixels) {
  const lights = getRows(pixels).flat();
  return lights.filter((light) => light > WHITE_LIGHT).length > lights.length * LEAST_WHITE;
}

// address: of a picture that is loaded already, and that the page may read.
async function readPixels({ address }) {
  const image = new Image();
  image.src = address;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, WIDTH, HEIGHT);
  return context.getImageData(0, 0, WIDTH, HEIGHT).data;
}

export const isEmptyPicture = async (picture) => isEmpty(await readPixels(picture));
export const isBlackPicture = async (picture) => isBlack(await readPixels(picture));
export const isWhiteCardPicture = async (picture) => isWhiteCard(await readPixels(picture));
