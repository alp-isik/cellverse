// Answers for the open services, saved once, so pictures and tests ask nobody. It runs in the page before the app.
// The address can hold: ?at=2026-12-25T12:00Z for another moment, ?line=fast or ?line=slow for a normal line and a slow phone line, ?broken=pictures (or
// weather, or clouds) for a service that is down, and ?dots=ff7f9f for another color of the camera dots.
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
  // This camera is down, so the service answers a grey card, without a time: #espoo-lommila-2.
  const CAMERA_WITHOUT_PICTURE = "C0162302";
  const LATENCY_MS = { fast: 60, slow: 560 };
  const BYTES_PER_MS = { fast: 2500, slow: 200 };
  const PICTURE_AGE_MS = 4 * 60 * 1000;

  if (wanted.has("dots")) {
    document.documentElement.style.setProperty("--camera-dot", `#${wanted.get("dots")}`);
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
      const [row, column] = pathname.match(/(\d)\/(\d)\.jpg$/).slice(1);
      return { file: `nasa/${row}-${column}.jpg`, part: "clouds" };
    }
    if (hostname === "weathercam.digitraffic.fi") {
      const view = pathname.slice(1, -4);
      const isSaved = [...CAMERAS, SMALL_CAMERA, CAMERA_WITHOUT_PICTURE].includes(view);
      const name = isSaved ? view : CAMERAS[Number(view.slice(1)) % CAMERAS.length];
      const size = searchParams.has("thumbnail") ? "-small" : "";
      return { file: `cameras/${name}${size}.jpg`, part: "pictures" };
    }
    if (hostname === "api.open-meteo.com") {
      const degrees = Math.round(30 - Math.abs(Number(searchParams.get("latitude"))) * 0.55);
      return { file: "weather.json", part: "weather", degrees };
    }
    return null;
  }

  const realFetch = window.fetch;
  window.fetch = async (address, options) => {
    const url = new URL(address.url ?? address, location.href);
    const line = wanted.get("line");
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    if (url.origin === location.origin) {
      return realFetch(address, options);
    }
    const answer = findAnswer(url);
    if (answer === null || wanted.get("broken") === answer.part) {
      throw new TypeError(`${url.hostname} is blocked here`);
    }
    const file = await (await realFetch(`/tests/saved/${answer.file}`)).blob();
    if (line !== null) {
      await wait(LATENCY_MS[line] + file.size / BYTES_PER_MS[line]);
    }
    if (answer.degrees !== undefined) {
      const weather = JSON.parse(await file.text());
      weather.current.temperature_2m = answer.degrees;
      return Response.json(weather);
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
