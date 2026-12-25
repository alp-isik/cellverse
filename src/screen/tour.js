// The slow tour: from one good camera to the next. It runs only after its button, and the same button stops it.

// goToNext: goes to the next camera. getStayMs: how long the tour stays at each one.
export function createTour(button, goToNext, getStayMs) {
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

  // Also for a camera that shows nothing: the tour goes on at once, and stays at the next one for the whole time.
  function goOn() {
    clearInterval(timer);
    timer = setInterval(() => document.hidden || goToNext(), getStayMs());
    show(true);
    goToNext();
  }

  button.addEventListener("click", () => (timer === null ? goOn() : stop()));
  return { stop, goOn, isOn: () => timer !== null };
}
