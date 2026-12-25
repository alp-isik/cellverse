// The plus that marks one place on the Earth: what a press of Enter would open, or a place that someone searched. It faces the
// screen and keeps its size. The mouse has a plus of its own, in page.css.
import { CanvasTexture, Sprite, SpriteMaterial, Vector3 } from "three";
import { DEGREES, toSpherePoint } from "./sphere.js";

const SIZE_PIXELS = 30;
const DRAWN_PIXELS = 120;

// White lines with a soft dark edge, so the plus shows on clouds and on the night.
function drawPlus() {
  const canvas = document.createElement("canvas");
  canvas.width = DRAWN_PIXELS;
  canvas.height = DRAWN_PIXELS;
  const pen = canvas.getContext("2d");
  const [start, middle, end] = [16, DRAWN_PIXELS / 2, DRAWN_PIXELS - 16];
  pen.lineCap = "round";
  for (const [width, color] of [
    [14, "rgb(0 10 25 / 0.28)"],
    [9, "rgb(0 10 25 / 0.45)"],
    [5, "white"],
  ]) {
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.beginPath();
    pen.moveTo(start, middle);
    pen.lineTo(end, middle);
    pen.moveTo(middle, start);
    pen.lineTo(middle, end);
    pen.stroke();
  }
  return new CanvasTexture(canvas);
}

export function createPlus(globe) {
  const material = new SpriteMaterial({
    map: drawPlus(),
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new Sprite(material);
  sprite.visible = false;
  sprite.renderOrder = 2;
  globe.scene.add(sprite);
  const point = new Vector3();
  let isOn = false;

  globe.onFrame(() => {
    // Behind the edge of the Earth nobody sees the place.
    sprite.visible = isOn && point.dot(globe.camera.position) > 1;
    sprite.scale.setScalar(SIZE_PIXELS * globe.getDegreesPerPixel() * DEGREES);
  });

  return {
    // The place to mark, or null for none.
    putOn(place) {
      isOn = place !== null;
      if (isOn) {
        point.set(...toSpherePoint(place.latitude, place.longitude));
        sprite.position.copy(point);
      }
      globe.requestDraw();
    },
  };
}
