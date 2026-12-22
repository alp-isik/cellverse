// The kind of water of the shown place: "sea", "lake", "river" or "none" (see getWaterKind in place/land.js).

// null while it is not known. frame-loop.js sets it in each frame.
let placeWaterKind = null;

export function setPlaceWaterKind(kind) {
  placeWaterKind = kind;
}

// The kind that the pictures show: the kind of the place, or the lake while it is not known.
export function getShownWaterKind() {
  if (placeWaterKind === null) {
    return "lake";
  }
  return placeWaterKind;
}
