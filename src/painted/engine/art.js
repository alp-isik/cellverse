// Reads painted pieces: a picture whose grey value is the color number, and the list of places and palettes.

import { toRgb } from "./math.js";

export async function fetchFile(url, options) {
  const answer = await fetch(url, options);
  if (!answer.ok) {
    throw new Error(`The art did not load (${answer.status}): ${url}`);
  }
  return answer;
}

// art: the addresses { picture, list } of a sheet.
async function readNumbers(art) {
  const [data, picture] = await Promise.all([
    fetchFile(art.list).then((answer) => answer.json()),
    fetchFile(art.picture).then(async (answer) => createImageBitmap(await answer.blob())),
  ]);
  const canvas = new OffscreenCanvas(picture.width, picture.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(picture, 0, 0);
  function cut(box) {
    const bytes = ctx.getImageData(box.x, box.y, box.width, box.height).data;
    const numbers = new Uint8Array(box.width * box.height);
    for (let i = 0; i < numbers.length; i++) {
      numbers[i] = bytes[i * 4];
    }
    return numbers;
  }
  return { data, cut };
}

// The pieces of a sheet: { width, height, spare, group, colors, palette }. spare: the columns past the left and the
// right edge of the picture (0 for a piece that stands alone).
export async function loadPieces(art) {
  const { data, cut } = await readNumbers(art);
  const palettes = Object.fromEntries(
    Object.entries(data.palettes).map(([group, colors]) => [group, colors.map(toRgb)]),
  );
  return Object.fromEntries(
    Object.entries(data.pieces).map(([piece, box]) => [
      piece,
      {
        width: box.width,
        height: box.height,
        spare: box.spare ?? 0,
        group: box.group,
        colors: cut(box),
        palette: palettes[box.group],
      },
    ]),
  );
}

// The figures of a sheet: { name: { pose: [{ width, height, left, hand, colors }] } }.
export async function loadFigures(art) {
  const { data, cut } = await readNumbers(art);
  for (const poses of Object.values(data.figures)) {
    for (const pose of Object.keys(poses)) {
      poses[pose] = poses[pose].map((box) => ({ ...box, colors: cut(box) }));
    }
  }
  return data.figures;
}
