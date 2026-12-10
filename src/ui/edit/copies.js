// The copies of the models in edit mode (see edit.js): the Duplicate, Add and Delete buttons, and how a
// copy is made, also from another season.

import { WIDTH, redrawCachedLater, toFinePixel } from "../../background/drawing/canvas.js";
import { makeModel } from "../../background/drawing/models.js";
import { SCENES, getSeasonColorsLike } from "../../background/world/scenes.js";
import {
  editAddKind,
  editInfo,
  editState,
  getSceneAtRest,
  pickModel,
  showEditInfo,
} from "../edit.js";
import { saveEdits } from "./saved-edits.js";

// A copy has copyOf: the name of the first model it copies.
export function isCopy(model) {
  if (model.copyOf !== undefined) {
    return true;
  }
  return false;
}

export function findModelByName(models, name) {
  const foundModel = models.find((model) => model.name === name);
  if (foundModel === undefined) {
    return null;
  }
  return foundModel;
}

// The first free number for a copy: 1 for "bench copy 1", then 2 for "bench copy 2".
function getFreeCopyNumber(models, originalName) {
  let number = 1;
  while (findModelByName(models, getCopyName(originalName, number)) !== null) {
    number++;
  }
  return number;
}

function getCopyName(originalName, number) {
  return `${originalName} copy ${number}`;
}

// A draw function of a part from another season: it draws with the colors of its own season, tinted
// like the scene around it. null stays null.
function drawWithColorsOf(season, drawPart) {
  if (drawPart === null) {
    return null;
  }
  return (shownColors, ...rest) => drawPart(getSeasonColorsLike(season, shownColors), ...rest);
}

// Makes a copy of a model, at its own offset. A model with makeVariant gives the copy its own look,
// like a tree with other leaves. The copy number is the variant, so a saved copy looks the same
// after a reload. A model without makeVariant gives the copy the same picture.
// fromSeason is the season of the original, when the copy stands in another season, or null.
export function makeCopy(original, number, offsetX, offsetY, fromSeason = null) {
  let parts = { box: original.box, draw: original.draw, drawEachFrame: original.drawEachFrame };
  if (original.makeVariant !== null) {
    parts = original.makeVariant(number);
  }
  if (fromSeason !== null) {
    parts = {
      box: parts.box,
      draw: drawWithColorsOf(fromSeason, parts.draw),
      drawEachFrame: drawWithColorsOf(fromSeason, parts.drawEachFrame),
    };
  }
  const name = getCopyName(original.name, number);
  const copy = makeModel(name, parts.box, parts.draw, original.layer, parts.drawEachFrame);
  copy.copyOf = original.name;
  copy.copyNumber = number;
  copy.isFlat = original.isFlat;
  copy.fitsPlace = original.fitsPlace;
  copy.fromSeason = fromSeason;
  copy.offsetX = offsetX;
  copy.offsetY = offsetY;
  return copy;
}

// The Duplicate button: adds a copy of the picked model, half its width to the right, and picks the copy.
// A copy of a copy also points to the first model, because both draw the same picture.
export function duplicatePickedModel() {
  if (editState.model === null) {
    editInfo.textContent = "Pick a part first.";
    return;
  }
  const models = SCENES[editState.season].models;
  const picked = editState.model;
  let original = picked;
  let fromSeason = null;
  if (isCopy(picked)) {
    fromSeason = picked.fromSeason;
    original = findModelByName(SCENES[fromSeason ?? editState.season].models, picked.copyOf);
  }
  const number = getFreeCopyNumber(models, original.name);
  const shiftX = toFinePixel(picked.box.width / 2);
  const copy = makeCopy(original, number, picked.offsetX + shiftX, picked.offsetY, fromSeason);
  models.push(copy);

  pickModel(copy, editState.season);
  redrawCachedLater(editState.season);
  saveEdits();
  showEditInfo();
}

// --- The Add list ---

// The season the Add list shows the kinds of, or null.
let addListSeason = null;

// The kind of a model: its name without the number at the end, so "far pine 12" is a "far pine".
function getKindName(model) {
  return model.name.replace(/ \d+$/, "");
}

// Fills the Add list with the kinds of parts: first those of the season in view, then those of the
// other seasons, like "cherry tree (spring)". One first model of each kind, without the copies.
// The value of an option is the season and the name of the first model of its kind: "spring/cherry tree 1".
export function fillAddList() {
  const season = getSceneAtRest();
  if (season === addListSeason) {
    return;
  }
  addListSeason = season;
  editAddKind.innerHTML = "";
  if (season === null) {
    return;
  }
  const otherSeasons = Object.keys(SCENES).filter((otherSeason) => otherSeason !== season);
  [season, ...otherSeasons].forEach((fromSeason) => {
    const shownKinds = new Set();
    SCENES[fromSeason].models.forEach((model) => {
      const kind = getKindName(model);
      if (isCopy(model) || shownKinds.has(kind)) {
        return;
      }
      shownKinds.add(kind);
      const option = document.createElement("option");
      option.value = fromSeason + "/" + model.name;
      option.textContent = kind;
      if (fromSeason !== season) {
        option.textContent = `${kind} (${fromSeason})`;
      }
      editAddKind.append(option);
    });
  });
}

// The Add button: adds a new part of the chosen kind in the middle of the view, at the height of the
// first model of that kind, and picks it. It is a copy of that model, so it is saved like a copy.
export function addPartOfKind() {
  fillAddList();
  const season = getSceneAtRest();
  if (season === null) {
    editInfo.textContent = "Stop the camera on a season first.";
    return;
  }
  const models = SCENES[season].models;
  // The value is "season/name".
  const fromSeason = editAddKind.value.split("/")[0];
  const name = editAddKind.value.slice(fromSeason.length + 1);
  let original = null;
  if (Object.hasOwn(SCENES, fromSeason)) {
    original = findModelByName(SCENES[fromSeason].models, name);
  }
  if (original === null) {
    editInfo.textContent = "Choose a kind of part first.";
    return;
  }
  const number = getFreeCopyNumber(models, original.name);
  const offsetX = toFinePixel(WIDTH / 2 - (original.box.left + original.box.width / 2));
  let copyFromSeason = null;
  if (fromSeason !== season) {
    copyFromSeason = fromSeason;
  }
  const copy = makeCopy(original, number, offsetX, 0, copyFromSeason);
  models.push(copy);

  pickModel(copy, season);
  redrawCachedLater(season);
  saveEdits();
  showEditInfo();
}

// The Delete button: removes the picked copy. The first models cannot be deleted, only moved back.
export function deletePickedModel() {
  if (editState.model === null) {
    editInfo.textContent = "Pick a copy first.";
    return;
  }
  if (!isCopy(editState.model)) {
    editInfo.textContent = "Only copies can be deleted. Reset puts the first parts back.";
    return;
  }
  const models = SCENES[editState.season].models;
  models.splice(models.indexOf(editState.model), 1);

  redrawCachedLater(editState.season);
  pickModel(null, editState.season);
  saveEdits();
  showEditInfo();
}
