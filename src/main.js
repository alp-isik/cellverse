// The start: it puts the parts together. The address says what shows: "#rovaniemi-napapiiri" is a camera, and no name is the globe.
// So the buttons of the browser and a shared link work as on any page.
import { createCameraLists } from "./cameras/camera-lists.js";
import { createCameraView } from "./cameras/camera-view.js";
import { createCameras } from "./cameras/cameras.js";
import { createNextCamera } from "./cameras/next-camera.js";
import { ROAD_COUNTRY_NAMES, listRoadCountries } from "./cameras/roads/roads.js";
import { getFullPicture } from "./data/camera-pictures.js";
import { createNextAsk } from "./data/next-ask.js";
import { createFilmScreen } from "./films/film-screen.js";
import { isFilm } from "./films/films.js";
import {
  askForYoutube,
  closeYoutubeQuestion,
  hasYoutubeYes,
  keepKind,
  readKind,
  staysWithPictures,
} from "./films/youtube-yes.js";
import { DOT_LOOKS, createCameraDots } from "./globe/dots/camera-dots.js";
import { createEarth } from "./globe/earth/earth.js";
import { getFirstView } from "./globe/first-view.js";
import { createGlobe } from "./globe/globe.js";
import { addHands } from "./globe/hands.js";
import { getLook } from "./globe/looks.js";
import { createPlus } from "./globe/plus.js";
import { createSpace } from "./globe/sky/space.js";
import { DEGREES, EARTH_KM, toPoints } from "./globe/sphere.js";
import { createTurn } from "./globe/turn.js";
import { createNames } from "./places/names.js";
import { loadPlaces } from "./places/places.js";
import { createSavedList } from "./saved/saved-list.js";
import { createSavedPanel } from "./saved/saved-panel.js";
import { createStar } from "./saved/star.js";
import { createAbout } from "./screen/about/about.js";
import { startGlobeCredit } from "./screen/credits.js";
import { getLabelBox, updateLabel } from "./screen/place-label.js";
import { onKey } from "./screen/keys.js";
import { createKindSwitch } from "./screen/kind-switch.js";
import { createPointing } from "./screen/pointing.js";
import { createQuietScreen } from "./screen/quiet-screen.js";
import { createSearch } from "./search/search-box.js";
import { startSunLine } from "./screen/sun-line.js";
import { followFixedBoxes } from "./screen/fixed-boxes.js";
import { createTour } from "./screen/tour.js";
import { createWalkButtons } from "./screen/walk-buttons.js";
import { createWindowStep } from "./screen/window-step.js";
import { getCountryName } from "./search/countries.js";
import { getBox } from "./windy/boxes.js";
import { WINDY_SERVICE, createWindy, isWindy, isWindyAddress } from "./windy/windy.js";
import {
  showGlobeWords,
  showNoCameras,
  showNoGlobe,
  showNote,
  showPlaceWords,
  updateWords,
} from "./screen/words.js";

// From so near, the globe has room for the names of small places too.
const NEAR_DISTANCE = 3;
// Who is so near needs the lists of this place at once, and around a place that someone searched already from a bit further.
const ROADS_DISTANCE = 1.5;
const ROADS_AT_PLACE_DISTANCE = 2;
const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
// How the globe goes to a camera. headMs: how long the globe shows before the picture may cover it.
const FROM_CLICK = { headMs: 160, flightMs: 900 };
const FROM_FAR = { headMs: 1000, flightMs: 1700 };
const AT_ONCE = { headMs: 0, flightMs: 0 };
// From camera to camera: the globe never shows between them.
const IN_PLACE = { ...AT_ONCE, isInPlace: true };
// How long the Earth takes to move aside for a window.
const ASIDE_MS = 700;
// A place that someone searched has a camera of its own when one is so near.
const SAME_PLACE_KM = 25;
// A box of Windy at this zoom holds such a place and what lies around it.
const TOWN_ZOOM = 9;
// Who searched a town waits no longer for its lists. Then the place shows without a camera.
const LISTS_WAIT_MS = 3 * SECOND_MS;
// The camera of an address opens at once when its list is here so soon. Else the globe shows, and a line says what it waits for.
const QUICK_LIST_MS = 400;
const PLACE_DISTANCE = 1.9;
const COUNTRY_DISTANCE = 2.6;
// How long the tour stays at one place.
const STAY_MS = { picture: 14 * SECOND_MS, film: 2 * MINUTE_MS };
// In the tour the line about a film that does not play can be read for so long.
const DEAD_FILM_MS = 3 * SECOND_MS;

const canvas = document.getElementById("globe");
const randomButton = document.getElementById("random");
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
const isCalm = () => calmMotion.matches;

// The names of the world, or null until they are here.
let places = null;

// The webcams of Windy, asked for only around the view. null: this app has no way to ask them.
const windy =
  WINDY_SERVICE === ""
    ? null
    : createWindy({
        service: WINDY_SERVICE,
        getZone: (place) => places?.findNearest(place).place.zone ?? "",
        getStorage: () => localStorage,
      });

// The globe works before the lists are here.
const lists = createCameraLists({
  windy,
  createDots,
  mayPlay,
  onDots: hearDots,
  onList: hearList,
});

// Everything here stands on the globe. Without it the page says why, and stops.
function startGlobe() {
  try {
    return createGlobe(canvas, getFirstView(new Date(), location.search));
  } catch (error) {
    showNoGlobe();
    throw error;
  }
}

const globe = startGlobe();
const earth = createEarth(globe);
const space = createSpace(globe, earth);
const plus = createPlus(globe);
// A second one, for a place that someone searched.
const mark = createPlus(globe);
const cameraView = createCameraView(
  globe,
  isCalm,
  createFilmScreen({
    onNews: hearFilm,
    onTouch: () => quietScreen.wake(),
    onShow: uncoverFilm,
  }),
  (address) => windy.askWebcam(address),
);
const getHashHere = () => {
  const camera = cameraView.getCamera();
  return camera === null ? "" : `#${camera.id}`;
};
const windowStep = createWindowStep(getHashHere);
const pointing = createPointing(globe, {
  getLists: () => ({ ...lists.shown, places }),
  plus,
  mark,
  openCamera: (camera) => goTo(camera, FROM_CLICK),
  isCalm,
});
const savedList = createSavedList({
  getStorage: () => localStorage,
  findCamera: lists.find,
  details: windy,
});
const star = createStar(savedList, cameraView.getCamera);
const walk = createWalkButtons({
  getLists: () => (lists.shown.cameras === null ? [] : [lists.shown, ...lists.shown.more]),
  getCamera: cameraView.getCamera,
  // The whole walk is one step in the history, so Back leaves it with one press.
  goTo: (camera) => goInPlace(camera, IN_PLACE),
  isWaiting: cameraView.isWaiting,
});
const tour = createTour(document.getElementById("tour"), goToNextOfTour, getStayMs);
const turn = createTurn(globe, mayTurn);
// Someone asked for the sun or another thing in "About": the Earth waits, or it would turn it out of the window.
let isAtLook = false;
addHands(canvas, globe, pointing, isCalm, turn.isTurning);
for (const type of ["pointerdown", "wheel", "keydown", "input"]) {
  addEventListener(type, turn.wait, { passive: true });
  addEventListener(type, leaveLook, { passive: true });
}
canvas.addEventListener("pointermove", ({ clientX, clientY }) => {
  if (globe.pick(clientX, clientY) !== null) {
    turn.wait();
  }
});

// A press in the window itself, such as on its cross, moves no Earth.
function leaveLook({ target }) {
  if (!document.getElementById("about").contains(target)) {
    isAtLook = false;
  }
}

// The Earth turns by itself only while its own words show, and nobody reads "About", types or looks at a dot.
function mayTurn() {
  const { classList } = document.body;
  const hasOwnWords = classList.contains("is-in-camera") || classList.contains("is-at-place");
  const isTyping = document.activeElement?.id === "search-text";
  return (
    !isCalm() && !isAtLook && !hasOwnWords && !about.isOpen() && !isTyping && !pointing.isOnDot()
  );
}

const quietScreen = createQuietScreen({
  isTour: tour.isOn,
  isLoading: () =>
    hashOnItsWay !== null || cameraView.isWaiting() || !canvas.classList.contains("is-ready"),
  onRest() {
    pointing.leave();
  },
});

// ---------- Where we are ----------

let howToGo = AT_ONCE;
let isTourStep = false;
// A place that shows as soon as the camera is closed: { entry, inKind }.
let placeAfter = null;
// The place that someone searched, when a film stands there. Who says no to YouTube gets a camera with pictures in that place.
let placeOfFilm = null;
// The place that someone searched, as long as it waits for a list. Who goes on to something else in that time stays there.
let placeOnItsWay = null;
// The address whose camera waits for its list, or null.
let hashOnItsWay = null;
// Counts the addresses, so an answer about an older one changes nothing.
let addressCount = 0;

async function askAboutFilm() {
  const mine = addressCount;
  const place = placeOfFilm;
  placeOfFilm = null;
  const isYes = await askForYoutube();
  if (mine !== addressCount) {
    return;
  }
  if (!isYes) {
    // Back to what is still open. Not a new step in the history: the button Back would lead to the question again.
    windowStep.forgetAddress();
  }
  followAddress();
  if (!isYes && place !== null) {
    goToPlace(place, "pictures");
  }
}

// Gives true for a yes. After a no the walk goes on without the live videos.
async function askInPlace() {
  const isYes = await askForYoutube();
  walk.update();
  return isYes;
}

function followAddress() {
  addressCount += 1;
  placeOnItsWay = null;
  const id = location.hash.slice(1);
  const camera = lists.find(id);
  // The visitor said no to a film, or closed a window while the tour went on: what shows stays as it is.
  const isHere = camera !== null && camera === cameraView.getCamera();
  if (!isTourStep && !isHere) {
    tour.stop();
  }
  isTourStep = false;
  if (camera !== null && isFilm(camera) && !hasYoutubeYes()) {
    askAboutFilm();
    document.documentElement.classList.remove("is-opening");
    return;
  }
  closeYoutubeQuestion();
  if (camera !== null) {
    // A link, or a saved one, may lead out of the kind that shows.
    const isInKind = isWindy(camera)
      ? lists.shown.kind !== "films"
      : [lists.shown, ...lists.shown.more].some(({ cameras }) => cameras.findByAddress(id));
    if (!isInKind) {
      showKind(isFilm(camera) ? "films" : "pictures");
    }
    pointing.hold(camera);
    mark.putOn(null);
    savedPanel.close();
    if (!isHere) {
      cameraView.open(camera, howToGo);
    }
  } else {
    cameraView.close();
    pointing.letGo();
    if (lists.isWaitingFor(id)) {
      showNoCameras();
    } else {
      showNote(id === "" ? "" : "There is no camera at this address.");
    }
    if (placeAfter !== null) {
      showPlace(placeAfter.entry, placeAfter.inKind);
    }
  }
  star.show();
  walk.show();
  placeAfter = null;
  placeOfFilm = null;
  howToGo = FROM_CLICK;
  document.documentElement.classList.remove("is-opening");
}

// The globe is free while an address waits, and the camera then comes from far.
function showWait() {
  if (howToGo === AT_ONCE) {
    howToGo = FROM_FAR;
  }
  showNote("The camera is on its way.");
  document.documentElement.classList.remove("is-opening");
}

// Who goes on to something else while an address waits stays there.
function forgetWaitingAddress() {
  if (hashOnItsWay !== null && location.hash === hashOnItsWay) {
    hashOnItsWay = null;
    showNote("");
    windowStep.forgetAddress();
  }
}

// The way back out of an open window can lead over an old address, that is replaced before this event of it comes.
const isReplaced = (event) =>
  event?.newURL !== undefined && new URL(event.newURL).hash !== location.hash;

// A road camera, a plain live video or a webcam of Windy waits for its list. event: null at the start.
async function hearAddress(event = null) {
  if (isReplaced(event)) {
    return;
  }
  const { hash } = location;
  const id = hash.slice(1);
  hashOnItsWay = null;
  if (lists.isWaitingFor(id)) {
    hashOnItsWay = hash;
    const late = setTimeout(() => {
      // The visitor may be somewhere else by now.
      if (hashOnItsWay === hash) {
        showWait();
      }
    }, QUICK_LIST_MS);
    const isHere = await lists.askListOf(id);
    clearTimeout(late);
    if (location.hash !== hash) {
      return;
    }
    hashOnItsWay = null;
    if (isWindyAddress(id) && lists.find(id) === null) {
      followAddress();
      showNote(isHere ? "This webcam is gone from Windy." : "Windy does not answer right now.");
      return;
    }
  }
  followAddress();
}

function goTo(camera, how) {
  howToGo = how;
  windowStep.goTo(camera.id);
}

// ---------- All, pictures or live video ----------

function showKind(kind) {
  const before = lists.shown.cameras;
  kindSwitch.show(kind);
  lists.showKind(kind);
  if (lists.shown.cameras === before) {
    return;
  }
  nextCamera.forget();
  search.camerasHaveChanged();
}

async function chooseKind(nextKind) {
  if (lists.shown.cameras === null || nextKind === lists.shown.kind) {
    return;
  }
  // Its next step would close the question.
  tour.stop();
  // After a no it shows only their dots, and the first one that someone opens asks.
  if (nextKind === "films" && !staysWithPictures() && !(await askInPlace())) {
    return;
  }
  keepKind(nextKind);
  showKind(nextKind);
  if (cameraView.getCamera() === null) {
    mark.putOn(null);
    showGlobeWords();
  } else {
    windowStep.goTo("");
  }
}

const FILM_NOTES = {
  plays: "",
  "is-dead": "This live video does not play right now.",
  "is-late": "Not started yet. A click on it may help.",
};

function hearFilm(news) {
  showNote(FILM_NOTES[news]);
  if (news === "plays" || !tour.isOn()) {
    return;
  }
  const film = cameraView.getCamera();
  setTimeout(() => {
    if (tour.isOn() && cameraView.getCamera() === film) {
      tour.skip();
    }
  }, DEAD_FILM_MS);
}

// Nothing may lie over the player. The tour goes to a film with no event of the address, and "About" can open on the way to one.
function uncoverFilm() {
  if (about.isOpen()) {
    about.close();
    // The link that opened the window is away in a film.
    document.getElementById("title").focus();
  }
}

const kindSwitch = createKindSwitch(chooseKind, windowStep);

// ---------- What happens when the lists change ----------

function hearDots() {
  pointing.listsHaveChanged();
  walk.update();
  // As long as one of their dots shows, Windy asks for its words.
  document.body.classList.toggle("has-windy", lists.showsWindy());
}

function hearList(name) {
  showSavedDots();
  if (name === "films") {
    search.camerasHaveChanged();
  }
  savedPanel.listsHaveCome();
}

// ---------- The search ----------

// Only for a town where nothing of ours stands.
async function findWindyInTown(place) {
  const webcams = (await windy?.askBox(getBox(TOWN_ZOOM, place)).catch(() => null)) ?? [];
  return createCameras(webcams).findInTown(place, SAME_PLACE_KM);
}

function showPlace({ place, spot, isCountry }, inKind) {
  const distance = isCountry ? COUNTRY_DISTANCE : PLACE_DISTANCE;
  globe.flyTo({ ...place, distance }, isCalm() ? 0 : FROM_FAR.flightMs);
  mark.putOn(place);
  showPlaceWords(place, spot, lists.findNearest(place, inKind));
  document.getElementById("title").focus();
}

// The nearest plain live video of a town, else the nearest road camera, or null.
async function findMoreInTown(place, inKind) {
  const wait = new Promise((resolve) => setTimeout(resolve, LISTS_WAIT_MS));
  const countries = inKind === "films" ? [] : listRoadCountries(place, SAME_PLACE_KM);
  await Promise.race([Promise.all([lists.askMoreFilms(), lists.askRoads(countries)]), wait]);
  const found = lists
    .getMore(inKind)
    .map(({ cameras }) => cameras.findInTown(place, SAME_PLACE_KM));
  const ours = found.find((camera) => camera !== null) ?? null;
  if (ours !== null || inKind === "films") {
    return ours;
  }
  return (await Promise.race([findWindyInTown(place), wait])) ?? null;
}

// Who stays with pictures gets no live video for a town, unless only those show.
function getSearchKind() {
  const { kind } = lists.shown;
  return kind === "all" && staysWithPictures() ? "pictures" : kind;
}

async function goToPlace(entry, inKind = getSearchKind()) {
  // Its next step would lead away from the place.
  tour.stop();
  forgetWaitingAddress();
  placeOnItsWay = entry;
  const best = lists.getBest(inKind);
  let camera = null;
  // The cameras may still be on their way, or never come.
  if (!entry.isCountry && best !== null) {
    const { place } = entry;
    camera = best.cameras.findInTown(place, SAME_PLACE_KM) ?? (await findMoreInTown(place, inKind));
  }
  if (placeOnItsWay !== entry) {
    return;
  }
  placeOnItsWay = null;
  if (camera !== null) {
    placeOfFilm = isFilm(camera) ? entry : null;
    goTo(camera, FROM_FAR);
  } else if (cameraView.getCamera() === null) {
    showPlace(entry, inKind);
  } else {
    placeAfter = { entry, inKind };
    windowStep.goTo("");
  }
}

const search = createSearch({
  getLists: () => ({ cameras: lists.getNamed(), places }),
  goToCamera: (camera) => goTo(camera, FROM_FAR),
  goToPlace,
  windowStep,
});

// ---------- The window About, and the way to what it tells about ----------

// Gives true when it closes a camera for it.
function lookAt(what) {
  const fly = () => {
    placeOnItsWay = null;
    forgetWaitingAddress();
    mark.putOn(null);
    showGlobeWords();
    globe.flyTo(getLook(what, new Date(), globe), isCalm() ? 0 : FROM_FAR.flightMs);
    isAtLook = true;
  };
  if (cameraView.getCamera() === null) {
    fly();
    return false;
  }
  // followAddress hears it first, and closes the camera.
  addEventListener("hashchange", fly, { once: true });
  windowStep.goTo("");
  return true;
}

const about = createAbout({
  getCameras: () => lists.getBest("pictures")?.cameras.all ?? [],
  getCounts: lists.getCounts,
  lookAt,
  windowStep,
  setCover: (cover) => globe.setCover(cover, isCalm() ? 0 : ASIDE_MS),
});

// ---------- The next camera, loaded before it is needed ----------

const nextCamera = createNextCamera({
  getCameras: () => lists.shown.cameras,
  getHere: cameraView.getCamera,
});

function getStayMs() {
  const camera = cameraView.getCamera();
  return camera !== null && isFilm(camera) ? STAY_MS.film : STAY_MS.picture;
}

function goToRandom() {
  nextCamera.take((camera) => goTo(camera, FROM_FAR));
}

// Takes the place of the camera on the screen, also in the history.
function goInPlace(camera, how) {
  howToGo = how;
  hashOnItsWay = null;
  history.replaceState(null, "", `#${camera.id}`);
  followAddress();
}

// The whole tour is one step in the history too.
function showInTour(camera) {
  isTourStep = true;
  if (cameraView.getCamera() === null) {
    goTo(camera, FROM_FAR);
  } else {
    goInPlace(camera, FROM_FAR);
  }
}

// Where only live videos show and there is no yes yet, the press itself asks. Else each step of the tour would ask again.
async function goToNextOfTour() {
  if (lists.shown.kind === "films" && !hasYoutubeYes()) {
    tour.stop();
    if (await askInPlace()) {
      tour.play(goToNextOfTour);
    }
    return;
  }
  nextCamera.take(showInTour, true);
}

randomButton.addEventListener("click", goToRandom);
randomButton.addEventListener("pointerenter", nextCamera.loadFully);
randomButton.addEventListener("focus", nextCamera.loadFully);
onKey("r", () => randomButton.click());
onKey("t", () => document.getElementById("tour").click());
for (const [key, id] of [
  ["arrowright", "walk-next"],
  ["n", "walk-next"],
  ["arrowleft", "walk-back"],
]) {
  onKey(key, () => document.getElementById(id).click());
}

// ---------- The saved cameras ----------

function showSavedDots() {
  const saved = savedList.getAddresses().map(lists.find);
  lists.showSaved(savedList.has, toPoints(saved.filter((camera) => camera !== null)));
  // A saved one keeps its dot, and the others beside it share that one.
  pointing.listsHaveChanged();
  walk.update();
}

let savedListsTimer;
// By address: when its list is asked for the next time.
const nextSavedAsks = new Map();

// Gives true when the list is here. The saved list may change many times while a service is down, and each change comes here.
async function askListOfSaved(id) {
  const nextAsk = nextSavedAsks.get(id) ?? createNextAsk();
  nextSavedAsks.set(id, nextAsk);
  if (!nextAsk.isDue()) {
    return false;
  }
  nextAsk.asks(MINUTE_MS);
  const isHere = await lists.askListOf(id);
  if (!isHere) {
    nextAsk.fails();
  }
  return isHere;
}

// A saved road camera or plain live video has its line in the list, and its dot. When a list does not come, it is asked again a minute later.
async function askSavedLists() {
  clearTimeout(savedListsTimer);
  const waiting = savedList.getAddresses().filter(lists.isWaitingFor);
  const answers = await Promise.all(waiting.map(askListOfSaved));
  if (answers.includes(false)) {
    clearTimeout(savedListsTimer);
    savedListsTimer = setTimeout(askSavedLists, MINUTE_MS);
  }
}

// Nobody may be there to answer the question about YouTube, so a tour and the random camera pass by the live videos until the visitor
// said yes.
function mayPlay(camera) {
  return !isFilm(camera) || hasYoutubeYes();
}

function goToNextSaved() {
  const camera = savedList.getNext(cameraView.getCamera(), mayPlay);
  // The visitor may have taken the others out by now.
  if (camera !== null) {
    showInTour(camera);
    getFullPicture(savedList.getNext(camera, mayPlay) ?? camera).catch(() => {});
  } else if (cameraView.getCamera() === null) {
    tour.stop();
  }
}

// When too few of them may play without the live videos, the press itself asks, one time.
async function playSaved() {
  const cameras = savedList.getCameras();
  const playable = cameras.filter(mayPlay);
  if (playable.length < Math.min(2, cameras.length)) {
    await askInPlace();
  }
  if (savedList.getNext(cameraView.getCamera(), mayPlay) !== null) {
    tour.play(goToNextSaved);
  }
}

// The country of its time zone: near a border the nearest town may lie on the other side. A far island has a zone without a town.
function describeCountry(camera) {
  if (camera.zone.startsWith("Antarctica/")) {
    return "Antarctica";
  }
  if (places === null) {
    return "";
  }
  const place = places.all.find(({ zone }) => zone === camera.zone);
  return getCountryName((place ?? places.findNearest(camera).place).country);
}

const savedPanel = createSavedPanel({
  savedList,
  hasCameras: () => lists.shown.cameras !== null,
  describeCountry,
  goToCamera: (camera) => goTo(camera, FROM_FAR),
  play: playSaved,
  windowStep,
});
addEventListener("storage", savedList.hearStorage);

// A camera that sends no picture never holds the globe.
for (const type of ["pointerdown", "wheel"]) {
  canvas.addEventListener(
    type,
    ({ clientX, clientY }) => {
      // A press on the words is a miss of a link in them.
      if (type === "pointerdown" && pointing.isOnWords(clientX, clientY)) {
        return;
      }
      placeOnItsWay = null;
      if (cameraView.leaveForGlobe()) {
        windowStep.goTo("");
      }
    },
    { passive: true },
  );
}

addEventListener("pointerdown", cameraView.skip);
addEventListener("keydown", (event) => {
  cameraView.skip();
  if (event.key !== "Escape") {
    return;
  }
  placeOnItsWay = null;
  forgetWaitingAddress();
  if (cameraView.getCamera() === null) {
    mark.putOn(null);
    showGlobeWords();
  } else {
    windowStep.goTo("");
  }
});

// ---------- Small places and road cameras, for who comes close ----------

// ask: gives true when its list is here. Gives a function for each frame, that asks one time when the visitor is near. When nothing
// comes, the next one asks a minute later.
function createNearAsk(ask) {
  let isAsked = false;
  return (isNear) => {
    if (!isNear || isAsked) {
      return;
    }
    isAsked = true;
    ask().then((isHere) => {
      globe.requestDraw();
      if (!isHere) {
        setTimeout(() => {
          isAsked = false;
          globe.requestDraw();
        }, MINUTE_MS);
      }
    });
  };
}

const askSmallWhenNear = createNearAsk(() => places.addSmall());
const askFilmsWhenNear = createNearAsk(lists.askMoreFilms);
// One for each country, by its name.
const roadAsks = ROAD_COUNTRY_NAMES.map((country) => [
  country,
  createNearAsk(() => lists.askRoads([country])),
]);

// The countries that the window shows a part of.
function listRoadCountriesInView() {
  const kmPerPixel = globe.getDegreesPerPixel() * DEGREES * EARTH_KM;
  return listRoadCountries(globe.view, (Math.max(innerWidth, innerHeight) / 2) * kmPerPixel);
}

globe.onFrame(() => {
  const isOnGlobe = cameraView.getCamera() === null;
  const { distance } = globe.view;
  const isAtPlace = document.body.classList.contains("is-at-place");
  const isNearRoads = distance < (isAtPlace ? ROADS_AT_PLACE_DISTANCE : ROADS_DISTANCE);
  askSmallWhenNear(isOnGlobe && distance < NEAR_DISTANCE && places !== null);
  const mayAsk = isOnGlobe && isNearRoads && lists.shown.cameras !== null;
  askFilmsWhenNear(mayAsk);
  const countries = mayAsk && lists.shown.kind !== "films" ? listRoadCountriesInView() : [];
  for (const [country, askWhenNear] of roadAsks) {
    askWhenNear(countries.includes(country));
  }
});

// ---------- The time ----------

function setTime() {
  const now = new Date();
  earth.setTime(now);
  space.setTime(now);
}

setTime();
startSunLine();
setInterval(setTime, MINUTE_MS);
setInterval(() => {
  updateWords();
  updateLabel();
  savedPanel.update();
  cameraView.renew();
  walk.loadAhead();
}, SECOND_MS);

// ---------- What loads, in the order that a visitor needs it ----------

// look: "best", "film" or "road". inFront: the points of the dots that the new ones give way to.
function createDots(cameras, look, inFront) {
  const dotColor = getComputedStyle(canvas).getPropertyValue("--camera-dot");
  const sun = earth.uniforms.uSun.value;
  const options = { dotColor, sun, look: DOT_LOOKS[look], inFront };
  return createCameraDots(globe, cameras, options);
}

async function startCameras() {
  await lists.start();
  // Of all lists, also of those that come later, so the number never jumps.
  kindSwitch.showCounts(lists.getCounts());
  showKind(readKind());
  search.listsHaveCome();
  savedPanel.listsHaveCome();
  showSavedDots();
  savedList.onChange(showSavedDots);
  // Another tab may save one.
  savedList.onChange(askSavedLists);
  addEventListener("hashchange", hearAddress);
  // Nobody waits for these.
  askSavedLists();
  // The first Earth waits only a moment for an address whose list is slow.
  await Promise.race([hearAddress(), new Promise((end) => setTimeout(end, QUICK_LIST_MS))]);
}

async function startPlaces() {
  places = await loadPlaces();
  search.listsHaveCome();
  savedPanel.listsHaveCome();
  if (windy !== null) {
    lists.startWindy(globe, () => cameraView.getCamera() === null);
    showSavedDots();
  }
  await document.fonts.ready;
  const getFixedBoxes = followFixedBoxes(
    document.querySelectorAll("#words, #controls, #corner, #yours, #about"),
  );
  const getTaken = () => [...getFixedBoxes(), getLabelBox()].filter((box) => box !== null);
  createNames(document.getElementById("names"), globe, places, getTaken, lists.getCameraWay);
}

// A part that does not come never stops the others.
const goOn = (part) => part.catch((error) => console.error(error));
const showCloudDay = startGlobeCredit();

// Without the list of the cameras the globe still turns, and one line says what is missing.
const goOnWithCameras = () =>
  goOn(
    startCameras().catch((error) => {
      showNoCameras();
      throw error;
    }),
  );

const hasCamera = location.hash.length > 1;
if (hasCamera) {
  await goOnWithCameras();
}
await goOn(earth.showFirst());
canvas.classList.add("is-ready");
performance.mark("globe-first");
const camerasAreHere = hasCamera ? Promise.resolve() : goOnWithCameras();
camerasAreHere.then(lists.loadAll).then(globe.requestDraw);
await Promise.all([camerasAreHere, goOn(startPlaces()), goOn(earth.showFine())]);
performance.mark("globe-fine");
nextCamera.prepare();
// Without the clouds of NASA the clean Earth stays.
const cloudDay = await earth.showClouds().catch(() => null);
showCloudDay(cloudDay);
about.setCloudDay(cloudDay);
