// Loads the art of a view that is one whole painting: pictures as they are, and the list of its sprites.

import { fetchFile } from "../engine/art.js";

// The addresses of the files of a view (views/<view>/view.js), by the name that the engine gives each one. hasBare: the
// view has a second painting, bare or dry. hasWalkers: it shows the people and the dog of walkers.js. hasPuppets: it shows the people and
// animals of puppets/. hasBirds: it shows the birds of birds/.
function getFiles(view, quality) {
  const { id, hasBare = false, hasWalkers = false, hasPuppets = false, hasBirds = false } = view;
  const at = (file) => new URL(`../views/${id}/${quality}/${file}`, import.meta.url).href;
  return {
    painting: at("painting.webp"),
    ...(hasBare && { bare: at("bare.webp") }),
    mask: at("mask.webp"),
    more: at("more.webp"),
    sprites: at("sprites.webp"),
    list: at("sprites.json"),
    ...(hasWalkers && {
      figures: new URL("../shared/large/walkers.webp", import.meta.url).href,
      walkerList: new URL("../shared/large/walkers.json", import.meta.url).href,
    }),
    ...(hasPuppets && {
      people: new URL("../shared/puppets/people.webp", import.meta.url).href,
      things: new URL("../shared/puppets/things.webp", import.meta.url).href,
      puppetList: new URL("../shared/puppets/puppets.json", import.meta.url).href,
    }),
    ...(hasBirds && {
      birds: new URL("../shared/puppets/birds.webp", import.meta.url).href,
      birdList: new URL("../shared/puppets/birds.json", import.meta.url).href,
    }),
  };
}

async function readFile(url) {
  const answer = await fetchFile(url);
  if (url.endsWith(".json")) {
    return answer.json();
  }
  // The masks hold numbers, so the browser must not touch their colors.
  return createImageBitmap(await answer.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
}

export async function loadWholeArt(view, quality) {
  const entries = Object.entries(getFiles(view, quality)).map(async ([name, url]) => [
    name,
    await readFile(url),
  ]);
  return Object.fromEntries(await Promise.all(entries));
}
