// The camera on the whole screen. The small picture shows first, soft and blurred, and the full one takes its place. The globe flies
// to the camera behind it, so the way there hides the loading. Nobody waits for the flight: a picture that is here shows.
import { getFullPicture, getNewPicture, getSmallPicture } from "../data/camera-pictures.js";
import { createNextAsk } from "../data/next-ask.js";
import { showPictureLink } from "../screen/picture-link.js";
import { isFilm } from "../films/films.js";
import { getMinutesNow } from "./rhythm.js";
import {
  nameHere,
  showCameraWords,
  showGlobeWords,
  showNote,
  showPictureTime,
} from "../screen/words.js";

const layer = document.getElementById("camera");
const title = document.getElementById("title");
const globeCanvas = document.getElementById("globe");
const DISTANCE = 1.6;
const MINUTE_MS = 60 * 1000;
const RENEW_AGE_MS = 11 * MINUTE_MS;
const RENEW_WAIT_MS = 5 * MINUTE_MS;
// Who sees no picture for so long gets a word about it.
const LATE_MS = 1500;
const FADE_MS = 400;
const RETURN_MS = 900;

// Without the time of the camera, the time of loading is all that is known.
const getTime = ({ takenAtMs, loadedAtMs }) => takenAtMs ?? loadedAtMs;

// So a screen reader says where we are. Who presses random or tour stays on that button, to press it again, and who types in the
// search while the tour goes on keeps typing.
function moveFocus(element) {
  if (document.activeElement.closest("#controls") === null) {
    element.focus();
  }
}

// films: the screen of the live films, for a camera that has one in place of pictures.
export function createCameraView(globe, isCalm, films) {
  let camera = null;
  // Counts the ways to a camera, so an answer that comes late changes nothing.
  let way = 0;
  // The full picture on the screen.
  let shown = null;
  // The globe still flies to a film.
  let isOnItsWay = false;
  let hasFailed = false;
  const nextAsk = createNextAsk();
  // From how far the visitor looked at the globe before. Infinity: the whole Earth, also when the window turns meanwhile.
  let globeDistance = Infinity;
  let isReturning = false;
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

  async function put({ address }, isStillWanted, isBlurred) {
    const picture = new Image();
    picture.src = address;
    await picture.decode();
    if (!isStillWanted()) {
      return;
    }
    const old = [...layer.children];
    picture.alt = isBlurred ? "" : `The view of the camera ${nameHere(camera)}: ${camera.spot}`;
    // The globe lies behind the picture: a click on the picture is not for it.
    globeCanvas.inert = true;
    setFrame(picture);
    picture.classList.toggle("is-blurred", isBlurred);
    picture.classList.toggle("is-whole", camera.isWhole === true);
    layer.append(picture);
    layer.dataset.shows = isBlurred ? "small" : "full";
    showPictureLink(camera, picture.naturalWidth / picture.naturalHeight);
    showNote("");
    setTimeout(() => old.forEach((one) => one.remove()), FADE_MS);
  }

  // Takes the picture away, so the globe shows.
  function clear() {
    films.hide();
    for (const picture of layer.children) {
      picture.classList.add("is-leaving");
      setTimeout(() => picture.remove(), FADE_MS);
    }
    delete layer.dataset.shows;
    showPictureLink(null);
  }

  async function open(nextCamera, { headMs, flightMs }) {
    const mine = ++way;
    const isWanted = () => mine === way;
    // On the way back from a camera the globe is not yet as far as the visitor had it.
    if (camera === null && !isReturning) {
      const { distance } = globe.view;
      globeDistance = distance < globe.getHomeDistance() ? distance : Infinity;
    }
    camera = nextCamera;
    shown = null;
    isOnItsWay = true;
    hasFailed = false;
    nextAsk.asks(RENEW_WAIT_MS);
    clear();
    document.body.classList.add("is-in-camera");
    // The next click is for the picture that comes, not for the globe under the mouse.
    globeCanvas.inert = true;
    showCameraWords(camera);
    moveFocus(title);
    globe.flyTo({ ...camera, distance: DISTANCE }, isCalm() ? 0 : flightMs);

    if (isFilm(camera)) {
      await waitForHead(flightMs);
      if (isWanted()) {
        films.show(camera);
        isOnItsWay = false;
      }
      return;
    }

    const [small, full] = [getSmallPicture(camera), getFullPicture(camera)];
    const head = waitForHead(headMs);
    let isFullAnswered = false;
    setTimeout(() => {
      if (isWanted() && !isFullAnswered && layer.dataset.shows === undefined) {
        showNote("The picture is on its way.");
        globeCanvas.inert = false;
      }
    }, LATE_MS);
    small
      .then(async (picture) => {
        await head;
        if (isWanted() && !isFullAnswered) {
          await put(picture, () => isWanted() && !isFullAnswered, true);
        }
      })
      // Without the small picture the full one still comes.
      .catch(() => {});
    try {
      const picture = await full;
      await head;
      isFullAnswered = true;
      if (isWanted()) {
        await put(picture, isWanted, false);
      }
      if (isWanted()) {
        shown = picture;
        showPictureTime(shown);
      }
    } catch {
      if (isWanted()) {
        isFullAnswered = true;
        hasFailed = true;
        nextAsk.fails();
        clear();
        globeCanvas.inert = false;
        showNote("No picture right now. It is asked again each minute.");
      }
    }
  }

  function leave() {
    way += 1;
    camera = null;
    clear();
    document.body.classList.remove("is-in-camera");
    globeCanvas.inert = false;
    showGlobeWords();
    moveFocus(globeCanvas);
  }

  function close() {
    if (camera === null) {
      return;
    }
    leave();
    isReturning = true;
    const distance = Math.min(globeDistance, globe.getHomeDistance());
    globe.flyTo({ ...globe.view, distance }, isCalm() ? 0 : RETURN_MS).then(() => {
      isReturning = false;
    });
  }

  // While no picture covers the globe, a press on it is for the globe: the camera closes, and the globe stays where the visitor
  // moves it. Gives true when it closed one.
  function leaveForGlobe() {
    if (camera === null || globeCanvas.inert) {
      return false;
    }
    leave();
    return true;
  }

  function isTimeToRenew(now) {
    if (camera === null || isFilm(camera) || document.hidden || !nextAsk.isDue()) {
      return false;
    }
    if (hasFailed) {
      return true;
    }
    const minutes = getMinutesNow(camera, new Date(now)) ?? 0;
    const renewAgeMs = Math.max(RENEW_AGE_MS, minutes * MINUTE_MS);
    return shown !== null && now - getTime(shown) >= renewAgeMs;
  }

  // Most cameras take a new picture about every 10 minutes. Who stays sees it come, also after a camera failed. Runs each second.
  async function renew() {
    if (!isTimeToRenew(Date.now())) {
      return;
    }
    nextAsk.asks(RENEW_WAIT_MS);
    const mine = way;
    try {
      const picture = await getNewPicture(camera);
      const isNews = hasFailed || getTime(picture) > getTime(shown);
      if (mine !== way || !isNews) {
        return;
      }
      await put(picture, () => mine === way, false);
      if (mine === way) {
        shown = picture;
        hasFailed = false;
        showPictureTime(shown);
      }
    } catch {
      // The old picture stays, and its age stands next to it. Without one, the note stays.
      if (mine === way) {
        nextAsk.fails();
      }
    }
  }

  return {
    open,
    close,
    leaveForGlobe,
    renew,
    skip: () => endHead(),
    getCamera: () => camera,
    // True while the picture is on its way, and when the camera sends none.
    isWaiting: () =>
      camera !== null && (isFilm(camera) ? isOnItsWay || films.isWaiting() : shown === null),
  };
}
