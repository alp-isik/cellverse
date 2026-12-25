// The home of the page: on a wide window, while the whole Earth shows, the title, the search and the buttons stand together next to
// it. Everywhere else they stand in their corners. The words fade out and in again, so nobody sees them jump.
const FADE_MS = 160;
const { classList } = document.body;

// search: from createSearch.
export function followHome(globe, search) {
  const { aside } = globe;
  let isHome = null;
  let timer;

  const hasOwnWords = () => classList.contains("is-in-camera") || classList.contains("is-at-place");

  function show(next) {
    clearTimeout(timer);
    classList.toggle("is-home", next);
    classList.remove("is-changing");
    search.setAlwaysOpen(next);
  }

  function change(next, isAtOnce) {
    if (next === isHome) {
      return;
    }
    const isFirst = isHome === null;
    isHome = next;
    if (isFirst || isAtOnce) {
      show(next);
      return;
    }
    classList.add("is-changing");
    clearTimeout(timer);
    timer = setTimeout(() => show(next), FADE_MS);
  }

  globe.onFrame(() => {
    const isFree = !hasOwnWords();
    change(isFree && aside.isWide() && aside.isWhole(), false);
    return aside.setRoom(isFree);
  });

  // For a place or a camera, whose words come at once.
  return { leave: () => change(false, true) };
}
