// The start: a plain globe with the sun of this moment. The real pictures of the Earth come next.
import {
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from "three";
import { getSunPoint } from "./globe/sun.js";
import { toSpherePoint } from "./globe/sphere.js";

const canvas = document.querySelector("#globe");
const renderer = new WebGLRenderer({ canvas, antialias: true });
const scene = new Scene();
const camera = new PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 0, 4.2);

const earth = new Mesh(
  new SphereGeometry(1, 96, 64),
  new MeshStandardMaterial({ color: 0x2a5b8c }),
);
const sun = new DirectionalLight(0xffffff, 3);
scene.add(earth, sun);

function draw() {
  const { latitude, longitude } = getSunPoint(new Date());
  sun.position.set(...toSpherePoint(latitude, longitude));
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

draw();
addEventListener("resize", draw);
setInterval(draw, 60000);
