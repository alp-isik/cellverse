// Which scenes of the world are painted: the scene's name (a key of SCENES in world/scenes/scene-table.js), the view
// that shows it, and the time of the year in it (see season-stage.js). The other scenes are drawn in code.
// ?painted=off in the address shows the drawn ones, like when the art of a view does not load.

import { getTestValue } from "../core/test-values.js";
import { lake } from "./views/lake/view.js";

const PAINTED_SCENES = {
  spring: { view: lake, season: "spring" },
  summerLake: { view: lake, season: "summer" },
  autumn: { view: lake, season: "autumn" },
  winter: { view: lake, season: "winter" },
  mildWinter: { view: lake, season: "mildWinter" },
};

// The painted scene with this name: { view, season }, or null when it is drawn. sceneName may be null.
export function getPaintedScene(sceneName) {
  if (getTestValue("painted") === "off" || !Object.hasOwn(PAINTED_SCENES, sceneName ?? "")) {
    return null;
  }
  return PAINTED_SCENES[sceneName];
}

export function isPaintedScene(sceneName) {
  if (getPaintedScene(sceneName) === null) {
    return false;
  }
  return true;
}
