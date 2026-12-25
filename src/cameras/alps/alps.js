// Cameras of foto-webcam.eu: the Alps, and a few places far around them. Each file next to this one holds the views of one
// country, picked by eye on a day that shows them. What each part of a camera means stands in ../cameras.js.
import { FOTO_WEBCAM } from "../world/sources.js";
import { VIEWS_OF_EAST_AUSTRIA } from "./austria-east.js";
import { VIEWS_OF_GERMANY } from "./germany.js";
import { VIEWS_OF_ITALY } from "./italy.js";
import { VIEWS_OF_SWITZERLAND } from "./switzerland.js";
import { VIEWS_OF_WEST_AUSTRIA } from "./austria-west.js";

const CAMERAS = "https://www.foto-webcam.eu/webcam";
const VIEWS = [
  ...VIEWS_OF_SWITZERLAND,
  ...VIEWS_OF_ITALY,
  ...VIEWS_OF_WEST_AUSTRIA,
  ...VIEWS_OF_EAST_AUSTRIA,
  ...VIEWS_OF_GERMANY,
];

// The rules of the source: the whole picture, never wider than 720 pixels, and a click on it opens the page of the camera.
export const CAMERAS_OF_THE_ALPS = VIEWS.map(({ view, ...camera }) => ({
  ...camera,
  everyMinutes: { day: 10, night: 30 },
  smallPicture: null,
  fullPicture: `${CAMERAS}/${view}/current/720.jpg`,
  page: `${CAMERAS}/${view}/`,
  isImageOnly: true,
  isWhole: true,
  source: FOTO_WEBCAM,
}));
