// The start: the globe with the sun of this moment.
import { createEarth } from "./globe/earth.js";
import { getFirstView } from "./globe/first-view.js";
import { createGlobe } from "./globe/globe.js";
import { addHands } from "./globe/hands.js";
import { createSpace } from "./globe/space.js";

const canvas = document.querySelector("#globe");
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");

const globe = createGlobe(canvas, getFirstView(new Date()));
const earth = createEarth(globe);
const space = createSpace(globe, earth.uniforms.uSun);
addHands(canvas, globe, { point() {}, leave() {}, press() {} }, () => calmMotion.matches);

function setTime() {
  const now = new Date();
  earth.setTime(now);
  space.setTime(now);
}

setTime();
setInterval(setTime, 60000);
await earth.showFirst();
await earth.showFine();
await earth.showClouds();
