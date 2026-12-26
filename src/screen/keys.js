// The keys that work everywhere on the page: "/" for the search, R for a random camera, T for the tour, the arrow keys (and N) for the walk through
// the cameras around, S for the star, V for live video.
// Not while someone types, and not when a part of the page has used the key itself, as the globe and a row of tabs use the arrow keys.
export function onKey(key, act) {
  addEventListener("keydown", (event) => {
    const isOurs = event.key.toLowerCase() === key && !event.defaultPrevented;
    const isTyping = document.activeElement?.tagName === "INPUT";
    const isForBrowser = event.ctrlKey || event.metaKey || event.altKey;
    if (isOurs && !isTyping && !isForBrowser && !event.repeat) {
      event.preventDefault();
      act();
    }
  });
}
