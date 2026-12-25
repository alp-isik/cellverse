// The cameras around the world, each one chosen by hand. One file holds one part of the world, and ./world/sources.js the credits.
// What each part of a camera means stands in ./cameras.js.
import { CAMERAS_OF_AFRICA } from "./world/africa.js";
import { CAMERAS_OF_THE_ALPS } from "./world/alps.js";
import { CAMERAS_OF_ASIA } from "./world/asia.js";
import { CAMERAS_OF_CATALONIA } from "./world/catalonia.js";
import { CAMERAS_OF_EUROPE } from "./world/europe.js";
import { CAMERAS_OF_GALICIA } from "./world/galicia.js";
import { CAMERAS_OF_ICELAND } from "./world/iceland.js";
import { CAMERAS_OF_NORTH_AMERICA } from "./world/north-america.js";
import { CAMERAS_OF_THE_PACIFIC } from "./world/pacific.js";
import { CAMERAS_OF_THE_POLES } from "./world/poles.js";
import { CAMERAS_OF_SLOVENIA } from "./world/slovenia.js";
import { CAMERAS_OF_SOUTH_AMERICA } from "./world/south-america.js";

export const CAMERAS_OF_THE_WORLD = [
  ...CAMERAS_OF_NORTH_AMERICA,
  ...CAMERAS_OF_SOUTH_AMERICA,
  ...CAMERAS_OF_EUROPE,
  ...CAMERAS_OF_THE_ALPS,
  ...CAMERAS_OF_ICELAND,
  ...CAMERAS_OF_GALICIA,
  ...CAMERAS_OF_CATALONIA,
  ...CAMERAS_OF_SLOVENIA,
  ...CAMERAS_OF_AFRICA,
  ...CAMERAS_OF_ASIA,
  ...CAMERAS_OF_THE_PACIFIC,
  ...CAMERAS_OF_THE_POLES,
];
