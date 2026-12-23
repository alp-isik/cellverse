// Loads the art of a view that is one whole painting: pictures as they are, and the lists of its pieces. The fine art is
// about 1 MB, so a small copy of it comes first (views/<view>/first/, made by tools/painted/make-first.py).

import { getTestValue } from "../../core/test-values.js";
import { fetchFile } from "../engine/art.js";

// The sheet of the sprites in the first art is so many times smaller. The same as in tools/painted/make-first.py.
export const FIRST_SHEET_SCALE = 2;

const getShared = (folder, file) => new URL(`../shared/${folder}/${file}`, import.meta.url).href;

// The folder of a view: "fine" or "pixel" for a quality, or "first".
const getAddress = ({ id }, folder, file) =>
  new URL(`../views/${id}/${folder}/${file}`, import.meta.url).href;

function getPaintingFiles(view, folder) {
  const at = (file) => getAddress(view, folder, file);
  return {
    painting: at("painting.webp"),
    ...(view.hasBare && { bare: at("bare.webp") }),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
  };
}

// The figures, people and birds of every view.
function getSharedFiles({ hasWalkers, hasPuppets, hasBirds }) {
  return {
    ...(hasWalkers && { figures: getShared("large", "walkers.webp") }),
    ...(hasPuppets && {
      people: getShared("puppets", "people.webp"),
      things: getShared("puppets", "things.webp"),
    }),
    ...(hasBirds && { birds: getShared("puppets", "birds.webp") }),
  };
}

function getListFiles(view, quality) {
  return {
    list: getAddress(view, quality, "sprites.json"),
    ...(view.hasWalkers && { walkerList: getShared("large", "walkers.json") }),
    ...(view.hasPuppets && { puppetList: getShared("puppets", "puppets.json") }),
    ...(view.hasBirds && { birdList: getShared("puppets", "birds.json") }),
  };
}

async function readPicture(answer) {
  // The masks hold numbers, so the browser must not touch their colors.
  return createImageBitmap(await answer.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
}

async function readFiles(files, read, options) {
  const entries = Object.entries(files).map(async ([name, url]) => [
    name,
    await read(await fetchFile(url, options)),
  ]);
  return Object.fromEntries(await Promise.all(entries));
}

// The lists of a view, by the name that the engine gives each one: where its pieces lie on their sheets. A view has them for
// what it shows. hasWalkers: the people and the dog of walkers.js. hasPuppets: the people and animals of puppets/. hasBirds:
// the birds of birds/.
export function loadLists(view, quality, signal) {
  return readFiles(getListFiles(view, quality), (answer) => answer.json(), { signal });
}

// The pictures of a view. hasBare: it has a second painting, bare or dry.
export function loadPictures(view, quality, signal) {
  const files = { ...getPaintingFiles(view, quality), ...getSharedFiles(view) };
  return readFiles(files, readPicture, { signal });
}

// The small copy without people and birds, or null when it did not come, or when there is none: then the page waits for the art
// itself. ?art=fine waits for it too, for a test that looks at the finished picture.
export async function loadFirstPictures(view, quality, signal) {
  if (quality !== "fine" || getTestValue("art") === "fine") {
    return null;
  }
  try {
    return await readFiles(getPaintingFiles(view, "first"), readPicture, {
      signal,
      priority: "high",
    });
  } catch {
    return null;
  }
}
