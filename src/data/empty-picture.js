// Is there anything to see on a picture? Fog, snow on the lens, a dead camera and a plain night give one even color. Judged very small: there
// a scene keeps its edges (a ridge, a horizon, the lights of a town), and fog has none, also when one side of it is lighter.
const WIDTH = 32;
const HEIGHT = 18;
// The browser makes it this many times larger, and the mean of each block counts: a browser alone may lose the thin line of the lights of
// a town when it makes a picture so small in one go.
const BLOCK = 4;
// Many sources write a name and a time there.
const EDGE_ROWS = 2;
const EDGE_COLUMNS = 1;
// This part of the steps from one pixel to the next is smaller than the one that counts, so one bright pixel makes no scene.
const COUNTED_STEP = 0.98;
// Eyes see a step against the light around it, so a small one counts in the dark. The part that is always added keeps out the noise of a
// black picture.
const DARK_LIGHT = 24;
// Measured on 200 real pictures: fog and black ones have 0.06 or less, a snowy forest in haze 0.09, a town at night across a bay 0.10.
const LEAST_CONTRAST = 0.07;

// The light of each of WIDTH x HEIGHT blocks, from 0 to 255. pixels: red, green, blue and alpha of each pixel, as a canvas gives them.
function getLights(pixels) {
  const lights = new Array(WIDTH * HEIGHT).fill(0);
  for (let i = 0; i < pixels.length / 4; i++) {
    const x = Math.floor((i % (WIDTH * BLOCK)) / BLOCK);
    const y = Math.floor(i / (WIDTH * BLOCK * BLOCK));
    const light = 0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
    lights[y * WIDTH + x] += light / BLOCK ** 2;
  }
  return lights;
}

// How strong the edges are, against the light of the picture. lights: WIDTH x HEIGHT of them, row by row.
export function getContrast(lights) {
  const steps = [];
  let sum = 0;
  let count = 0;
  const [right, bottom] = [WIDTH - EDGE_COLUMNS - 1, HEIGHT - EDGE_ROWS - 1];
  for (let y = EDGE_ROWS; y <= bottom; y++) {
    for (let x = EDGE_COLUMNS; x <= right; x++) {
      const light = lights[y * WIDTH + x];
      sum += light;
      count += 1;
      if (x < right) {
        steps.push(Math.abs(light - lights[y * WIDTH + x + 1]));
      }
      if (y < bottom) {
        steps.push(Math.abs(light - lights[(y + 1) * WIDTH + x]));
      }
    }
  }
  steps.sort((a, b) => a - b);
  return steps[Math.floor(steps.length * COUNTED_STEP)] / (sum / count + DARK_LIGHT);
}

export const isEmpty = (lights) => getContrast(lights) < LEAST_CONTRAST;

// address: of a picture that is loaded already, and that the page may read.
export async function isEmptyPicture({ address }) {
  const image = new Image();
  image.src = address;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * BLOCK;
  canvas.height = HEIGHT * BLOCK;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return isEmpty(getLights(context.getImageData(0, 0, canvas.width, canvas.height).data));
}
