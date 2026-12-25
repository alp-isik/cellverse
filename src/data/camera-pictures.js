// The latest pictures of the cameras, straight from their sources. The small copy (about 10 KB) comes long before the full picture
// (about 150 KB). A picture is { address, takenAtMs, loadedAtMs }: address shows it without a second load, and takenAtMs is null
// when nobody can say when it was taken.
const ANSWER_MS = 20000;
// A picture that was loaded before it was needed may wait so long.
const KEEP_MS = 3 * 60 * 1000;

// { atMs, picture } by web address.
const kept = new Map();

async function load(address) {
  const response = await fetch(address, {
    signal: AbortSignal.timeout(ANSWER_MS),
    priority: "high",
  });
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  const takenAtMs = Date.parse(response.headers.get("last-modified"));
  return {
    address: URL.createObjectURL(await response.blob()),
    takenAtMs: Number.isNaN(takenAtMs) ? null : takenAtMs,
    loadedAtMs: Date.now(),
  };
}

// For a source that lets other pages show its pictures, but not read them: so nothing is known but the picture.
async function loadAsImage(address) {
  const newest = new URL(address);
  // The browser keeps a picture by its address. Without a new one the page would get the old picture again.
  newest.searchParams.set("at", Date.now());
  const image = new Image();
  image.src = newest.href;
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error(`${address} gave no picture`));
    setTimeout(() => reject(new Error(`${address} did not answer`)), ANSWER_MS);
  });
  // The image goes along, so the browser keeps it for who shows the address.
  return { address: newest.href, takenAtMs: null, loadedAtMs: Date.now(), image };
}

function forget(address) {
  const entry = kept.get(address);
  kept.delete(address);
  // Who got it a moment ago still has the time to show it.
  entry?.picture.then(
    ({ address: shown }) => setTimeout(() => URL.revokeObjectURL(shown), ANSWER_MS),
    () => {},
  );
}

function forgetOld() {
  for (const [address, { atMs }] of kept) {
    if (Date.now() - atMs > KEEP_MS) {
      forget(address);
    }
  }
}

// Loads one time, however many ask. After an error the next one may try again.
function loadOnce(address, isImageOnly) {
  forgetOld();
  if (!kept.has(address)) {
    const picture = isImageOnly ? loadAsImage(address) : load(address);
    kept.set(address, { atMs: Date.now(), picture });
    picture.catch(() => kept.delete(address));
  }
  return kept.get(address).picture;
}

export async function getSmallPicture({ smallPicture, isImageOnly }) {
  if (smallPicture === null) {
    throw new Error("This camera has no small picture");
  }
  return loadOnce(smallPicture, isImageOnly);
}

// When a camera is down, its source may answer a grey card in place of an error. A card has no time, and a real picture has one.
export async function getFullPicture({ fullPicture, isImageOnly }) {
  const picture = await loadOnce(fullPicture, isImageOnly);
  if (picture.takenAtMs === null && !isImageOnly) {
    throw new Error(`${fullPicture} does not say when it was taken`);
  }
  return picture;
}

// The full picture as it is now, also when an older one is here.
export function getNewPicture(camera) {
  forget(camera.fullPicture);
  return getFullPicture(camera);
}
