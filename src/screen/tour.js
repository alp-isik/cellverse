// The slow tour: from one good camera to the next. It runs only after its button, and the same button stops it.
const STEP_MS = 1000;

// goToNext: goes to the next camera. getStayMs: how long the tour stays at the camera on the screen.
// play(goTo) starts a tour that chooses its cameras in another way.
export function createTour(button, goToNext, getStayMs) {
  const label = button.querySelector(".tip span");
  let timer = null;
  let cameAtMs = 0;
  let goOn = goToNext;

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

  // Also for a camera that shows nothing: the next one then has its whole time.
  function skip() {
    cameAtMs = performance.now();
    goOn();
  }

  function step() {
    if (!document.hidden && performance.now() - cameAtMs >= getStayMs()) {
      skip();
    }
  }

  function play(goTo) {
    stop();
    goOn = goTo;
    timer = setInterval(step, STEP_MS);
    show(true);
    skip();
  }

  button.addEventListener("click", () => (timer === null ? play(goToNext) : stop()));
  return { play, skip, stop, isOn: () => timer !== null };
}
