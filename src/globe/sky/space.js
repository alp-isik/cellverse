// Everything around the Earth: its thin air, the sun, the moon, the stars and the milky way where they really are. The stars are made
// by a formula, so they belong to no real star map.
import { AdditiveBlending, BackSide, GLSL3, Mesh, ShaderMaterial, SphereGeometry } from "three";
import { createMoonBall } from "./moon-ball.js";
import { AIR_FRAGMENT, SKY_FRAGMENT, SPACE_VERTEX } from "./space-shader.js";
import { DEGREES } from "../sphere.js";
import { createSunGlare } from "./sun-glare.js";
import { getStarTurn } from "./sun.js";

const AIR_RADIUS = 1.4;
const SKY_RADIUS = 50;
// The sun and the moon both look half a degree wide. Here both are 3 times wider, so their face shows.
const LARGER = 3;
const SUN_RADIUS = 0.267 * LARGER * DEGREES;
const MOON_RADIUS = 0.259 * LARGER * DEGREES;

export function createSpace(globe, earth) {
  const sun = earth.uniforms.uSun;
  const uniforms = {
    uSun: sun,
    uStarTurn: { value: 0 },
    uPixelsPerRadian: { value: 1 },
    uSunRadius: { value: SUN_RADIUS },
  };
  const makeBall = (radius, settings) => {
    const material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: SPACE_VERTEX,
      side: BackSide,
      depthWrite: false,
      uniforms,
      ...settings,
    });
    const mesh = new Mesh(new SphereGeometry(radius, 64, 32), material);
    globe.scene.add(mesh);
    return mesh;
  };
  makeBall(SKY_RADIUS, { fragmentShader: SKY_FRAGMENT });
  const air = makeBall(AIR_RADIUS, {
    fragmentShader: AIR_FRAGMENT,
    transparent: true,
    blending: AdditiveBlending,
  });

  createSunGlare(globe, sun, SUN_RADIUS);
  const moon = createMoonBall(globe, sun, MOON_RADIUS);

  globe.onFrame(() => {
    // Without the Earth in it, the air is a bright ball.
    air.visible = earth.isHere();
    const pixels = globe.size.height * globe.renderer.getPixelRatio();
    uniforms.uPixelsPerRadian.value = pixels / (2 * Math.tan((globe.camera.fov / 2) * DEGREES));
  });

  return {
    setTime(date) {
      uniforms.uStarTurn.value = getStarTurn(date) * DEGREES;
      moon.setTime(date);
    },
  };
}
