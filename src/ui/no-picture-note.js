// The note over the plain sky in a browser that can draw no picture at all, because it has no WebGL 2. The globe hides it (see
// small-screens.css), because the coarse globe needs no WebGL.

const note = document.getElementById("no-picture-note");

export function showNoPictureNote(isShown) {
  note.hidden = !isShown;
}
