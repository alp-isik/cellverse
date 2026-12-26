// The window "About", beside the Earth: what you see on it, how the app came to be, and everybody whose pictures and data are in it.
// The words stand in about.html.
import { FILMS } from "../../films/films.js";
import { getSunPlace } from "../sun-line.js";
import "./about.css";
import page from "./about.html?raw";
import { ROAD_COUNTRIES } from "../../cameras/roads/roads.js";
import { listSources } from "./sources.js";
import { addTabs } from "./tabs.js";
import { WINDY_SERVICE } from "../../windy/windy.js";

const SECOND_MS = 1000;
const HAS_OWN_ESCAPE = "#search, #youtube-question";
const { documentElement: root } = document;
const get = (id) => document.getElementById(id);

const CLOUDS_COMING =
  "The clouds are on their way: a satellite takes a photo of the whole Earth each day.";
const NO_CLOUDS = "The photo of the clouds did not come today, so you see the Earth without them.";

const format = (count) => count.toLocaleString("en");

function makeLink(text, address) {
  return Object.assign(document.createElement("a"), { textContent: text, href: address });
}

function makeSource({ name, link, license, licenseLink }) {
  const item = document.createElement("li");
  item.append(makeLink(name, link), ", ", makeLink(license, licenseLink));
  return item;
}

// getCameras: gives the list of all cameras, empty until it is here. getCounts: gives how many there are of each kind, also of the
// lists that come later. lookAt: turns the Earth to a thing (data-look), and gives true when a camera must close for it. setCover: hears
// how much of the window this one covers, { right, bottom } in pixels. windowStep: its step in the history (../window-step.js).
export function createAbout({ getCameras, getCounts, lookAt, setCover, windowStep }) {
  document.body.insertAdjacentHTML("beforeend", page);
  const dialog = get("about");
  dialog.querySelectorAll(".for-windy").forEach((part) => (part.hidden = WINDY_SERVICE === ""));
  const looks = get("about-looks");
  const showTab = addTabs(dialog.querySelector("[role=tablist]"));
  get("about-films").append(...listSources(FILMS).map(makeSource));
  // undefined: nobody knows yet. null: there are no clouds.
  let cloudDay;
  let timer;
  let isLeavingCamera = false;

  const showSunPlace = () => (get("about-sun").textContent = getSunPlace(new Date()));

  function showClouds() {
    const hasClouds = typeof cloudDay === "string";
    get("about-clouds").hidden = !hasClouds;
    get("about-no-clouds").hidden = hasClouds;
    get("about-cloud-day").textContent = cloudDay ?? "";
    get("about-no-clouds").textContent = cloudDay === undefined ? CLOUDS_COMING : NO_CLOUDS;
  }

  function showCameras() {
    const cameras = getCameras();
    const counts = getCounts();
    get("about-count").textContent =
      cameras.length === 0
        ? "Each one is a live camera. Press a dot, and it fills the screen."
        : `${format(counts.pictures)} live cameras and ${format(counts.films)} live videos. Press a dot, and it fills the screen. The small dots are road cameras and plain live videos, and more of them show from near.`;
    get("about-sources").replaceChildren(
      ...listSources([...cameras, ...ROAD_COUNTRIES]).map(makeSource),
    );
  }

  function showCover() {
    const { left, top } = dialog.getBoundingClientRect();
    setCover(
      left > 0 ? { right: innerWidth - left, bottom: 0 } : { right: 0, bottom: innerHeight - top },
    );
  }

  function mark(line) {
    looks.querySelector("[aria-current]")?.removeAttribute("aria-current");
    line?.setAttribute("aria-current", "true");
  }

  function open() {
    showCameras();
    showClouds();
    showSunPlace();
    timer = setInterval(showSunPlace, SECOND_MS);
    showTab(0);
    mark(null);
    root.classList.add("is-about-open");
    // The Earth beside it stays in use, so this is no modal window.
    dialog.show();
    showCover();
    windowStep.open(closeByStep);
  }

  function close() {
    if (!dialog.open) {
      return;
    }
    clearInterval(timer);
    // Before the focus goes back to the link, which must be there again.
    root.classList.remove("is-about-open");
    dialog.close();
    setCover({ right: 0, bottom: 0 });
    windowStep.leave(closeByStep);
  }

  // The button Back of the browser, or a camera that opens.
  const closeByStep = () => !isLeavingCamera && close();

  function press(line) {
    mark(line);
    isLeavingCamera = true;
    isLeavingCamera = lookAt(line.dataset.look);
    if (isLeavingCamera) {
      // The camera gives the focus to the globe when it closes.
      addEventListener(
        "hashchange",
        () => {
          isLeavingCamera = false;
          line.focus();
        },
        { once: true },
      );
    }
  }

  get("about-open").addEventListener("click", open);
  get("about-close").addEventListener("click", close);
  looks.addEventListener("click", ({ target }) => {
    const line = target.closest("[data-look]");
    if (line !== null) {
      press(line);
    }
  });
  addEventListener("resize", () => dialog.open && showCover());
  // The letters mean something else on the globe.
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  // Escape closes it from everywhere, before the globe hears it. The search and the question about YouTube have their own.
  addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && dialog.open && !event.target.closest(HAS_OWN_ESCAPE)) {
        event.stopPropagation();
        close();
      }
    },
    { capture: true },
  );

  return {
    isOpen: () => dialog.open,
    close,
    // day: the day of the photo of the clouds, or null without one.
    setCloudDay(day) {
      cloudDay = day;
      showClouds();
      // The cameras are here by now, also for who opened the window before them.
      showCameras();
    },
  };
}
