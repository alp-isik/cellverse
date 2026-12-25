// The large line. It always stands on one line in the same place: only a name that is too long for the window gets smaller letters.
const title = document.getElementById("title");
const SMALLEST = 0.5;
const FADE_MS = 260;

function fit() {
  title.style.fontSize = "";
  const share = title.clientWidth / title.scrollWidth;
  if (share < 1) {
    title.style.fontSize = `calc(var(--title) * ${Math.max(SMALLEST, share)})`;
  }
}

export function showTitle(text) {
  if (title.textContent !== text) {
    title.textContent = text;
    document.title = text;
    // The new words come softly, all of them together.
    document.getElementById("words").animate({ opacity: [0, 1] }, FADE_MS);
  }
  fit();
}

addEventListener("resize", fit);
document.fonts.ready.then(fit);
