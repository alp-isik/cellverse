// The slow tour: from one good camera to the next. It runs only after its button, and the same button stops it.
const STAY_MS = 14000;

// goToNext: goes to the next camera.
export function createTour(button, goToNext) {
  const [word] = button.querySelectorAll("span");
  let timer = null;

  function show(isOn) {
    button.classList.toggle("is-on", isOn);
    word.textContent = isOn ? "Stop tour" : "Play tour";
  }

  function stop() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
      show(false);
    }
  }

  function start() {
    timer = setInterval(() => document.hidden || goToNext(), STAY_MS);
    show(true);
    goToNext();
  }

  button.addEventListener("click", () => (timer === null ? start() : stop()));
  return { stop, isOn: () => timer !== null };
}
