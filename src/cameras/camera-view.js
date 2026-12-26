// The camera on the whole screen. The globe dives to the dot of the camera, and the picture opens out of it (opening.js): the small one
// first, soft and blurred, and the full one takes its place. Nobody waits for the flight: a picture that is here shows. A camera with
// an open video plays it in place of the full picture.
import { getFullPicture, getNewPicture, getSmallPicture } from "../data/camera-pictures.js";
import { createNextAsk } from "../data/next-ask.js";
import { showPictureLink } from "../screen/picture-link.js";
import { isFilm } from "../films/films.js";
import { isWindy } from "../windy/windy.js";
import { canPlayStreams, createOpenVideo, getStill } from "./open-video.js";
import { CLOSE_MS, createOpening } from "./opening.js";
import { createPictureFrame } from "./picture-frame.js";
import { getMinutesNow } from "./rhythm.js";
import {
  nameHere,
  showCameraWords,
  showGlobeWords,
  showNote,
  showPictureTime,
  showSpot,
} from "../screen/words.js";

const layer = document.getElementById("camera");
const room = document.getElementById("camera-room");
const title = document.getElementById("title");
const globeCanvas = document.getElementById("globe");
// How near the globe comes to a camera. Who is nearer already still comes nearer, by this part of the height.
const DISTANCE = 1.4;
const NEARER = 0.6;
const MINUTE_MS = 60 * 1000;
const RENEW_AGE_MS = 11 * MINUTE_MS;
const RENEW_WAIT_MS = 5 * MINUTE_MS;
// Who sees no picture for so long gets a word about it.
const LATE_MS = 1500;
const FADE_MS = 400;
// A video that stops keeps its last frame for so long, until the next picture lies over it.
const KEEP_MS = LATE_MS + FADE_MS;
const RETURN_MS = 900;

const hasPlayer = (camera) => isFilm(camera) || isWindy(camera);

// Without the time of the camera, the time of loading is all that is known.
const getTime = ({ takenAtMs, loadedAtMs }) => takenAtMs ?? loadedAtMs;

// So a screen reader says where we are. Who presses random, tour or an arrow stays on that button, to press it again, and who types in the
// search while the tour goes on keeps typing.
function moveFocus(element) {
  if (document.activeElement.closest("#controls, #walk") === null) {
    element.focus();
  }
}

// films: the screen of the live films, for a camera that has one in place of pictures. askWebcam(address): the player of a webcam of
// Windy, as in ../windy/windy.js.
export function createCameraView(globe, isCalm, films, askWebcam) {
  let camera = null;
  // Counts the ways to a camera, so an answer that comes late changes nothing.
  let way = 0;
  // The full picture on the screen, or { player } of the video.
  let shown = null;
  // The video of the camera, from its first try to its end.
  let player = null;
  let frame = null;
  // The globe still flies to a film.
  let isOnItsWay = false;
  let hasFailed = false;
  const nextAsk = createNextAsk();
  const opening = createOpening(globe, room, isCalm);
  // The globe does not fly, such as at the start with a link.
  let isStill = false;
  // From how far the visitor looked at the globe before. Infinity: the whole Earth, also when the window turns meanwhile.
  let globeDistance = Infinity;
  let isReturning = false;
  // The way came from another camera, and the dark of space lies between them, never the globe.
  let isInPlace = false;
  let endHead = () => {};

  // The first moments belong to the globe, so it is clear where we go. A click or a key ends them.
  function waitForHead(ms) {
    return new Promise((resolve) => {
      endHead = resolve;
      setTimeout(resolve, isCalm() ? 0 : ms);
    });
  }

  const fitFrame = () => frame?.fit({ width: room.clientWidth, height: room.clientHeight });
  addEventListener("resize", fitFrame);

  // What shows, and what its frame needs to know. The crop of a camera is for its pictures only.
  async function load({ address, player: some }) {
    if (some !== undefined) {
      const { element } = some;
      const size = { width: element.videoWidth, height: element.videoHeight };
      return { content: element, size, backdrop: getStill(element) };
    }
    const image = new Image();
    image.src = address;
    await image.decode();
    const size = { width: image.naturalWidth, height: image.naturalHeight };
    return { content: image, size, backdrop: address, crop: camera?.crop };
  }

  async function put(picture, isStillWanted, isSoft) {
    const { content, ...facts } = await load(picture);
    if (!isStillWanted()) {
      return;
    }
    const old = [...room.children];
    const words = isSoft ? "" : `The view of the camera ${nameHere(camera)}: ${camera.spot}`;
    content[picture.player === undefined ? "alt" : "ariaLabel"] = words;
    // The globe lies behind the picture: a click on the picture is not for it.
    globeCanvas.inert = true;
    const { focus, isWhole = false } = camera;
    frame = createPictureFrame(content, { ...facts, focus, isWhole, isSoft });
    // The first picture comes with the opening, and each next one fades in over the one before.
    frame.element.classList.toggle("is-first", !isStill && old.length === 0);
    fitFrame();
    room.append(frame.element);
    opening.open(camera, isStill);
    layer.dataset.shows = isSoft ? "small" : "full";
    showPictureLink(camera, facts.size.width / facts.size.height);
    showNote("");
    setTimeout(() => old.forEach((one) => one.remove()), FADE_MS);
  }

  // A video is always of now.
  function showTime() {
    if (shown.player === undefined) {
      showPictureTime(shown);
    }
  }

  // Takes the picture away, so the globe shows.
  function clear() {
    films.hide();
    player?.stop(CLOSE_MS);
    player = null;
    opening.close();
    delete layer.dataset.shows;
    showPictureLink(null);
  }

  // The picture of the camera before stays until the next one fades in over it.
  function clearFilm() {
    films.hide();
    player?.stop(KEEP_MS);
    player = null;
    showPictureLink(null);
  }

  function fadeOld() {
    for (const picture of room.children) {
      picture.classList.add("is-leaving");
      setTimeout(() => picture.remove(), FADE_MS);
    }
    delete layer.dataset.shows;
  }

  // Without a picture the globe shows, and it is free. Not between two cameras.
  function showWhyNot(text) {
    if (isInPlace) {
      clearFilm();
      fadeOld();
    } else {
      clear();
      globeCanvas.inert = false;
    }
    showNote(text);
  }

  async function openWebcam(isWanted, flightMs) {
    try {
      const [webcam] = await Promise.all([askWebcam(camera.id), waitForHead(flightMs)]);
      if (!isWanted()) {
        return;
      }
      if (webcam === null) {
        showWhyNot("This webcam is gone from Windy.");
      } else {
        showSpot(camera.spot);
        films.show(camera, webcam.player);
      }
    } catch {
      if (isWanted()) {
        showWhyNot("Windy does not answer right now. Try again in a minute.");
      }
    }
    if (isWanted()) {
      isOnItsWay = false;
    }
  }

  // The stream stopped by itself: the picture takes its place, as after a camera that failed.
  function loseVideo() {
    player = null;
    shown = null;
    hasFailed = true;
    nextAsk.asks(0);
  }

  // The video as soon as it plays, and else the full picture.
  async function getSharp(mine, itsCamera) {
    try {
      await mine.started;
      return { player: mine };
    } catch {
      if (player === mine) {
        player = null;
      }
      return getFullPicture(itsCamera);
    }
  }

  async function open(nextCamera, { headMs, flightMs, isInPlace: isNextInPlace = false }) {
    const mine = ++way;
    const isWanted = () => mine === way;
    // On the way back from a camera the globe is not yet as far as the visitor had it.
    if (camera === null && !isReturning) {
      const { distance } = globe.view;
      globeDistance = distance < globe.getHomeDistance() ? distance : Infinity;
    }
    camera = nextCamera;
    isStill = isCalm() || flightMs === 0;
    isInPlace = isNextInPlace;
    layer.classList.toggle("hides-globe", isInPlace);
    // The picture of the camera before goes back into its own dot first.
    const leaveMs = room.children.length > 0 && !isInPlace ? CLOSE_MS : 0;
    shown = null;
    isOnItsWay = true;
    hasFailed = false;
    nextAsk.asks(RENEW_WAIT_MS);
    if (isInPlace) {
      clearFilm();
      opening.moveTo(camera);
    } else {
      clear();
    }
    document.body.classList.add("is-in-camera");
    // The next click is for the picture that comes, not for the globe under the mouse.
    globeCanvas.inert = true;
    showCameraWords(camera);
    moveFocus(title);
    const distance = Math.min(DISTANCE, 1 + (globeDistance - 1) * NEARER);
    globe.flyTo({ ...camera, distance }, isCalm() ? 0 : flightMs);

    if (isInPlace && hasPlayer(camera)) {
      fadeOld();
    }
    if (isFilm(camera)) {
      await waitForHead(flightMs);
      if (isWanted()) {
        films.show(camera);
        isOnItsWay = false;
      }
      return;
    }

    if (isWindy(camera)) {
      await openWebcam(isWanted, flightMs);
      return;
    }

    if (camera.video !== undefined && !isCalm() && canPlayStreams()) {
      player = createOpenVideo(camera.video, loseVideo);
    }
    // Until the video plays, the picture of the camera is the soft first look.
    const [small, full] =
      player === null
        ? [getSmallPicture(camera), getFullPicture(camera)]
        : [getFullPicture(camera), getSharp(player, camera)];
    const head = waitForHead(Math.max(headMs, leaveMs));
    let isFullAnswered = false;
    let hasNews = false;
    setTimeout(() => {
      if (!isWanted() || isFullAnswered) {
        return;
      }
      // The old picture must not stand too long over the name of the new place.
      if (isInPlace && !hasNews) {
        fadeOld();
      }
      if (layer.dataset.shows === undefined) {
        showNote("The picture is on its way.");
        globeCanvas.inert = isInPlace;
      }
    }, LATE_MS);
    small
      .then(async (picture) => {
        await head;
        if (isWanted() && !isFullAnswered) {
          hasNews = true;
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
        showTime();
      }
    } catch {
      if (isWanted()) {
        isFullAnswered = true;
        hasFailed = true;
        nextAsk.fails();
        showWhyNot("No picture right now. Trying again soon.");
      }
    }
  }

  // A picture is asked again by itself (renew), a player that did not come is not.
  addEventListener("online", () => {
    if (camera !== null && hasPlayer(camera) && !films.isPlaying()) {
      open(camera, { headMs: 0, flightMs: 0, isInPlace });
    }
  });

  function leave() {
    way += 1;
    camera = null;
    layer.classList.remove("hides-globe");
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
    if (camera === null || hasPlayer(camera) || document.hidden || !nextAsk.isDue()) {
      return false;
    }
    if (hasFailed) {
      return true;
    }
    if (player !== null) {
      return false;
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
        showTime();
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
    skip() {
      endHead();
      opening.hurry();
    },
    getCamera: () => camera,
    // True while the picture is on its way, and when the camera sends none.
    isWaiting: () =>
      camera !== null && (hasPlayer(camera) ? isOnItsWay || films.isWaiting() : shown === null),
  };
}
