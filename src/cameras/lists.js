// The cameras of the sources with many. Each source has a folder with its list, and a script in tools/ that made it.
import { CAMERAS_OF_FINLAND } from "./finland/finland.js";
import { CAMERAS_OF_ICELAND } from "./iceland/iceland.js";

export const CAMERAS_OF_THE_LISTS = [...CAMERAS_OF_FINLAND, ...CAMERAS_OF_ICELAND];
