// The live video of a camera from an open stream (HLS) of its owner, in a plain <video>: no buttons, no logo, no sound. Chrome, Edge and
// Safari play a stream by themselves, and Firefox does not: there the picture of the camera shows.
const HLS = "application/vnd.apple.mpegurl";
// Who sees nothing move for so long gets the picture.
const START_MS = 8000;

export const canPlayStreams = () => document.createElement("video").canPlayType(HLS) !== "";

// The picture of this moment, or "" when there is none.
export function getStill(video) {
  try {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: video.videoWidth, height: video.videoHeight });
    canvas.getContext("2d").drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.9);
  } catch {
    return "";
  }
}

// address: the stream. onEnd: a video that played has stopped by itself. Gives { element, started, stop }. started: a promise that is
// done with the first picture, and fails when none comes in time.
export function createOpenVideo(address, onEnd) {
  const video = document.createElement("video");
  Object.assign(video, {
    muted: true,
    playsInline: true,
    disablePictureInPicture: true,
    // So the page may read its picture (getStill).
    crossOrigin: "anonymous",
  });
  let hasStarted = false;
  // The time in the video when it was last seen to move.
  let lastTime;
  let isOver = false;
  let timer;
  let tellStarted;
  let tellFailed;
  const started = new Promise((resolve, reject) => {
    tellStarted = resolve;
    tellFailed = reject;
  });

  function waitForMove() {
    clearTimeout(timer);
    timer = setTimeout(fail, START_MS);
  }

  // Nothing loads any more.
  function unload() {
    clearTimeout(timer);
    video.removeAttribute("src");
    video.load();
  }

  // The picture of this moment stays, without the stream.
  function freeze() {
    video.poster = getStill(video);
    unload();
  }

  // The stream loads anew, so it starts at now and not where it stopped.
  function start() {
    waitForMove();
    lastTime = Infinity;
    video.src = address;
    // The error event tells when it fails, and a stop meanwhile is no error.
    video.play().catch(() => {});
  }

  function followTab() {
    if (document.hidden) {
      freeze();
    } else {
      start();
    }
  }

  function end() {
    isOver = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", followTab);
  }

  function fail() {
    if (isOver) {
      return;
    }
    end();
    if (hasStarted) {
      freeze();
      onEnd();
    } else {
      unload();
      tellFailed(new Error(`${address} does not play`));
    }
  }

  // A browser can say "playing" before there is a picture. Only a time that moves on shows that there is one.
  video.addEventListener("timeupdate", () => {
    const { currentTime } = video;
    const isMoving = currentTime > lastTime;
    lastTime = currentTime;
    if (isMoving && !isOver && !document.hidden) {
      waitForMove();
      hasStarted = true;
      tellStarted();
    }
  });
  for (const type of ["error", "ended"]) {
    video.addEventListener(type, fail);
  }
  document.addEventListener("visibilitychange", followTab);
  start();

  return {
    element: video,
    started,
    // The last picture stays for so long, while the camera closes.
    stop(leaveMs = 0) {
      end();
      video.pause();
      setTimeout(unload, leaveMs);
    },
  };
}
