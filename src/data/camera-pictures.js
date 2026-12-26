// The latest pictures of the cameras, straight from their sources. The small copy (about 10 KB) comes long before the full picture
// (about 150 KB). A picture is { address, takenAtMs, loadedAtMs }: address shows it without a second load, and takenAtMs is null
// when nobody can say when it was taken.
import { getMinutesNow } from "../cameras/rhythm.js";
import { isBlackPicture, isWhiteCardPicture } from "./empty-picture.js";
import { findPictureInPage } from "./page-picture.js";

const ANSWER_MS = 20000;
// The word if a camera is down is not worth a longer wait.
const SIGN_MS = 4000;
const MINUTE_MS = 60 * 1000;
// A new picture is on the server this long after it was taken, at the latest.
const ARRIVE_MS = 5 * MINUTE_MS;
// A picture that was loaded before it was needed may wait so long.
const KEEP_MS = 3 * MINUTE_MS;

// { atMs, picture } by web address.
const kept = new Map();

async function load(address, { timeHeader = "last-modified" }) {
  const response = await fetch(address, {
    signal: AbortSignal.timeout(ANSWER_MS),
    priority: "high",
  });
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  const takenAtMs = Date.parse(response.headers.get(timeHeader));
  return {
    address: URL.createObjectURL(await response.blob()),
    takenAtMs: Number.isNaN(takenAtMs) ? null : takenAtMs,
    loadedAtMs: Date.now(),
  };
}

const chooseLoader = ({ isImageOnly }) => (isImageOnly ? loadAsImage : load);

// For a source with a new address for each picture: its page names the newest one.
async function loadFromPage(page, camera) {
  const response = await fetch(page, { signal: AbortSignal.timeout(ANSWER_MS) });
  const newest = findPictureInPage(await response.text(), camera);
  if (!response.ok || newest === null) {
    throw new Error(`${page} names no picture`);
  }
  return chooseLoader(camera)(new URL(newest, page).href, camera);
}

// The browser keeps a picture by its address. Without a new one the page would get the old picture again. When it is known how often a
// new picture comes, the address changes as often, so the source does not send the same picture twice.
function getNumberNow(camera) {
  const minutes = getMinutesNow(camera, new Date());
  if (minutes === null) {
    return Date.now();
  }
  return Math.floor((Date.now() - ARRIVE_MS) / (minutes * MINUTE_MS));
}

// The source works, but has nothing to show: random and the tour pass such a camera by.
const makeDownError = (text) => Object.assign(new Error(text), { isDown: true });

// Some sources send a notice as the picture of a camera that is down, and tell it on another page. When that page does not answer
// in time, the picture shows as it is.
async function refuseDown({ downSign }) {
  if (downSign === undefined) {
    return;
  }
  const { page, words } = downSign;
  const text = await fetch(page, { signal: AbortSignal.timeout(SIGN_MS) })
    .then((response) => response.text())
    .catch(() => "");
  if (text.includes(words)) {
    throw makeDownError(`${page} says that the camera is down`);
  }
}

// For a source that lets other pages show its pictures, but not read them: so nothing is known but the picture.
async function loadAsImage(address, camera) {
  const newest = new URL(address);
  newest.searchParams.set("at", getNumberNow(camera));
  const image = new Image();
  image.src = newest.href;
  const loading = new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error(`${address} gave no picture`));
    setTimeout(() => reject(new Error(`${address} did not answer`)), ANSWER_MS);
  });
  await Promise.all([loading, refuseDown(camera)]);
  if (camera.cardWidth !== undefined && image.naturalWidth === camera.cardWidth) {
    throw makeDownError(`${address} is the notice of a camera that is down`);
  }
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
function loadOnce(address, loadIt, camera) {
  forgetOld();
  if (!kept.has(address)) {
    const picture = loadIt(address, camera);
    kept.set(address, { atMs: Date.now(), picture });
    picture.catch(() => {
      // A newer question may stand there by now.
      if (kept.get(address)?.picture === picture) {
        kept.delete(address);
      }
    });
  }
  return kept.get(address).picture;
}

export async function getSmallPicture(camera) {
  if (camera.smallPicture === null) {
    throw new Error("This camera has no small picture");
  }
  return loadOnce(camera.smallPicture, chooseLoader(camera), camera);
}

// When a camera is down, its source may answer a grey card in place of an error. A card has no time, and a real picture has one.
function refuseCard({ takenAtMs }, { isImageOnly }, address) {
  if (takenAtMs === null && !isImageOnly) {
    throw new Error(`${address} does not say when it was taken`);
  }
}

// For a small tile: the small picture, and the full one of a source without a small one.
export async function getTilePicture(camera) {
  const { smallPicture } = camera;
  if (smallPicture === null) {
    return getFullPicture(camera);
  }
  const picture = await getSmallPicture(camera);
  refuseCard(picture, camera, smallPicture);
  return picture;
}

export async function getFullPicture(camera) {
  const { fullPicture } = camera;
  if (fullPicture === null) {
    throw new Error("This camera has no picture, but a film");
  }
  const picture = await loadOnce(
    fullPicture,
    camera.isNamedInPage ? loadFromPage : chooseLoader(camera),
    camera,
  );
  refuseCard(picture, camera, fullPicture);
  if (camera.isBlackWhenDown && (await isBlackPicture(picture))) {
    throw makeDownError(`${fullPicture} is black`);
  }
  if (camera.isWhiteWhenDown && (await isWhiteCardPicture(picture))) {
    throw makeDownError(`${fullPicture} is the notice of a camera that is down`);
  }
  return picture;
}

// The full picture as it is now, also when an older one is here.
export function getNewPicture(camera) {
  forget(camera.fullPicture);
  return getFullPicture(camera);
}
