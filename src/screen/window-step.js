// "About" or the saved list is one step in the history while it is open, so the button Back closes it and does not leave the page.
// Only one of them is open at a time.

// getHash: gives the address of what shows behind the window, "" for the globe. The tour may go on there.
export function createWindowStep(getHash) {
  let isOn = false;
  let hashUnder = "";
  let leaving;

  // Before all others hear it: the windows close at a popstate, and the step is gone by then.
  addEventListener("popstate", () => {
    if (!isOn) {
      return;
    }
    isOn = false;
    clearTimeout(leaving);
    if (location.hash === hashUnder && getHash() !== hashUnder) {
      history.replaceState(null, "", location.pathname + location.search + getHash());
    }
  });

  return {
    open() {
      clearTimeout(leaving);
      if (!isOn) {
        isOn = true;
        hashUnder = location.hash;
        history.pushState(null, "");
      }
    },
    // The window closed without the button Back. A press in it may lead on in the same moment: then goTo takes the step.
    leave() {
      clearTimeout(leaving);
      if (isOn) {
        leaving = setTimeout(() => history.back());
      }
    },
    // A new address, "" for the globe. It takes the place of an open window, so Back never leads to a window that is closed.
    goTo(hash) {
      if (isOn) {
        isOn = false;
        clearTimeout(leaving);
        location.replace(`#${hash}`);
      } else {
        location.hash = hash;
      }
    },
  };
}
