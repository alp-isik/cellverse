// The camera on the whole screen. The small picture shows first, soft and blurred, and the full one takes its place. The globe flies
// to the camera behind it, so the way there hides the loading. Nobody waits for the flight: a picture that is here shows.
import { getFullPicture, getNewPicture, getSmallPicture } from "../data/camera-pictures.js";
import { showGlobeWords, showNote, showPictureTime, showCameraWords } from "../screen/words.js";

const layer = document.getElementById("camera");
const title = document.getElementById("title");
const globeCanvas = document.getElementById("globe");
const DISTANCE = 1.6;
const RENEW_AGE_MS = 11 * 60 * 1000;
const RENEW_WAIT_MS = 2 * 60 * 1000;
const FADE_MS = 400;
const RETURN_MS = 900;

// So a screen reader says where we are. Who presses random or tour stays on that button, to press it again.
function moveFocus(element) {
  if (document.activeElement.closest("#controls") === null) {
    element.focus();
  }
}

export function createCameraView(globe, isCalm) {
  let camera = null;
  // Counts the ways to a camera, so an answer that comes late changes nothing.
  let way = 0;
  let takenAtMs = null;
  let askedAtMs = 0;
  // From how far the visitor looked at the globe before.
  let globeDistance = globe.view.distance;
  let endHead = () => {};

  // The first moments belong to the globe, so it is clear where we go. A click or a key ends them.
  function waitForHead(ms) {
    return new Promise((resolve) => {
      endHead = resolve;
      setTimeout(resolve, isCalm() ? 0 : ms);
    });
  }

  // How much of the picture shows: page.css puts the crop outside of the window.
  function setFrame(picture) {
    const { top = 0, right = 0, bottom = 0, left = 0 } = camera.crop ?? {};
    const width = picture.naturalWidth * (100 - left - right);
    const height = picture.naturalHeight * (100 - top - bottom);
    const cut = { top: top / 100, right: right / 100, bottom: bottom / 100, left: left / 100 };
    const frame = { ...cut, ratio: width / height, focus: camera.focus };
    for (const [name, value] of Object.entries(frame)) {
      picture.style.setProperty(`--${name}`, value);
    }
  }

  async function put(file, isStillWanted, isBlurred) {
    const picture = new Image();
    picture.src = URL.createObjectURL(file);
    try {
      await picture.decode();
    } finally {
      URL.revokeObjectURL(picture.src);
    }
    if (!isStillWanted()) {
      return;
    }
    const old = [...layer.children];
    picture.alt = isBlurred ? "" : `The view of the camera: ${camera.name}, ${camera.spot}`;
    setFrame(picture);
    picture.classList.toggle("is-blurred", isBlurred);
    layer.append(picture);
    layer.dataset.shows = isBlurred ? "small" : "full";
    setTimeout(() => old.forEach((one) => one.remove()), FADE_MS);
  }

  // Takes the picture away, so the globe shows.
  function clear() {
    for (const picture of layer.children) {
      picture.classList.add("is-leaving");
      setTimeout(() => picture.remove(), FADE_MS);
    }
    delete layer.dataset.shows;
  }

  async function open(nextCamera, { headMs, flightMs }) {
    const mine = ++way;
    const isWanted = () => mine === way;
    if (camera === null) {
      globeDistance = globe.view.distance;
    }
    camera = nextCamera;
    takenAtMs = null;
    askedAtMs = Date.now();
    clear();
    document.body.classList.add("is-in-camera");
    showCameraWords(camera);
    moveFocus(title);
    globe.flyTo({ ...camera, distance: DISTANCE }, isCalm() ? 0 : flightMs);

    const [small, full] = [getSmallPicture(camera), getFullPicture(camera)];
    const head = waitForHead(headMs);
    let isFullAnswered = false;
    small
      .then(async ({ file }) => {
        await head;
        if (isWanted() && !isFullAnswered) {
          await put(file, () => isWanted() && !isFullAnswered, true);
        }
      })
      // Without the small picture the full one still comes.
      .catch(() => {});
    try {
      const picture = await full;
      await head;
      isFullAnswered = true;
      if (isWanted()) {
        await put(picture.file, isWanted, false);
      }
      if (isWanted()) {
        takenAtMs = picture.takenAtMs;
        showPictureTime(takenAtMs);
      }
    } catch {
      if (isWanted()) {
        isFullAnswered = true;
        clear();
        showNote("This camera sends no picture right now.");
      }
    }
  }

  function close() {
    if (camera === null) {
      return;
    }
    way += 1;
    camera = null;
    clear();
    document.body.classList.remove("is-in-camera");
    showGlobeWords();
    globe.flyTo({ ...globe.view, distance: globeDistance }, isCalm() ? 0 : RETURN_MS);
    moveFocus(globeCanvas);
  }

  // A camera takes a new picture about every 10 minutes. Who stays sees it come. Runs each second.
  async function renew() {
    const now = Date.now();
    const isYoung = takenAtMs === null || now - takenAtMs < RENEW_AGE_MS;
    if (camera === null || document.hidden || isYoung || now - askedAtMs < RENEW_WAIT_MS) {
      return;
    }
    askedAtMs = now;
    const mine = way;
    try {
      const picture = await getNewPicture(camera);
      if (mine === way && picture.takenAtMs > takenAtMs) {
        await put(picture.file, () => mine === way, false);
        takenAtMs = picture.takenAtMs;
        showPictureTime(takenAtMs);
      }
    } catch {
      // The old picture stays, and its age stands next to it.
    }
  }

  return { open, close, renew, skip: () => endHead(), getCamera: () => camera };
}
