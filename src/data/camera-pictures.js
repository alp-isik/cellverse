// The latest pictures of the cameras, straight from their sources. The small copy (about 10 KB) comes long before the full picture
// (about 150 KB).
const ANSWER_MS = 20000;
// A picture that was loaded before it was needed may wait so long.
const KEEP_MS = 3 * 60 * 1000;

// { atMs, picture } by web address.
const kept = new Map();

// Gives { file, takenAtMs }. takenAtMs is null when the source does not say it: so it is for the small ones of Finland.
async function load(address) {
  const response = await fetch(address, {
    signal: AbortSignal.timeout(ANSWER_MS),
    priority: "high",
  });
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  const takenAtMs = Date.parse(response.headers.get("last-modified"));
  return { file: await response.blob(), takenAtMs: Number.isNaN(takenAtMs) ? null : takenAtMs };
}

function forgetOld() {
  for (const [address, { atMs }] of kept) {
    if (Date.now() - atMs > KEEP_MS) {
      kept.delete(address);
    }
  }
}

// Loads one time, however many ask. After an error the next one may try again.
function loadOnce(address) {
  forgetOld();
  if (!kept.has(address)) {
    const picture = load(address);
    kept.set(address, { atMs: Date.now(), picture });
    picture.catch(() => kept.delete(address));
  }
  return kept.get(address).picture;
}

export const getSmallPicture = ({ smallPicture }) => loadOnce(smallPicture);

// When a camera is down, its source may answer a grey card in place of an error. A card has no time, and a real picture has one.
export async function getFullPicture({ fullPicture }) {
  const picture = await loadOnce(fullPicture);
  if (picture.takenAtMs === null) {
    throw new Error(`${fullPicture} does not say when it was taken`);
  }
  return picture;
}

// The full picture as it is now, also when an older one is here.
export function getNewPicture(camera) {
  kept.delete(camera.fullPicture);
  return getFullPicture(camera);
}
