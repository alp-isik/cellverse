// The fine plus that lies on the Earth where the mouse is. It keeps its size on the screen.
import { CanvasTexture, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from "three";
import { DEGREES, toSpherePoint } from "./sphere.js";

const SIZE_PIXELS = 30;
const DRAWN_PIXELS = 120;
// A bit over the ground, so the Earth does not cut through it: this part of the way to the eye.
const LIFT = 0.002;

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
  const material = new MeshBasicMaterial({
    map: drawPlus(),
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.visible = false;
  mesh.renderOrder = 2;
  globe.scene.add(mesh);
  const outward = new Vector3();
  const spot = new Vector3();

  globe.onFrame(() => {
    mesh.scale.setScalar(SIZE_PIXELS * globe.getDegreesPerPixel() * DEGREES);
    mesh.position.copy(spot).multiplyScalar(1 + LIFT * (globe.view.distance - 1));
  });

  return {
    // The place that the plus lies on, or null to hide it.
    putOn(place) {
      mesh.visible = place !== null;
      if (place !== null) {
        outward.set(...toSpherePoint(place.latitude, place.longitude));
        spot.copy(outward);
        mesh.position.copy(spot);
        mesh.lookAt(outward.multiplyScalar(2));
      }
      globe.requestDraw();
    },
  };
}
