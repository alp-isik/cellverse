// The edits of edit mode (see edit.js) in the browser's storage: the moved places and the copies.
// They are saved, so they stay after a reload, and put back into the scenes when the page loads.
// Export copies them as JSON, and Reset puts all back.
// The storage can be blocked, for example in a private window. Then the edits are not saved,
// and the page still works.

import { redrawCachedLater } from "../../background/drawing/canvas.js";
import { SCENES } from "../../background/world/scenes.js";
import { isObject } from "../../core/checks.js";
import { readSavedJson, saveJson } from "../../core/storage.js";
import { editInfo, editState, pickModel, showEditInfo } from "../edit.js";
import { findModelByName, isCopy, makeCopy } from "./copies.js";

// The key for the edits in the browser's storage (localStorage). It has a version number. When the
// layout in the code changes, like on 2026-11-21 when Alp's edits went into the code, a new number
// makes the old edits go, so they do not move the parts a second time.
const EDITS_KEY = "digital-clock-edits-2";
const OLD_EDITS_KEYS = ["digital-clock-edits"];

// All edits as one object:
// places: { "autumn/bench": { x, y } } for the first models that moved.
// copies: [{ season, copyOf, number, x, y }] for each copy, in the order they are drawn. A copy of a
// part from another season also has fromSeason.
function getEdits() {
  const edits = { places: {}, copies: [] };
  Object.entries(SCENES).forEach(([season, scene]) => {
    scene.models.forEach((model) => {
      if (isCopy(model)) {
        const savedCopy = {
          season,
          copyOf: model.copyOf,
          number: model.copyNumber,
          x: model.offsetX,
          y: model.offsetY,
        };
        if (model.fromSeason !== null) {
          savedCopy.fromSeason = model.fromSeason;
        }
        edits.copies.push(savedCopy);
      } else if (model.offsetX !== 0 || model.offsetY !== 0) {
        edits.places[season + "/" + model.name] = { x: model.offsetX, y: model.offsetY };
      }
    });
  });
  return edits;
}

export function saveEdits() {
  saveJson(EDITS_KEY, getEdits());
}

function isSavedEdits(edits) {
  if (isObject(edits) && isObject(edits.places) && Array.isArray(edits.copies)) {
    return true;
  }
  return false;
}

// Returns the saved edits, or no edits when there are none or they cannot be read.
function loadEdits() {
  return readSavedJson(EDITS_KEY, isSavedEdits) ?? { places: {}, copies: [] };
}

function isPlace(value) {
  if (isObject(value) && Number.isFinite(value.x) && Number.isFinite(value.y)) {
    return true;
  }
  return false;
}

export function forgetOldEdits() {
  try {
    OLD_EDITS_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    // The storage is blocked, so there is nothing to forget.
  }
}

// Puts the saved edits into the scenes. An edit for a season or a model that is gone is skipped.
export function applySavedEdits() {
  const edits = loadEdits();
  Object.entries(SCENES).forEach(([season, scene]) => {
    scene.models.forEach((model) => {
      const place = edits.places[season + "/" + model.name];
      if (isPlace(place)) {
        model.offsetX = place.x;
        model.offsetY = place.y;
      }
    });
  });

  edits.copies.forEach((savedCopy) => {
    if (!isPlace(savedCopy)) {
      return;
    }
    const fromSeason = savedCopy.fromSeason ?? null;
    const fromSceneName = fromSeason ?? savedCopy.season;
    // hasOwn, so a name like "toString" is not taken for a scene.
    if (!Object.hasOwn(SCENES, savedCopy.season) || !Object.hasOwn(SCENES, fromSceneName)) {
      return;
    }
    const scene = SCENES[savedCopy.season];
    const fromScene = SCENES[fromSceneName];
    const original = findModelByName(fromScene.models, savedCopy.copyOf);
    if (original === null || isCopy(original)) {
      return;
    }
    if (!Number.isInteger(savedCopy.number) || savedCopy.number < 1) {
      return;
    }
    scene.models.push(makeCopy(original, savedCopy.number, savedCopy.x, savedCopy.y, fromSeason));
  });
}

// --- Export and Reset ---

// The Export button: copies the edits as JSON, so they can go into the code.
export async function exportEdits() {
  const editsText = JSON.stringify(getEdits(), null, 2);
  try {
    await navigator.clipboard.writeText(editsText);
    editInfo.textContent = "Copied the edits as JSON.";
  } catch (error) {
    editInfo.textContent =
      "Export failed: the browser blocked the copy. Allow the clipboard for this page and try again.";
  }
}

// The Reset button: puts every first model back in its place, and deletes all copies.
export function resetEdits() {
  // It cannot be undone, so it asks first.
  if (!window.confirm("Put every part back and delete all copies? This cannot be undone.")) {
    return;
  }
  Object.entries(SCENES).forEach(([season, scene]) => {
    // Change the list itself, not a new one, because the season draws this same list.
    const firstModels = scene.models.filter((model) => !isCopy(model));
    scene.models.length = 0;
    scene.models.push(...firstModels);
    scene.models.forEach((model) => {
      model.offsetX = 0;
      model.offsetY = 0;
    });
    redrawCachedLater(season);
  });
  pickModel(null, editState.season);
  saveEdits();
  showEditInfo();
}
