// The moon in the sky: in its true direction from the middle of the Earth, lit by the sun of this moment, so it shows its real phase.
// Its face loads when the moon first comes near the picture. Until then it is a plain grey ball.
import {
  GLSL3,
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  Vector3,
} from "three";
import { getMoonNorth, getMoonPoint } from "./moon.js";
import { MOON_FRAGMENT, MOON_VERTEX } from "./moon-shader.js";
import { toSpherePoint } from "../sphere.js";

// It stands before the stars, and further away than all of the Earth.
const AWAY = 40;
const FADE_MS = 400;
// The cosine of how far the moon may be from the middle of the picture when its face starts to load.
const NEAR_PICTURE = 0.5;

const toDirection = ({ latitude, longitude }) => new Vector3(...toSpherePoint(latitude, longitude));

// main.js sets this mark when the fine Earth stands. The moon never takes the line from it.
const earthStands = new Promise((resolve) => {
  new PerformanceObserver((marks) => {
    if (marks.getEntriesByName("globe-fine").length > 0) {
      resolve();
    }
  }).observe({ type: "mark", buffered: true });
});

async function loadMap() {
  await earthStands;
  const response = await fetch("./globe/moon.webp", { priority: "low" });
  if (!response.ok) {
    throw new Error(`moon.webp answered ${response.status}`);
  }
  const map = new Texture(await createImageBitmap(await response.blob()));
  map.flipY = false;
  map.needsUpdate = true;
  return map;
}

// radius: how wide half of the moon looks, in radians.
export function createMoonBall(globe, sun, radius) {
  const uniforms = {
    uMap: { value: null },
    uMapShare: { value: 0 },
    uToSun: { value: new Vector3() },
  };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: MOON_VERTEX,
    fragmentShader: MOON_FRAGMENT,
    uniforms,
  });
  const ball = new Mesh(new SphereGeometry(1, 64, 32), material);
  ball.scale.setScalar(AWAY * Math.tan(radius));
  globe.scene.add(ball);

  const direction = new Vector3();
  // How the moon is turned, seen straight on.
  const face = new Quaternion();
  const forward = new Vector3();
  let isAsked = false;
  let startMs = null;

  function askForMap() {
    isAsked = true;
    loadMap().then(
      (map) => {
        uniforms.uMap.value = map;
        globe.requestDraw();
      },
      (error) => console.error(error),
    );
  }

  globe.onFrame((nowMs) => {
    globe.camera.getWorldDirection(forward);
    ball.position.copy(globe.camera.position).addScaledVector(direction, AWAY);
    // The shader draws it as if it was in the middle of the picture, so its face turns with it.
    ball.quaternion.setFromUnitVectors(direction, forward).multiply(face);
    if (!isAsked && direction.dot(forward) > NEAR_PICTURE) {
      askForMap();
    }
    if (uniforms.uMap.value === null || uniforms.uMapShare.value === 1) {
      return false;
    }
    startMs ??= nowMs;
    uniforms.uMapShare.value = Math.min(1, (nowMs - startMs) / FADE_MS);
    return true;
  });

  return {
    // The same side always looks at the Earth, and its north is up.
    setTime(date) {
      direction.copy(toDirection(getMoonPoint(date)));
      const toEarth = direction.clone().negate();
      const east = toDirection(getMoonNorth(date)).cross(toEarth).normalize();
      const north = toEarth.clone().cross(east);
      face.setFromRotationMatrix(new Matrix4().makeBasis(east, north, toEarth));
      uniforms.uToSun.value.set(sun.value.dot(east), sun.value.dot(north), sun.value.dot(toEarth));
    },
  };
}
