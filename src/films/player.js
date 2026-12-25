// One player of YouTube: its address, and what it says about its film. It speaks with the page by messages, so no script of YouTube
// runs in the page itself.
export const PLAYER_HOST = "https://www.youtube-nocookie.com";
const ASK_AGAIN_MS = 500;
// Between two jumps to now the player has the time to load.
const JUMP_AGAIN_MS = 30 * 1000;
// More seconds than any stream has: the player then goes to its end, and that is now.
const END_OF_STREAM = 1e10;
const ENDED = 0;
const PLAYING = 1;

// Without sound, or no browser lets it start. The rest keeps its own buttons, notes and films of others away.
const SETTINGS = {
  autoplay: 1,
  mute: 1,
  playsinline: 1,
  controls: 0,
  fs: 0,
  iv_load_policy: 3,
  rel: 0,
  enablejsapi: 1,
};

export const getPlayerAddress = (youtube, origin) =>
  `${PLAYER_HOST}/embed/${youtube}?${new URLSearchParams({ ...SETTINGS, origin })}`;

// "plays", "is-dead" for an error or a stream that ended, "is-behind" for a film of some hours ago, or null for any other message.
export function readMessage(data) {
  let message;
  try {
    message = JSON.parse(data);
  } catch {
    return null;
  }
  const { event, info } = message ?? {};
  const state = event === "onStateChange" ? info : info?.playerState;
  if (event === "onError" || state === ENDED) {
    return "is-dead";
  }
  if (state === PLAYING) {
    return "plays";
  }
  return info?.progressState?.isAtLiveHead === false ? "is-behind" : null;
}

// onNews: gets "plays" or "is-dead". Gives { element, stop }.
export function createPlayer({ youtube, name }, onNews) {
  const element = document.createElement("iframe");
  element.src = getPlayerAddress(youtube, location.origin);
  element.title = `Live video: ${name}`;
  element.allow = "autoplay; encrypted-media";
  // YouTube plays a film only for a page that says who it is.
  element.referrerPolicy = "strict-origin-when-cross-origin";

  // The player says nothing until someone asks, and hears it only when it has loaded.
  const ask = (message) =>
    element.contentWindow?.postMessage(
      JSON.stringify({ id: 1, channel: "widget", ...message }),
      PLAYER_HOST,
    );
  function askForNews() {
    ask({ event: "listening" });
    for (const news of ["onStateChange", "onError"]) {
      ask({ event: "command", func: "addEventListener", args: [news] });
    }
  }
  // A stream keeps its last 12 hours, and sometimes the player begins there.
  let jumpedAtMs = -Infinity;
  function goToNow() {
    if (performance.now() - jumpedAtMs > JUMP_AGAIN_MS) {
      jumpedAtMs = performance.now();
      ask({ event: "command", func: "seekTo", args: [END_OF_STREAM, true] });
    }
  }

  let asking;
  element.addEventListener("load", () => {
    askForNews();
    asking = setInterval(askForNews, ASK_AGAIN_MS);
  });

  function hear({ source, origin, data }) {
    if (source !== element.contentWindow || origin !== PLAYER_HOST) {
      return;
    }
    clearInterval(asking);
    const news = readMessage(data);
    if (news === "is-behind") {
      goToNow();
    } else if (news !== null) {
      onNews(news);
    }
  }
  addEventListener("message", hear);

  return {
    element,
    stop() {
      clearInterval(asking);
      removeEventListener("message", hear);
      element.remove();
    },
  };
}
