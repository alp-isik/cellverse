// The glare of the sun in the eye or the lens. It lies over everything, also over the Earth, and it goes out when the Earth covers
// the sun. The white disc itself is in the sky.
import { AdditiveBlending, GLSL3, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { GLARE_FRAGMENT, SPACE_VERTEX } from "./space-shader.js";

const AWAY = 40;
// Half the width of the square that holds the glare, in radians.
const REACH = 0.22;

// radius: how wide half of the sun looks, in radians.
export function createSunGlare(globe, sun, radius) {
  const uniforms = {
    uMiddle: { value: new Vector3() },
    uSunRadius: { value: radius },
    uShown: { value: 0 },
  };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SPACE_VERTEX,
    fragmentShader: GLARE_FRAGMENT,
    defines: { REACH },
    uniforms,
    transparent: true,
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  const side = 2 * AWAY * Math.tan(REACH);
  const square = new Mesh(new PlaneGeometry(side, side), material);
  square.renderOrder = 1;
  globe.scene.add(square);

  const toEarth = new Vector3();
  globe.onFrame(() => {
    const { position } = globe.camera;
    toEarth.copy(position).negate().normalize();
    const edgeOfEarth = Math.asin(1 / position.length());
    const overEdge = toEarth.angleTo(sun.value) - edgeOfEarth;
    // How much of the sun stands out from behind the Earth, from 0 to 1.
    const shown = Math.min(1, Math.max(0, overEdge / (2 * radius) + 0.5));
    square.visible = shown > 0;
    if (!square.visible) {
      return;
    }
    uniforms.uShown.value = shown;
    // Away from the Earth, to the middle of the piece that shows.
    const { value: middle } = uniforms.uMiddle;
    middle.copy(sun.value).addScaledVector(toEarth, -toEarth.dot(sun.value)).normalize();
    middle
      .multiplyScalar(radius * (1 - shown))
      .add(sun.value)
      .normalize();
    square.position.copy(position).addScaledVector(middle, AWAY);
    square.lookAt(position);
  });
}
