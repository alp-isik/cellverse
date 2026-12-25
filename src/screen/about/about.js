// The window "About": how the app works, its story, and everybody whose pictures and data are in it. The words stand in about.html.
import { FILMS } from "../../films/films.js";
import { getSunPlace } from "../sun-line.js";
import "./about.css";
import page from "./about.html?raw";
import { listSources } from "./sources.js";
import { addTabs } from "./tabs.js";

const SECOND_MS = 1000;
const get = (id) => document.getElementById(id);

const CLOUDS_COMING =
  "The clouds are on their way: a satellite takes a photo of the whole Earth each day.";
const NO_CLOUDS = "The photo of the clouds did not come today, so you see the Earth without them.";

function makeLink(text, address) {
  return Object.assign(document.createElement("a"), { textContent: text, href: address });
}

function makeSource({ name, link, license, licenseLink }) {
  const item = document.createElement("li");
  item.append(makeLink(name, link), ", ", makeLink(license, licenseLink));
  return item;
}

// getCameras: gives the list of all cameras, empty until it is here. showSun, showMoon: turn the globe to them.
export function createAbout({ getCameras, showSun, showMoon }) {
  document.body.insertAdjacentHTML("beforeend", page);
  const dialog = get("about");
  const showTab = addTabs(dialog.querySelector("[role=tablist]"));
  get("about-films").append(...listSources(FILMS).map(makeSource));
  // undefined: nobody knows yet. null: there are no clouds.
  let cloudDay;
  let timer;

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
    get("about-count").textContent = cameras.length === 0 ? "" : `, ${cameras.length} in all`;
    get("about-sources").replaceChildren(...listSources(cameras).map(makeSource));
  }

  function open() {
    showCameras();
    showClouds();
    showSunPlace();
    timer = setInterval(showSunPlace, SECOND_MS);
    showTab(0);
    dialog.showModal();
  }

  function closeAnd(act) {
    dialog.close();
    act();
  }

  get("about-open").addEventListener("click", open);
  get("about-close").addEventListener("click", () => dialog.close());
  get("show-sun").addEventListener("click", () => closeAnd(showSun));
  get("show-moon").addEventListener("click", () => closeAnd(showMoon));
  dialog.addEventListener("close", () => clearInterval(timer));
  // The window fills the dialog, so a click on the dialog itself is one beside the window.
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
  // Escape and the letters mean something else behind the window.
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  // The button Back of the browser.
  addEventListener("popstate", () => dialog.close());

  return {
    // day: the day of the photo of the clouds, or null without one.
    setCloudDay(day) {
      cloudDay = day;
      showClouds();
      // The cameras are here by now, also for who opened the window before them.
      showCameras();
    },
  };
}
