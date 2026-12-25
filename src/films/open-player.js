// One film from an open stream (HLS) of its owner, in a plain <video>: no buttons, no logo, no sound. It fills the window like the
// picture of a camera. A click, Enter or Space stops it, and the next one starts it again at now.
const HLS = "application/vnd.apple.mpegurl";
const LOOK_AGAIN_MS = 5 * 1000;
// A picture without one point brighter than this (0 to 255) shows nothing.
const DARK_BELOW = 28;
const SAMPLE = { width: 32, height: 18 };

// Safari and the newer Chrome and Edge play a stream by themselves. Firefox does not.
export const canPlayStreams = () => document.createElement("video").canPlayType(HLS) !== "";

// data: the points of a picture, 4 numbers for each one: red, green, blue and how solid it is.
export const isDark = (data) => data.every((value, i) => i % 4 === 3 || value < DARK_BELOW);

function draw(video, width, height) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const context = canvas.getContext("2d");
  context.drawImage(video, 0, 0, width, height);
  return { canvas, context };
}

// A browser that does not let the page read the film never calls it dark.
function showsNothing(video) {
  const { width, height } = SAMPLE;
  try {
    return isDark(draw(video, width, height).context.getImageData(0, 0, width, height).data);
  } catch {
    return false;
  }
}

// The picture that stands while the film is stopped. Without it the window is dark meanwhile.
function getStill(video) {
  try {
    return draw(video, video.videoWidth, video.videoHeight).canvas.toDataURL("image/jpeg", 0.9);
  } catch {
    return "";
  }
}

// onNews: gets "plays", "is-dark", "is-stopped", "is-dead", or "is-unknown" for a browser that plays no streams. Gives { element, stop }.
export function createOpenPlayer({ stream, name }, onNews) {
  const video = document.createElement("video");
  video.className = "open-film";
  video.muted = true;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  // So the page may read the picture, to see if it is dark.
  video.crossOrigin = "anonymous";
  video.tabIndex = 0;
  video.setAttribute("role", "button");
  video.setAttribute("aria-label", `Live video: ${name}. Stop it, or start it again at now`);

  let isOn = false;
  let looking;

  const look = () => onNews(showsNothing(video) ? "is-dark" : "plays");

  // The stream loads anew, so it starts at now and not where it stopped.
  function start() {
    isOn = true;
    video.src = stream;
    // The error event tells when it fails, and a stop meanwhile is no error.
    video.play().catch(() => {});
  }

  // Nothing loads any more.
  function unload() {
    isOn = false;
    clearInterval(looking);
    video.removeAttribute("src");
    video.load();
  }

  function press() {
    if (!isOn) {
      start();
      return;
    }
    video.poster = getStill(video);
    unload();
    onNews("is-stopped");
  }

  video.addEventListener("click", press);
  video.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      press();
    }
  });
  video.addEventListener("playing", () => {
    look();
    clearInterval(looking);
    looking = setInterval(look, LOOK_AGAIN_MS);
  });
  for (const type of ["error", "ended"]) {
    video.addEventListener(type, () => {
      unload();
      onNews(canPlayStreams() ? "is-dead" : "is-unknown");
    });
  }
  start();

  return {
    element: video,
    stop() {
      unload();
      video.remove();
    },
  };
}
