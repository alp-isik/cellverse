// A dot for each camera, flat on the ground at its real place: thinner towards the edge of the Earth. It has the same size from far as
// from near, as long as it has the room (dot-size.js): in a crowd the saved ones and the good ones stay large, the others are fine points
// that grow as someone gets closer. The cores of two dots never touch. A saved one has a thin ring. The one that a press would open is
// chosen: it stands out with a white ring, and the dots beside it make room. All of one list are drawn in one go.
//
// The plain live videos and the road cameras are dots of their own, smaller and quieter, and they give way to all the dots before them.
import {
  Color,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { DEGREES } from "../sphere.js";
import { getGaps, getWays } from "./dot-gaps.js";
import { DOT_SIZE, getFullRadius, getRoom, hasRoom } from "./dot-size.js";
import { DOT_STYLE, RIM_END, SPREAD } from "./dot-style.js";

// How large the dots of a list are, and how much of them shows.
export const DOT_LOOKS = {
  best: { size: 1, share: 1 },
  film: { size: 0.9, share: 0.95 },
  road: { size: 0.75, share: 0.9 },
};
// How long a new list takes to come, or to go.
const COME_MS = 180;
const NOWHERE = [9, 9, 9];

const VERTEX = `
in vec3 place;
in float full, saved, gap, ringGap;
out vec2 vAt;
out float vRadius, vDay, vSaved, vShare, vChosen;
uniform float uPixel, uMost, uOn;
// Where the chosen dot lies, of this list or of another one. Far away from every dot when there is none.
uniform vec3 uChosen, uSun;
uniform int uIndex;
${DOT_SIZE}
void main() {
  vChosen = gl_InstanceID == uIndex ? 1.0 : 0.0;
  vec3 toEye = normalize(cameraPosition - place);
  float room = getRoom(gap / uPixel, ringGap / uPixel);
  float away = distance(place, uChosen) / uPixel;
  float alone = getRadius(room, full);
  float beside = getRadiusBeside(alone, away);
  float share = getShare(room) * uMost * uOn * beside / max(0.001, alone) * mix(0.55, 1.0, smoothstep(12.0, 40.0, away));
  vRadius = mix(beside, CHOSEN_RADIUS, vChosen);
  vShare = mix(share, 1.0, vChosen) * smoothstep(0.02, 0.2, dot(place, toEye));
  vSaved = saved * (1.0 - vChosen);
  vDay = smoothstep(-0.1, 0.16, dot(place, uSun));
  vec3 east = normalize(vec3(place.z, 0.0, -place.x));
  vAt = position.xy * max(vRadius * ${SPREAD.toFixed(1)}, vRadius + ${RIM_END.toFixed(1)});
  vec3 spot = place + (east * vAt.x + cross(place, east) * vAt.y) * uPixel;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.0);
  if (vShare < 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
}`;

const FRAGMENT = `
in vec2 vAt;
in float vRadius, vDay, vSaved, vShare, vChosen;
out vec4 color;
uniform vec3 uColor;
${DOT_SIZE}
${DOT_STYLE}
void main() {
  float away = length(vAt);
  float pixel = fwidth(away);
  color = dotAt(away / vRadius, pixel / vRadius, vRadius, vDay, vSaved, uColor);
  float ring = vChosen * (1.0 - smoothstep(0.4 * pixel, 1.4 * pixel, abs(away - CHOSEN_RING)));
  color = mix(color, vec4(1.0), ring) * vShare;
}`;

// sun: the direction of the sun, from earth.js. look: one of DOT_LOOKS. inFront: the dots that these give way to, from now() of a crowd in
// dot-gaps.js.
export function createCameraDots(globe, { all, points }, { dotColor, sun, look, inFront }) {
  const corners = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = corners.index;
  geometry.setAttribute("position", corners.getAttribute("position"));
  geometry.setAttribute("place", new InstancedBufferAttribute(points, 3));
  const good = Float32Array.from(all, ({ isGood }) => (isGood ? 1 : 0));
  const addNumbers = (name, numbers) => {
    const attribute = new InstancedBufferAttribute(numbers, 1);
    geometry.setAttribute(name, attribute);
    return attribute;
  };
  addNumbers(
    "full",
    good.map((one) => getFullRadius(look.size, one === 1)),
  );
  const saved = addNumbers("saved", new Float32Array(all.length));
  const gaps = addNumbers("gap", getGaps(points, good, inFront));
  // How far the ring of a saved camera is.
  const ringGaps = addNumbers("ringGap", getWays(points, []));

  const uniforms = {
    // How long one pixel of the page is on the Earth.
    uPixel: { value: 0 },
    uMost: { value: look.share },
    // How much of the entire list shows, while it comes or goes.
    uOn: { value: 0 },
    uChosen: { value: new Vector3(...NOWHERE) },
    uIndex: { value: -1 },
    uSun: { value: sun },
    uColor: { value: new Color(dotColor).convertLinearToSRGB() },
  };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  const getPixel = () => globe.getDegreesPerPixel() * DEGREES;
  // The size of each dot follows the height alone, and the graphics card does that work. So a zoom costs nothing here for any number of
  // dots.
  mesh.onBeforeRender = () => {
    uniforms.uPixel.value = getPixel();
    material.uniformsNeedUpdate = true;
  };
  globe.scene.add(mesh);

  // Only new dots, and a list that comes or goes, change with the time.
  let isOn = true;
  let lastMs = 0;
  const endFrames = globe.onFrame((nowMs) => {
    const { uOn } = uniforms;
    const step = Math.min(50, nowMs - lastMs) / COME_MS;
    lastMs = nowMs;
    uOn.value = isOn ? Math.min(1, uOn.value + step) : Math.max(0, uOn.value - step);
    return uOn.value !== (isOn ? 1 : 0);
  });
  globe.requestDraw();

  return {
    // isSaved(camera): these get the ring, and room before all others. savedPoints: the points of all saved ones, also of other lists.
    showSaved(isSaved, savedPoints) {
      const next = Float32Array.from(all, (camera) => (isSaved(camera) ? 1 : 0));
      if (next.some((one, i) => one !== saved.array[i])) {
        saved.copyArray(next).needsUpdate = true;
        const ranks = good.map((one, i) => one + 2 * next[i]);
        gaps.copyArray(getGaps(points, ranks, inFront)).needsUpdate = true;
      }
      // Two saved ones side by side: the more important one keeps its place.
      const ways = getWays(points, savedPoints).map((way, i) =>
        next[i] === 1 ? gaps.array[i] : way,
      );
      ringGaps.copyArray(ways).needsUpdate = true;
      globe.requestDraw();
    },
    // Only one kind of dots shows at a time: those of the cameras or those of the films.
    setVisible(isVisible) {
      mesh.visible = isVisible;
      globe.requestDraw();
    },
    // The same, but they come and go softly.
    setOn(nextIsOn) {
      isOn = nextIsOn;
      globe.requestDraw();
    },
    // For dots that never come back.
    remove() {
      endFrames();
      globe.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      globe.requestDraw();
    },
    // If the camera with this number in the list has a dot, from where we look now.
    isShown(index) {
      const pixel = getPixel();
      return isOn && hasRoom(getRoom(gaps.array[index] / pixel, ringGaps.array[index] / pixel));
    },
    // How far the camera with this number is from every more important one, on a ball of size 1.
    getGap: (index) => gaps.array[index],
    // The one dot that stands out. index: its number in this list, or -1 when it is in another one. point: where it lies, or null when
    // none stands out.
    choose(index, point) {
      uniforms.uIndex.value = index;
      uniforms.uChosen.value.set(...(point ?? NOWHERE));
      globe.requestDraw();
    },
  };
}
