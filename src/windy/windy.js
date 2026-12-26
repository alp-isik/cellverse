// The webcams of Windy, asked for only where someone looks. No list of them is kept: that is what Windy asks for. A webcam has the same
// parts as a camera (../cameras/cameras.js), with no pictures, and windy: its number there. It opens in the player of Windy.
//
// The questions go to our small server part (windy/worker.js), because the key of Windy may not be in the page.

// The address of the Worker online, without a stroke at its end. With "" the app that is online shows no webcams of Windy.
const ONLINE = "https://meanwhile-windy.alp-183.workers.dev";
export const WINDY_SERVICE = import.meta.env.MODE === "development" ? "/windy-service" : ONLINE;

const START = "windy-";
const ADDRESS = /^windy-[1-9]\d{0,11}$/;
const ANSWER_MS = 12000;
const KEEP_MS = 5 * 60 * 1000;
const SAVED_KEY = "meanwhile-windy";

export const isWindy = (camera) => camera.windy !== undefined;
export const isWindyAddress = (address) => ADDRESS.test(address);

const SOURCE = {
  name: "windy.com",
  link: "https://www.windy.com/",
  license: "Terms of Windy",
  licenseLink: "https://account.windy.com/agreements/windy-webcams-api-terms-of-use",
};

// getZone(place): the time zone there, or "" while nobody knows. It is asked only when the clock of the webcam shows, because it takes a look at all towns.
function toWebcam({ id, name, spot, latitude, longitude }, getZone) {
  let zone = "";
  return {
    id: START + id,
    windy: id,
    name,
    spot,
    latitude,
    longitude,
    get zone() {
      zone ||= getZone({ latitude, longitude });
      return zone;
    },
    smallPicture: null,
    fullPicture: null,
    isGood: false,
    isGoodAtNight: false,
    source: SOURCE,
  };
}

const joinName = (city, country) => [city, country].filter((name) => name).join(", ");

// "Starnberg › South-east: Starnberger See" and "Zagreb: Zoo" begin with the town, and that is the name already.
function readSpot(title, city) {
  const rest = title.startsWith(city) ? title.slice(city.length) : title;
  return rest.replace(/^\s*[›:]\s*/, "") || title;
}

// service: the address of the Worker, or "". getStorage: gives the localStorage, and may throw.
export function createWindy({ service, getZone, getStorage }) {
  // By address, all webcams that somebody saw or saved.
  const known = new Map();
  // The addresses that Windy does not have any more. A saved one keeps its row, in case it comes back.
  const gone = new Set();
  // By path: { atMs, answer } of the last minutes.
  const kept = new Map();

  // Gives null when Windy does not have it any more, and throws when nothing answers.
  async function load(path) {
    const response = await fetch(service + path, { signal: AbortSignal.timeout(ANSWER_MS) });
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`${path} answered ${response.status}`);
    }
    return response.json();
  }

  const isKept = (path) => Date.now() - (kept.get(path)?.atMs ?? -Infinity) < KEEP_MS;

  function ask(path) {
    if (!isKept(path)) {
      const answer = load(path);
      kept.set(path, { atMs: Date.now(), answer });
      // Who comes back asks it again.
      answer.catch(() => kept.delete(path));
    }
    return kept.get(path).answer;
  }

  function add(details) {
    const address = START + details.id;
    if (!known.has(address)) {
      known.set(address, toWebcam(details, getZone));
    }
    return known.get(address);
  }

  const isRow = (row) =>
    Array.isArray(row) && isWindyAddress(START + row[0]) && [row[2], row[3]].every(Number.isFinite);

  function readRows() {
    try {
      const saved = JSON.parse(getStorage().getItem(SAVED_KEY));
      return Array.isArray(saved) ? saved.filter(isRow) : [];
    } catch {
      return [];
    }
  }

  // Another tab may have saved some that this one never saw.
  function readSaved() {
    for (const [id, name, latitude, longitude] of readRows()) {
      if (!gone.has(START + id)) {
        add({ id, name: String(name), spot: "", latitude, longitude });
      }
    }
  }

  readSaved();

  return {
    isOn: service !== "",
    find: (address) => known.get(address) ?? null,

    // The webcams of one box, by its path (boxes.js).
    async askBox(path) {
      const rows = (await ask(path)) ?? [];
      return rows.map(([id, title, city, country, latitude, longitude]) =>
        add({
          id,
          name: joinName(city, country),
          spot: readSpot(title, city),
          latitude,
          longitude,
        }),
      );
    },
    isKept,

    // Asks for one webcam: { camera, player }, or null when it is gone. A saved one gets the words about its view now.
    async askWebcam(address) {
      const answer = await ask(`/webcams/${address.slice(START.length)}`);
      if (answer === null) {
        known.delete(address);
        gone.add(address);
        return null;
      }
      gone.delete(address);
      const { id, title, city, country, latitude, longitude, player } = answer;
      const camera = add({ id, name: joinName(city, country), latitude, longitude });
      camera.spot = readSpot(title, city);
      return { camera, player };
    },

    readSaved,

    // Of the saved ones only the number, the name and the place are kept.
    keep(addresses) {
      const rowsBefore = new Map(readRows().map((row) => [START + row[0], row]));
      const toRow = ({ windy, name, latitude, longitude }) => [windy, name, latitude, longitude];
      const rows = addresses
        .map((address) =>
          known.has(address) ? toRow(known.get(address)) : rowsBefore.get(address),
        )
        .filter((row) => row !== undefined);
      try {
        getStorage().setItem(SAVED_KEY, JSON.stringify(rows));
      } catch {
        // The browser keeps nothing. They live until the page closes.
      }
    },
  };
}
