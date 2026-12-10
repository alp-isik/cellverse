// Edit mode: ?edit in the address, or the Edit button (key E) in the panel.
// It shows the box of each model (see drawing/models.js), and you can drag a model to a new place.
// It works while the camera stands still on a season. Every season has models.
// The edit bar at the top shows the picked model. Duplicate adds a copy of it, and Delete removes a copy
// (see edit/copies.js). Export copies the edits as JSON, and Reset puts all back.
// The edits (moved places and copies) are saved in the browser, so they stay after a reload
// (see edit/saved-edits.js).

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
  setPickedModel,
} from "../background/drawing/models.js";
import { SCENES } from "../background/world/scenes.js";
import { camera, getSceneAt, isCameraMoving, isTourMode } from "../background/world/camera.js";
import {
  addPartOfKind,
  deletePickedModel,
  duplicatePickedModel,
  fillAddList,
} from "./edit/copies.js";
import {
  applySavedEdits,
  exportEdits,
  forgetOldEdits,
  resetEdits,
  saveEdits,
} from "./edit/saved-edits.js";

const editBar = document.getElementById("edit-bar");
export const editInfo = document.getElementById("edit-info");
const editDuplicateButton = document.getElementById("edit-duplicate");
export const editAddKind = document.getElementById("edit-add-kind");
const editAddButton = document.getElementById("edit-add");
const editDeleteButton = document.getElementById("edit-delete");
const editExportButton = document.getElementById("edit-export");
const editResetButton = document.getElementById("edit-reset");

// The picked model and its season, and the model under the mouse. While dragging, also where the drag started.
export const editState = {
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
export function pickModel(model, season) {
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
export function getSceneAtRest() {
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
  if (element.closest("#panel, #panel-show, #edit-bar") !== null) {
    return true;
  }
  return false;
}

// Shows the picked model's name and place in the edit bar.
export function showEditInfo() {
  if (editState.model === null) {
    editInfo.textContent = "Point at a part, then drag it.";
    return;
  }
  const model = editState.model;
  const box = getModelBox(model);
  editInfo.textContent = `${model.name}: x ${box.left}, y ${box.top}`;
}

// --- Drag ---

function startDrag(event) {
  if (!isEditMode() || isOnPanel(event.target)) {
    return;
  }
  const season = getSceneAtRest();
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
  const season = getSceneAtRest();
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

// Draws the edit boxes of the season in view. Only 2 boxes show, so the scene stays calm: the model
// under the mouse in white, and the picked model in yellow. A picked model in another season does
// not show.
export function drawEditBoxes() {
  // The camera may have stopped on another season. fillAddList does nothing when it has not.
  fillAddList();
  const season = getSceneAtRest();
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
  ctx.strokeRect(
    box.left + inset,
    box.top + inset,
    box.width - FINE_PIXEL,
    box.height - FINE_PIXEL,
  );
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
