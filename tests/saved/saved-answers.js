// Answers for the open services, saved once, so pictures and tests ask nobody. It runs in the page before the app.
// The address can hold: ?at=2026-12-25T12:00Z for another moment, ?line=slow for a phone on a slow line, and
// ?broken=pictures (or weather, or clouds) for a service that is down.
{
  const wanted = new URLSearchParams(location.search);
  const CAMERAS = ["C1452601", "C0651008", "C1454405", "C0167400", "C0951208", "C1453507"];
  const LATENCY_MS = { slow: 560 };
  const BYTES_PER_MS = { slow: 200 };
  const PICTURE_AGE_MS = 4 * 60 * 1000;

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
      const name = CAMERAS.includes(view) ? view : CAMERAS[Number(view.slice(1)) % CAMERAS.length];
      const size = searchParams.has("thumbnail") ? "-small" : "";
      return { file: `cameras/${name}${size}.jpg`, part: "pictures" };
    }
    if (hostname === "api.open-meteo.com") {
      return { file: "weather.json", part: "weather" };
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
    const age = wanted.get("broken") === "old" ? 5 * 60 * 60 * 1000 : PICTURE_AGE_MS;
    return new Response(file, {
      headers: { "last-modified": new Date(Date.now() - age).toUTCString() },
    });
  };
}
