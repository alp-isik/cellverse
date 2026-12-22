// Loads the art of a view that is one whole painting: pictures as they are, and the list of its sprites.

async function fetchPicture(url) {
  const answer = await fetch(url);
  if (!answer.ok) {
    throw new Error(`The art did not load (${answer.status}): ${url}`);
  }
  // The masks hold numbers, so the browser must not touch their colors.
  return createImageBitmap(await answer.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
}

async function fetchList(url) {
  const answer = await fetch(url);
  if (!answer.ok) {
    throw new Error(`The art did not load (${answer.status}): ${url}`);
  }
  return answer.json();
}

// files: the addresses { painting, bare, mask, more, sprites, list, figures, walkerList } of a view. bare, figures and
// walkerList are only there when the view has them.
export async function loadWholeArt(files) {
  const entries = Object.entries(files).map(async ([name, url]) => [
    name,
    await (name.toLowerCase().endsWith("list") ? fetchList(url) : fetchPicture(url)),
  ]);
  return Object.fromEntries(await Promise.all(entries));
}

// The people and the dog, for the views that show them (see walkers.js).
export function getWalkerArt() {
  return {
    figures: new URL("../shared/large/walkers.webp", import.meta.url).href,
    walkerList: new URL("../shared/large/walkers.json", import.meta.url).href,
  };
}
