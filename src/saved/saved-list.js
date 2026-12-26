// The cameras that the visitor saved, the newest first. Only their addresses are kept, in this browser. When the browser keeps nothing
// (a full store, or one that is turned off), the list lives until the page closes.
const KEY = "meanwhile-saved";

function parse(text) {
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === "string"))] : [];
  } catch {
    return [];
  }
}

// getStorage: gives the localStorage, and may throw. findCamera(id): gives a camera or null. details: what the browser keeps of the
// saved cameras besides their addresses (../windy/windy.js), or null.
export function createSavedList({ getStorage, findCamera, details = null }) {
  const listeners = [];
  let ids = [];
  let canKeep = true;

  function tryToKeep(act) {
    if (canKeep) {
      try {
        act(getStorage());
      } catch {
        canKeep = false;
      }
    }
  }

  const read = () => tryToKeep((storage) => (ids = parse(storage.getItem(KEY))));
  // The details come first: another tab that hears of the new list finds them there.
  function write() {
    details?.keep(ids);
    tryToKeep((storage) => storage.setItem(KEY, JSON.stringify(ids)));
  }
  const tell = () => listeners.forEach((listener) => listener());

  // A camera that is gone keeps its address here, in case it comes back, but nobody sees it.
  const getCameras = () => ids.map(findCamera).filter((camera) => camera !== null);

  read();
  return {
    getCameras,
    has: ({ id }) => ids.includes(id),
    // Also those that no list knows yet.
    getAddresses: () => ids,
    toggle({ id }) {
      // Another tab may have changed it.
      read();
      ids = ids.includes(id) ? ids.filter((one) => one !== id) : [id, ...ids];
      write();
      tell();
    },
    // Undo: it goes back to its place in the order that the visitor still sees.
    putBack({ id }, order) {
      read();
      const behind = order.slice(order.findIndex((camera) => camera.id === id) + 1);
      const others = ids.filter((one) => one !== id);
      const at = others.findIndex((one) => behind.some((camera) => camera.id === one));
      ids = others.toSpliced(at === -1 ? others.length : at, 0, id);
      write();
      tell();
    },
    // The one that the tour shows after this camera, round and round. null: there is no other one. mayPlay(camera): false for one that
    // the tour passes by.
    getNext(camera, mayPlay = () => true) {
      const cameras = getCameras();
      const at = cameras.indexOf(camera);
      const others = [...cameras.slice(at + 1), ...cameras.slice(0, Math.max(at, 0))];
      return others.find(mayPlay) ?? null;
    },
    onChange: (listener) => listeners.push(listener),
    // The event "storage": another tab changed something. key: null when it cleared the store. This never writes, or two tabs would
    // wake each other for ever.
    hearStorage({ key }) {
      if (key === KEY || key === null) {
        details?.readSaved();
        read();
        tell();
      }
    },
  };
}
