// What opens over the page ("About", the saved list, the search, the filter) is one step in the history while it is open, so the button
// Back closes it and does not leave the page. Two of them can be open at the same time: then Back closes the last one first.

// getHash: gives the address of what shows behind them, "" for the globe. The tour may go on there.
export function createWindowStep(getHash) {
  // The function that closes each open one, the last one at the end.
  const open = [];
  // One for each step of ours in the history: the address under it, and what showed there, or null when that is not true any more.
  const steps = [];
  let leaving;
  // While the browser goes back because we asked for it: { count, hash }, the steps that stay and the address that shows. It arrives a
  // moment later.
  let way = null;
  // Where goTo leads as soon as it arrived, or null.
  let goal = null;

  function goBackTo(count) {
    way = { count, hash: location.hash };
    history.go(count - steps.length);
  }

  // As many steps as there are open ones.
  function match() {
    clearTimeout(leaving);
    if (way !== null) {
      return;
    }
    if (steps.length > open.length) {
      goBackTo(open.length);
      return;
    }
    while (steps.length < open.length) {
      steps.push({ hash: location.hash, shown: getHash() });
      history.pushState(null, "");
    }
  }

  // The tour may have gone on over an open one: then the address under it is an old one.
  function keepAddress(hash) {
    if (location.hash !== hash) {
      history.replaceState(null, "", location.pathname + location.search + hash);
    }
  }

  // The camera of the address never came, and the visitor went on: then the address under each open one is an old one too.
  function forgetAddress() {
    keepAddress(getHash());
    for (const step of steps) {
      step.shown = null;
    }
  }

  // hash: a new address, "" for the globe. It takes the place of the steps, so Back never leads to something that is closed.
  function goTo(hash) {
    if (way !== null) {
      goal = hash;
    } else if (location.hash.replace("#", "") === hash) {
      // We are there. What closed goes back by itself.
    } else if (steps.length > 1) {
      goal = hash;
      goBackTo(1);
    } else if (steps.length === 1) {
      steps.length = 0;
      location.replace(`#${hash}`);
    } else {
      location.hash = hash;
    }
  }

  // The browser went back, or to another address.
  addEventListener("popstate", () => {
    if (way !== null) {
      steps.length = way.count;
      keepAddress(way.hash);
      way = null;
    } else {
      const last = steps.at(-1);
      if (last?.hash === location.hash) {
        steps.pop();
        if (getHash() !== last.shown) {
          keepAddress(getHash());
        }
      } else {
        steps.length = 0;
      }
      open
        .slice(steps.length)
        .reverse()
        .forEach((close) => close());
    }
    if (goal === null) {
      match();
    } else {
      const hash = goal;
      goal = null;
      goTo(hash);
    }
  });

  return {
    // close: the function that closes it, always the same one.
    open(close) {
      if (!open.includes(close)) {
        open.push(close);
        match();
      }
    },
    // It closed. A press in it may lead on in the same moment: then goTo takes the step.
    leave(close) {
      if (open.includes(close)) {
        open.splice(open.indexOf(close), 1);
        clearTimeout(leaving);
        leaving = setTimeout(match);
      }
    },
    goTo,
    forgetAddress,
  };
}
