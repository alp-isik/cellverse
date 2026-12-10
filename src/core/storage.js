// The browser's storage (localStorage): values saved as JSON, and "yes" flags. The storage can be
// blocked, for example in a private window. Then nothing is saved, a read gives null or false, and the
// page starts with its default again.

// Reads a value back, saved as JSON. Returns null when there is none, when it is broken, or when
// isValid(value) is false, like an old save in another form.
export function readSavedJson(key, isValid) {
  try {
    const savedText = localStorage.getItem(key);
    if (savedText === null) {
      return null;
    }
    const saved = JSON.parse(savedText);
    if (!isValid(saved)) {
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

// Saves value as JSON. When the storage is blocked or full, it is not saved, and the page asks or
// starts again on the next visit.
export function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not saved.
  }
}

// True when the browser saved "yes" for the key.
export function readSavedFlag(key) {
  try {
    if (localStorage.getItem(key) === "yes") {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// Saves "yes" for the key, or removes it.
export function saveFlag(key, isYes) {
  try {
    if (isYes) {
      localStorage.setItem(key, "yes");
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // Not saved.
  }
}
