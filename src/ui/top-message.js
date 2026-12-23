// The line at the top of the page (#home-message): why something did not come, or what the page still looks for. There it covers
// no words and no button. Only one shows at a time.

const message = document.getElementById("home-message");
const MESSAGE_SECONDS = 15;
// An answer that comes sooner needs no line, and a line for a blink would only flicker.
const QUIET_WAIT_MS = 1000;

let messageTimer = null;

export function clearMessage() {
  clearTimeout(messageTimer);
  message.replaceChildren();
}

function clearLater() {
  // Not while the keyboard is on a button in it: its focus would be lost.
  if (message.contains(document.activeElement)) {
    messageTimer = setTimeout(clearLater, 1000);
  } else {
    clearMessage();
  }
}

// parts: texts and elements. A text is never read as HTML.
export function showMessage(...parts) {
  clearMessage();
  message.append(...parts);
  messageTimer = setTimeout(clearLater, MESSAGE_SECONDS * 1000);
}

// Says what the page looks for when the answer is slow. Gives the function that ends it. A newer message stays then.
export function showWait(text) {
  const line = document.createTextNode(text);
  const timer = setTimeout(() => {
    clearMessage();
    message.append(line);
  }, QUIET_WAIT_MS);
  return () => {
    clearTimeout(timer);
    line.remove();
  };
}
