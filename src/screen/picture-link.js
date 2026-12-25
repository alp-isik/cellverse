// The link that lies over a camera picture, exactly as large as it: some sources ask that a click opens the page of the camera.
const link = document.getElementById("picture-link");

// camera: null, or one without a page, takes the link away. ratio: the width of the picture through its height.
export function showPictureLink(camera, ratio) {
  const page = camera?.page;
  link.hidden = page === undefined;
  if (page === undefined) {
    link.removeAttribute("href");
    return;
  }
  link.href = page;
  link.ariaLabel = `Open the page of the camera ${camera.name} at ${camera.source.name}, in a new tab`;
  link.style.setProperty("--ratio", ratio);
}
