// The keys that work everywhere on the page: "/" for the search, R for a random camera, T for the tour, N for the next camera here, S for the star, V for live video.
// Not while someone types.
export function onKey(key, act) {
  addEventListener("keydown", (event) => {
    const isTyping = document.activeElement?.tagName === "INPUT";
    const isForBrowser = event.ctrlKey || event.metaKey || event.altKey;
    if (event.key.toLowerCase() === key && !isTyping && !isForBrowser && !event.repeat) {
      event.preventDefault();
      act();
    }
  });
}
