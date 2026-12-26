// What one look at each road camera of a source found. build-roads.js leaves out a camera that is dead with it, and of two that stand
// near the sharper one can come first.
//
// The folder of a source holds what it was asked for: its lists, addresses.json and pictures.json.
import fs from "node:fs/promises";

const DAY_MS = 24 * 3600 * 1000;
// A black picture, and one that shows only fog, snow or a wet lens.
const MIN_BRIGHT = 12;
const MIN_CONTRAST = 14;

export const readText = (folder, file) => fs.readFile(`${folder}/${file}`, "utf8");
export const readList = async (folder, file) => JSON.parse(await readText(folder, file));

// Sorts { picture } with the sharpest one first.
export const bySharp = (a, b) => b.picture.sharp - a.picture.sharp;

// addresses: { id: the address of the picture }. Gives { id: { bytes, width, bright, contrast, sharp, taken } }, or stops with the next step.
export async function readPictures(folder, addresses) {
  await fs.writeFile(`${folder}/addresses.json`, JSON.stringify(addresses));
  try {
    return await readList(folder, "pictures.json");
  } catch {
    console.log(`Run this first: python tools/look-at-road-pictures.py ${folder}`);
    process.exit(1);
  }
}

// taken: the time of the newest one says when the look was, so an old folder gives the same list again. isNight: the look was at night,
// so a dark picture or one of fog is fine, and only the notice of its source tells that a camera is dead.
export function findWorking(pictures, isCard = () => false, isNight = false) {
  const seen = Object.entries(pictures).filter(([, picture]) => picture !== null);
  const newest = Math.max(...seen.map(([, { taken }]) => Date.parse(taken ?? 0)));
  const working = seen.filter(
    ([, picture]) =>
      !isCard(picture) &&
      (isNight || (picture.bright >= MIN_BRIGHT && picture.contrast >= MIN_CONTRAST)) &&
      (!picture.taken || newest - Date.parse(picture.taken) < DAY_MS),
  );
  return new Map(working);
}
