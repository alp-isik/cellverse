// Edit mode: ?edit in the address, or the Edit button (key E) in the demo panel.
// It shows the box of each model (see drawing/models.js), and you can drag a model to a new place.
// It works while the camera stands still on a season. Every season has models.
// The edit bar at the top shows the picked model. Duplicate adds a copy of it, and Delete removes a copy.
// Export copies the edits as JSON, and Reset puts all back.
// The edits (moved places and copies) are saved in the browser, so they stay after a reload.

import { getTestValue, setTestValue } from "../core/test-values.js";
import {
  FINE_PIXEL,
  HEIGHT,
  WIDTH,
  canvas,
  ctx,
  redrawCachedLater,
  toFinePixel,
} from "../background/drawing/canvas.js";
import {
  MODEL_LAYERS,
  getModelBox,
  isPointInBox,
  isShownAtPlace,
  makeModel,
  setPickedModel,
} from "../background/drawing/models.js";
import { SCENES, getSeasonColorsLike } from "../background/world/season.js";
import { camera, getSceneAt, isCameraMoving, isTourMode } from "../background/world/camera.js";
import { isObject } from "../core/checks.js";

const editBar = document.getElementById("edit-bar");
const editInfo = document.getElementById("edit-info");
const editDuplicateButton = document.getElementById("edit-duplicate");
const editAddKind = document.getElementById("edit-add-kind");
const editAddButton = document.getElementById("edit-add");
const editDeleteButton = document.getElementById("edit-delete");
const editExportButton = document.getElementById("edit-export");
const editResetButton = document.getElementById("edit-reset");

// The key for the edits in the browser's storage (localStorage). It has a version number. When the
// layout in the code changes, like on 2026-11-21 when Alp's edits went into the code, a new number
// makes the old edits go, so they do not move the parts a second time.
const EDITS_KEY = "digital-clock-edits-2";
const OLD_EDITS_KEYS = ["digital-clock-edits"];

// The picked model and its season, and the model under the mouse. While dragging, also where the drag started.
const editState = {
  model: null,
  season: null,
  hoverModel: null,
  isDragging: false,
  startPoint: null,
  startOffsetX: 0,
  startOffsetY: 0,
};

export function isEditMode() {
  if (getTestValue("edit") !== null) {
    return true;
  }
  return false;
}

export function setEditMode(isOn) {
  if (isOn) {
    setTestValue("edit", "");
  } else {
    setTestValue("edit", null);
  }
  editBar.hidden = !isOn;
  if (!isOn) {
    pickModel(null, editState.season);
  }
  fillAddList();
}

// Picks a model, or null for none. The picked model is drawn on top of everything
// (see drawPickedModel), so the cached land must be drawn again: without the new pick,
// and with the old one back in its place.
function pickModel(model, season) {
  if (editState.season !== null) {
    redrawCachedLater(editState.season);
  }
  editState.model = model;
  editState.season = season;
  setPickedModel(model);
  if (season !== null) {
    redrawCachedLater(season);
  }
}

// The season the camera stands on, or null while the camera moves or stops in a join.
function getSeasonInView() {
  if (camera.position === null || isCameraMoving() || isTourMode()) {
    return null;
  }
  if (!Number.isInteger(camera.position)) {
    return null;
  }
  return getSceneAt(camera.position);
}

// Turns a point on the page into a point on the scene's grid.
// The canvas fills the window. object-fit: cover scales it up and cuts off what does not fit,
// the same amount on both sides.
function getGridPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const stepSize = Math.max(rect.width / WIDTH, rect.height / HEIGHT);
  const hiddenLeft = (WIDTH * stepSize - rect.width) / 2;
  const hiddenTop = (HEIGHT * stepSize - rect.height) / 2;
  return {
    x: (event.clientX - rect.left + hiddenLeft) / stepSize,
    y: (event.clientY - rect.top + hiddenTop) / stepSize,
  };
}

// The model at a point: the one drawn on top. A later layer is drawn over an earlier one,
// and in the same layer, a model later in the list is drawn over an earlier one.
function findModelAt(models, point) {
  let foundModel = null;
  models.forEach((model) => {
    if (!isShownAtPlace(model) || !isPointInBox(point, getModelBox(model))) {
      return;
    }
    if (foundModel === null || getLayerIndex(model) >= getLayerIndex(foundModel)) {
      foundModel = model;
    }
  });
  return foundModel;
}

function getLayerIndex(model) {
  return MODEL_LAYERS.indexOf(model.layer);
}

function isOnPanel(element) {
  if (element.closest("#demo-panel, #demo-show, #edit-bar") !== null) {
    return true;
  }
  return false;
}

// A copy has copyOf: the name of the first model it copies.
function isCopy(model) {
  if (model.copyOf !== undefined) {
    return true;
  }
  return false;
}

// Shows the picked model's name and place in the edit bar.
function showEditInfo() {
  if (editState.model === null) {
    editInfo.textContent = "Point at a part, then drag it.";
    return;
  }
  const model = editState.model;
  const box = getModelBox(model);
  editInfo.textContent = `${model.name}: x ${box.left}, y ${box.top}`;
}

// --- Copies ---

function findModelByName(models, name) {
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
function makeCopy(original, number, offsetX, offsetY, fromSeason = null) {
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
function duplicatePickedModel() {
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
function fillAddList() {
  const season = getSeasonInView();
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
function addPartOfKind() {
  fillAddList();
  const season = getSeasonInView();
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
function deletePickedModel() {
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

// --- The edits in the browser's storage ---
// The storage can be blocked, for example in a private window. Then the edits are not saved,
// and the page still works.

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

function saveEdits() {
  try {
    localStorage.setItem(EDITS_KEY, JSON.stringify(getEdits()));
  } catch (error) {
    // Not saved. The edits stay until the page loads again.
  }
}

// Returns the saved edits, or no edits when there are none or they cannot be read.
function loadEdits() {
  const noEdits = { places: {}, copies: [] };
  try {
    const savedText = localStorage.getItem(EDITS_KEY);
    if (savedText === null) {
      return noEdits;
    }
    const edits = JSON.parse(savedText);
    if (!isObject(edits) || !isObject(edits.places) || !Array.isArray(edits.copies)) {
      return noEdits;
    }
    return edits;
  } catch (error) {
    return noEdits;
  }
}

function isPlace(value) {
  if (isObject(value) && Number.isFinite(value.x) && Number.isFinite(value.y)) {
    return true;
  }
  return false;
}

function forgetOldEdits() {
  try {
    OLD_EDITS_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    // The storage is blocked, so there is nothing to forget.
  }
}

// Puts the saved edits into the scenes. An edit for a season or a model that is gone is skipped.
function applySavedEdits() {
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

// --- Drag ---

function startDrag(event) {
  if (!isEditMode() || isOnPanel(event.target)) {
    return;
  }
  const season = getSeasonInView();
  if (season === null) {
    return;
  }
  const point = getGridPoint(event);
  const model = findModelAt(SCENES[season].models, point);
  pickModel(model, season);
  showEditInfo();
  if (model === null) {
    return;
  }

  editState.isDragging = true;
  editState.startPoint = point;
  editState.startOffsetX = model.offsetX;
  editState.startOffsetY = model.offsetY;
  document.body.style.cursor = "grabbing";
  // Stops the browser from selecting the clock text while dragging.
  event.preventDefault();
}

// Without a drag, it finds the model under the mouse, so only that box shows.
function moveDrag(event) {
  if (!editState.isDragging) {
    showHoverModel(event);
    return;
  }
  const point = getGridPoint(event);
  // Whole fine pixels only, so the model stays sharp.
  editState.model.offsetX = editState.startOffsetX + toFinePixel(point.x - editState.startPoint.x);
  editState.model.offsetY = editState.startOffsetY + toFinePixel(point.y - editState.startPoint.y);
  // The models are in the season's cached land (named after the season), so it must be drawn again.
  redrawCachedLater(editState.season);
  showEditInfo();
}

function showHoverModel(event) {
  const season = getSeasonInView();
  if (!isEditMode() || season === null || isOnPanel(event.target)) {
    editState.hoverModel = null;
  } else {
    editState.hoverModel = findModelAt(SCENES[season].models, getGridPoint(event));
  }
  if (editState.hoverModel === null) {
    document.body.style.cursor = "";
  } else {
    document.body.style.cursor = "grab";
  }
}

function endDrag() {
  if (!editState.isDragging) {
    return;
  }
  editState.isDragging = false;
  document.body.style.cursor = "grab";
  saveEdits();
}

// --- Export and Reset ---

// The Export button: copies the edits as JSON, so they can go into the code.
async function exportEdits() {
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
function resetEdits() {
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

// Draws the edit boxes of the season in view. Only 2 boxes show, so the scene stays calm: the model
// under the mouse in white, and the picked model in yellow. A picked model in another season does
// not show.
export function drawEditBoxes() {
  // The camera may have stopped on another season. fillAddList does nothing when it has not.
  fillAddList();
  const season = getSeasonInView();
  if (season === null) {
    return;
  }
  const models = SCENES[season].models;
  if (editState.hoverModel !== null && editState.hoverModel !== editState.model) {
    drawEditBox(editState.hoverModel, "white");
  }
  if (editState.model !== null && models.includes(editState.model)) {
    drawEditBox(editState.model, "yellow");
  }
}

function drawEditBox(model, color) {
  const box = getModelBox(model);
  ctx.lineWidth = FINE_PIXEL;
  ctx.strokeStyle = color;
  // A line is drawn on both sides of its path. Half a line width in keeps it on whole canvas pixels,
  // so it stays sharp.
  const inset = FINE_PIXEL / 2;
  ctx.strokeRect(box.left + inset, box.top + inset, box.width - FINE_PIXEL, box.height - FINE_PIXEL);
}

forgetOldEdits();
applySavedEdits();
editBar.hidden = !isEditMode();
showEditInfo();
editDuplicateButton.addEventListener("click", duplicatePickedModel);
// The list is filled again when it is opened, in case the camera moved to another season.
editAddKind.addEventListener("pointerdown", fillAddList);
editAddKind.addEventListener("focus", fillAddList);
editAddButton.addEventListener("click", addPartOfKind);
editDeleteButton.addEventListener("click", deletePickedModel);
editExportButton.addEventListener("click", exportEdits);
editResetButton.addEventListener("click", resetEdits);
document.addEventListener("pointerdown", startDrag);
document.addEventListener("pointermove", moveDrag);
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
