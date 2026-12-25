// The slow tour: from one good camera to the next, a new one every 14 seconds. It runs only after its button, and the same button stops
// it.
const STAY_MS = 14000;

// goToNext: goes to the next camera. play(goTo) starts a tour that chooses its cameras in another way.
export function createTour(button, goToNext) {
  const label = button.querySelector(".tip span");
  let timer = null;

  function show(isOn) {
    button.classList.toggle("is-on", isOn);
    const name = isOn ? "Stop tour" : "Play tour";
    label.textContent = name;
    button.setAttribute("aria-label", name);
  }

  function stop() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
      show(false);
    }
  }

  function play(goTo) {
    stop();
    timer = setInterval(() => document.hidden || goTo(), STAY_MS);
    show(true);
    goTo();
  }

  button.addEventListener("click", () => (timer === null ? play(goToNext) : stop()));
  return { play, stop, isOn: () => timer !== null };
}
