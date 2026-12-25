// Before the first film: one sentence says that YouTube gets data. Until the visitor says yes, nothing loads from there.
const KEY = "meanwhile-youtube";
const KIND_KEY = "meanwhile-shows";
const dialog = document.getElementById("youtube-question");

// A browser that keeps nothing still works, and asks again the next time.
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function keep(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The choice holds until the page closes.
  }
}

let hasYes = read(KEY) === "yes";
export const hasYoutubeYes = () => hasYes;

// "all", "pictures" or "films": what the visitor chose the last time.
export function readKind() {
  const kind = read(KIND_KEY);
  return kind === "pictures" || (kind === "films" && hasYes) ? kind : "all";
}
export const keepKind = (kind) => keep(KIND_KEY, kind);

// Gives true when the visitor said yes, now or before.
export async function askForYoutube() {
  if (hasYes) {
    return true;
  }
  if (!dialog.open) {
    dialog.returnValue = "";
    dialog.showModal();
  }
  await new Promise((resolve) => dialog.addEventListener("close", resolve, { once: true }));
  if (dialog.returnValue === "yes") {
    hasYes = true;
    keep(KEY, "yes");
  }
  return hasYes;
}

export const closeYoutubeQuestion = () => dialog.close();

// The keys of the globe wait while the question is open.
dialog.addEventListener("keydown", (event) => event.stopPropagation());
// A press beside the question closes it.
dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
