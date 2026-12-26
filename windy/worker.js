// The small server part of the webcams of Windy, a Cloudflare Worker. It adds the secret key to a question, so no browser ever sees it.
// It answers two addresses, and only for our own pages:
//   /clusters/<zoom>/<row>/<column>   the webcams of one box of the Earth: [[id, title, city, country, latitude, longitude], ...]
//   /webcams/<id>                     one webcam: { id, title, city, country, latitude, longitude, player }
// The boxes lie on a fixed grid, so many visitors share one answer. How to put it online: windy/README.md.
const WINDY = "https://api.windy.com/webcams/api/v3";
const PAGES = [
  "https://meanwhile.isik.no",
  "http://meanwhile.isik.no",
  "https://alp-isik.github.io",
];
const LOCAL_PAGE = /^http:\/\/127\.0\.0\.1(:\d+)?$/;
const PLAYERS = "https://webcams.windy.com/";
const KEEP_SECONDS = 5 * 60;
const WAIT_MS = 10 * 1000;

// The largest box that Windy allows at a zoom is half of the one before it, each way.
const LEAST_ZOOM = 4;
const MOST_ZOOM = 18;
const ROWS = 8;
const COLUMNS = 8;

const mayRead = (origin) => PAGES.includes(origin) || LOCAL_PAGE.test(origin);

// The question for Windy, or null when the address asks for anything else.
export function getQuestion(path) {
  const webcam = /^\/webcams\/(\d{1,12})$/.exec(path);
  if (webcam !== null) {
    return `/webcams/${Number(webcam[1])}?include=location,player`;
  }
  const box = /^\/clusters\/(\d{1,2})\/(\d{1,7})\/(\d{1,7})$/.exec(path);
  if (box === null) {
    return null;
  }
  const [zoom, row, column] = box.slice(1).map(Number);
  const parts = 2 ** (zoom - LEAST_ZOOM);
  const isInside =
    zoom >= LEAST_ZOOM && zoom <= MOST_ZOOM && row < ROWS * parts && column < COLUMNS * parts;
  if (!isInside) {
    return null;
  }
  const [height, width] = [180 / (ROWS * parts), 360 / (COLUMNS * parts)];
  const params = new URLSearchParams({
    northLat: (row + 1) * height - 90,
    southLat: row * height - 90,
    eastLon: (column + 1) * width - 180,
    westLon: column * width - 180,
    zoom,
    include: "location",
  });
  return `/map/clusters?${params}`;
}

// Windy writes "unknown" when it has no name of a town.
const readTown = ({ city, region }) =>
  [city, region].find((name) => name && name !== "unknown") ?? "";

const readWebcam = ({ webcamId, title, location }) => ({
  id: webcamId,
  title,
  city: readTown(location),
  country: location.country,
  latitude: location.latitude,
  longitude: location.longitude,
});

const isActive = ({ status }) => status === "active";

function readAnswer(answer) {
  if (Array.isArray(answer)) {
    return answer.filter(isActive).map((webcam) => Object.values(readWebcam(webcam)));
  }
  const player = answer.player?.day;
  const isThere = isActive(answer) && player?.startsWith(PLAYERS);
  return isThere ? { ...readWebcam(answer), player } : null;
}

const answerWith = (status, content = null, headers = {}) =>
  new Response(JSON.stringify(content), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });

async function askWindy(question, key) {
  const response = await fetch(WINDY + question, {
    headers: { "x-windy-api-key": key },
    signal: AbortSignal.timeout(WAIT_MS),
  });
  if (response.status === 429) {
    return answerWith(429, null, { "retry-after": response.headers.get("retry-after") ?? "60" });
  }
  if (response.status === 404) {
    return answerWith(404);
  }
  if (!response.ok) {
    // 401: the key is wrong.
    return answerWith(502, null, { "x-windy-status": String(response.status) });
  }
  const content = readAnswer(await response.json());
  return content === null
    ? answerWith(404)
    : answerWith(200, content, { "cache-control": `public, max-age=${KEEP_SECONDS}` });
}

async function getAnswer(request, question, key) {
  // Only a Worker has it.
  const cache = globalThis.caches?.default;
  const name = new URL(new URL(request.url).pathname, request.url).href;
  const kept = await cache?.match(name);
  if (kept !== undefined) {
    return kept;
  }
  const answer = await askWindy(question, key);
  if (answer.ok) {
    await cache?.put(name, answer.clone());
  }
  return answer;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin") ?? "";
    if (!mayRead(origin)) {
      return answerWith(403);
    }
    const question = getQuestion(new URL(request.url).pathname);
    let answer;
    if (request.method !== "GET" || question === null) {
      answer = answerWith(400);
    } else {
      // Windy is down, or slow.
      answer = await getAnswer(request, question, env.WINDY_KEY).catch(() => answerWith(502));
    }
    const headers = new Headers(answer.headers);
    headers.set("access-control-allow-origin", origin);
    headers.set("vary", "origin");
    return new Response(answer.body, { status: answer.status, headers });
  },
};
