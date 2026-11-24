// Runs before the tests. jsdom has no canvas drawing, so each canvas gets a stand-in context: it keeps
// the values set on it, like fillStyle, and every drawing call does nothing. The page's own canvas is
// there too, because canvas.js looks for it when it loads.

const standInContext = new Proxy(
  {},
  {
    get: (values, name) => {
      if (name in values) {
        return values[name];
      }
      return () => {};
    },
    set: (values, name, value) => {
      values[name] = value;
      return true;
    },
  },
);
HTMLCanvasElement.prototype.getContext = () => standInContext;
document.body.innerHTML = '<canvas id="background"></canvas>';
