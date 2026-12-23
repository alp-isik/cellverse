// Loads the art of a view that is one whole painting: pictures as they are, and the lists of its pieces. The fine art is
// about 1 MB, so a small copy of it comes first (views/<view>/first/, made by tools/painted/make-first.py).

import { getTestValue } from "../../core/test-values.js";
import { fetchFile } from "../engine/art.js";
import { makeShows } from "../resting.js";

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

// Which shared art a view needs. walkers and puppets: the names of who is drawn with it (see resting.js), and it loads only
// when one of them shows. hasFurniture: the things of the puppets that stand there also when nobody is there.
function getSharedNeeds({
  id,
  walkers = [],
  puppets = [],
  hasFurniture = false,
  hasBirds = false,
}) {
  const shows = makeShows(id);
  const hasPeople = puppets.some(shows);
  return {
    hasWalkers: walkers.some(shows),
    hasPeople,
    hasThings: hasPeople || hasFurniture,
    hasBirds,
  };
}

// True when something in the view is put together from its parts (see puppets/sheet.js).
export function hasPuppetSheet(view) {
  const { hasThings, hasBirds } = getSharedNeeds(view);
  return hasThings || hasBirds;
}

// The figures, people and birds, which are the same in every view that has some: { url, look (how the card reads it, see send in
// card.js) }, by their names in the programs.
export function getSharedPictures(view) {
  const { hasWalkers, hasPeople, hasThings, hasBirds } = getSharedNeeds(view);
  const isSmooth = true;
  return {
    ...(hasWalkers && { uFigures: { url: getShared("large", "walkers.webp") } }),
    ...(hasPeople && { uPeople: { url: getShared("puppets", "people.webp") } }),
    ...(hasThings && {
      uThings: { url: getShared("puppets", "things.webp"), look: { isSmooth } },
    }),
    // A bird far away is much smaller than its painting.
    ...(hasBirds && {
      uBirds: { url: getShared("puppets", "birds.webp"), look: { isSmooth, levels: 5 } },
    }),
  };
}

function getListFiles(view, quality) {
  const { hasWalkers, hasThings, hasBirds } = getSharedNeeds(view);
  return {
    list: getAddress(view, quality, "sprites.json"),
    ...(hasWalkers && { walkerList: getShared("large", "walkers.json") }),
    ...(hasThings && { puppetList: getShared("puppets", "puppets.json") }),
    ...(hasBirds && { birdList: getShared("puppets", "birds.json") }),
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
// what it shows: walkerList is for walkers.js, puppetList for puppets/, and birdList for birds/.
export function loadLists(view, quality, signal) {
  return readFiles(getListFiles(view, quality), (answer) => answer.json(), { signal });
}

// One picture, by its address.
export const loadPicture = async (url) => readPicture(await fetchFile(url));

// The pictures of a view. hasBare: it has a second painting, bare or dry.
export function loadPictures(view, quality, signal) {
  return readFiles(getPaintingFiles(view, quality), readPicture, { signal });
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
