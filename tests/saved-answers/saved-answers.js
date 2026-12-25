// Answers for the open services, saved once, so pictures and tests ask nobody. It runs in the page before the app.
// The address can hold: ?at=2026-12-25T12:00Z for another moment, ?line=fast or ?line=slow for a normal line and a slow phone line, ?broken=pictures (or
// weather, or clouds, or deep for Sentinel-2) for a service that is down, and ?dots=ff7f9f for another color of the camera dots.
{
  const wanted = new URLSearchParams(location.search);
  const CAMERAS = [
    "C1452601",
    "C0651008",
    "C1454405",
    "C0167400",
    "C0951208",
    "C1453507",
    "C1250907",
    "C0352307",
  ];
  // A picture of only 720 pixels: #loviisa-lansi.
  const SMALL_CAMERA = "C0162801";
  // This camera is down, so the service answers a grey card, without a time: #espoo-finnoo.
  const CAMERA_WITHOUT_PICTURE = "C0167101";
  // The other hosts with a camera, and its saved file.
  const FILE_BY_HOST = {
    "next.api.npolar.no": "ny-alesund",
    "media.turismefgc.cat": "vall-de-nuria",
    "www.eso.org": "paranal",
    "images.geonet.org.nz": "raoul-island",
    "www.vegagerdin.is": "reynisfjall",
    "phenocam.nau.edu": "vermilion-cliffs",
    "izana.aemet.es": "teide",
    "camera.mics.kaiho.mlit.go.jp": "raoul-island",
    "gml.noaa.gov": "south-pole",
    "www.nps.gov": "vermilion-cliffs",
    "app.projecte4estacions.com": "vall-de-nuria",
    "www.ctio.noirlab.edu": "paranal",
    "www.meteogalicia.gal": "teide",
    "meteo.arso.gov.si": "vall-de-nuria",
    "www.foto-webcam.eu": "warnemunde",
    "dadesobertes.fgc.cat": "vall-de-nuria",
  };
  // A volcano without a saved picture shows Redoubt.
  const VOLCANOES = ["kilauea-v1-cam", "kilauea-kw-cam", "shishaldin_brpk", "redoubt", "ys-lake"];
  const LATENCY_MS = { fast: 60, slow: 560 };
  const BYTES_PER_MS = { fast: 2500, slow: 200 };
  const PICTURE_AGE_MS = 4 * 60 * 1000;

  if (wanted.has("dots")) {
    document.documentElement.style.setProperty("--camera-dot", `#${wanted.get("dots")}`);
  }

  // The Earth asks for fewer pixels on a slow line.
  if (wanted.get("line") === "slow") {
    Object.defineProperty(navigator, "connection", { value: { effectiveType: "3g" } });
  }

  if (wanted.has("at")) {
    const RealDate = Date;
    const shift = RealDate.parse(wanted.get("at")) - RealDate.now();
    window.Date = class extends RealDate {
      constructor(...values) {
        super(...(values.length === 0 ? [RealDate.now() + shift] : values));
      }
      static now() {
        return RealDate.now() + shift;
      }
    };
  }

  // Which file answers an address, and with which part of ?broken= it goes down.
  function findAnswer({ hostname, pathname, searchParams }) {
    if (hostname === "gibs.earthdata.nasa.gov") {
      const [row, column] = pathname.match(/(\d+)\/(\d+)\.jpg$/).slice(1);
      return { file: `nasa/${row}-${column}.jpg`, part: "clouds" };
    }
    if (hostname === "tiles.maps.eox.at") {
      // The west and the north of the picture, in meters, and its width: with them the level, the row and the column.
      const [west, south, east, north] = searchParams.get("bbox").split(",").map(Number);
      const HALF_WORLD = 20037508.342789;
      const side = east - west;
      const zoom = Math.round(Math.log2((2 * HALF_WORLD) / side));
      const row = Math.round((HALF_WORLD - north) / (north - south));
      const column = Math.round((west + HALF_WORLD) / side);
      return { file: `deep/${zoom}-${row}-${column}.jpg`, part: "deep" };
    }
    if (hostname === "weathercam.digitraffic.fi") {
      const view = pathname.slice(1, -4);
      const isSaved = [...CAMERAS, SMALL_CAMERA, CAMERA_WITHOUT_PICTURE].includes(view);
      const name = isSaved ? view : CAMERAS[Number(view.slice(1)) % CAMERAS.length];
      const size = searchParams.has("thumbnail") ? "-small" : "";
      return { file: `cameras/${name}${size}.jpg`, part: "pictures" };
    }
    if (hostname === "volcview.wr.usgs.gov") {
      const [camera, picture] = pathname.split("/").slice(-2);
      const size = picture === "current-medium.jpg" ? "-small" : "";
      const name = VOLCANOES.includes(camera) ? camera : "redoubt";
      return { file: `cameras/${name}${size}.jpg`, part: "pictures" };
    }
    if (hostname === "usgs-nims-images.s3.amazonaws.com") {
      const size = pathname.startsWith("/thumbnail/") ? "-small" : "";
      return { file: `cameras/lees-ferry${size}.jpg`, part: "pictures" };
    }
    if (hostname === "opendata.dwd.de") {
      const size = pathname.endsWith("_400.jpg") ? "-small" : "";
      return { file: `cameras/warnemunde${size}.jpg`, part: "pictures" };
    }
    if (hostname === "www.data.jma.go.jp") {
      const file = pathname.endsWith(".jpg") ? "fuji.jpg" : "japan-page.html";
      return { file: `cameras/${file}`, part: "pictures" };
    }
    if (hostname in FILE_BY_HOST) {
      return { file: `cameras/${FILE_BY_HOST[hostname]}.jpg`, part: "pictures" };
    }
    if (hostname === "api.open-meteo.com") {
      const latitudes = searchParams.get("latitude").split(",").map(Number);
      const degrees = latitudes.map((latitude) => Math.round(30 - Math.abs(latitude) * 0.55));
      return { file: "weather.json", part: "weather", degrees };
    }
    return null;
  }

  // An image that asks another host gets the saved file too. The first time it takes as long as the line, after that the browser has it.
  const loaded = new Set();
  const realSource = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  Object.defineProperty(HTMLImageElement.prototype, "src", {
    ...realSource,
    async set(address) {
      const url = new URL(address, location.href);
      if (url.origin === location.origin || ["blob:", "data:"].includes(url.protocol)) {
        realSource.set.call(this, address);
        return;
      }
      const answer = findAnswer(url);
      if (answer === null || wanted.get("broken") === answer.part) {
        realSource.set.call(this, "data:,");
        return;
      }
      const file = `/tests/saved-answers/${answer.file}`;
      const line = wanted.get("line");
      if (line !== null && !loaded.has(url.href)) {
        const { size } = await (await realFetch(file)).blob();
        await wait(LATENCY_MS[line] + size / BYTES_PER_MS[line]);
      }
      loaded.add(url.href);
      realSource.set.call(this, file);
    },
  });

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const realFetch = window.fetch;
  window.fetch = async (address, options) => {
    const url = new URL(address.url ?? address, location.href);
    const line = wanted.get("line");
    if (url.origin === location.origin) {
      return realFetch(address, options);
    }
    const answer = findAnswer(url);
    if (answer === null || wanted.get("broken") === answer.part) {
      throw new TypeError(`${url.hostname} is blocked here`);
    }
    const saved = await realFetch(`/tests/saved-answers/${answer.file}`);
    const file = await saved.blob();
    // Only a few of the many parts of the Earth are saved. For the others the server gives its page.
    if (file.type === "text/html") {
      return new Response(null, { status: 404 });
    }
    if (line !== null) {
      await wait(LATENCY_MS[line] + file.size / BYTES_PER_MS[line]);
    }
    if (answer.degrees !== undefined) {
      const weather = JSON.parse(await file.text());
      const all = answer.degrees.map((degrees) => ({
        ...weather,
        current: { ...weather.current, temperature_2m: degrees },
      }));
      return Response.json(all.length === 1 ? all[0] : all);
    }
    if (answer.file.includes(CAMERA_WITHOUT_PICTURE)) {
      return new Response(file);
    }
    const age = wanted.get("broken") === "old" ? 5 * 60 * 60 * 1000 : PICTURE_AGE_MS;
    return new Response(file, {
      headers: { "last-modified": new Date(Date.now() - age).toUTCString() },
    });
  };
}
