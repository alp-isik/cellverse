// The places with a live film, from YouTube or from an open stream. A film has the same parts as a camera (../cameras/cameras.js), so the dots, the search,
// random and the tour take it like one. It has no pictures, but one of these:
//   youtube: the id of its stream there.
//   stream: the address of an open stream (HLS). Its owner lets others show it, and lets a page on another domain load it.
// Left out: the space station (1NnJYU17ulc). It has no fixed place on the globe.
const WATCH = "https://www.youtube.com/watch?v=";
export const YOUTUBE_TERMS = "https://www.youtube.com/t/terms";

const NO_PICTURES = { smallPicture: null, fullPicture: null };

// by: who sends the film.
const toYoutubeFilm = ({ by, youtube, ...film }) => ({
  ...film,
  ...NO_PICTURES,
  youtube,
  isGood: true,
  source: { name: by, link: WATCH + youtube, license: "YouTube", licenseLink: YOUTUBE_TERMS },
});

const YOUTUBE_FILMS = [
  {
    id: "live-kilauea",
    before: "at",
    name: "Kilauea",
    spot: "The crater of the volcano, Hawaii",
    latitude: 19.41,
    longitude: -155.29,
    zone: "Pacific/Honolulu",
    youtube: "HggWKlZv9yk",
    by: "USGS",
    isGoodAtNight: true,
  },
  {
    // It sends from 7:00 to 19:00 there.
    id: "live-monterey",
    name: "Monterey",
    spot: "Jellyfish in the aquarium, California",
    latitude: 36.62,
    longitude: -121.9,
    zone: "America/Los_Angeles",
    youtube: "eQ_foBERmzA",
    by: "Monterey Bay Aquarium",
    isGoodAtNight: false,
  },
  {
    id: "live-long-beach",
    name: "Long Beach",
    spot: "A coral reef in the aquarium, California",
    latitude: 33.76,
    longitude: -118.2,
    zone: "America/Los_Angeles",
    youtube: "DHUnz4dyb54",
    by: "Explore Live Nature Cams",
    isGoodAtNight: true,
  },
  {
    id: "live-santiaguito",
    before: "at",
    name: "Santiaguito",
    spot: "The volcano at Santa María, Guatemala",
    latitude: 14.74,
    longitude: -91.57,
    zone: "America/Guatemala",
    youtube: "NNcvSsw9xbM",
    by: "afarTV",
    isGoodAtNight: false,
  },
  {
    id: "live-copacabana",
    before: "at",
    name: "Copacabana",
    spot: "The beach of Rio de Janeiro, Brazil",
    latitude: -22.99,
    longitude: -43.19,
    zone: "America/Sao_Paulo",
    youtube: "1wHvXwpc1Kk",
    by: "Homes in Rio",
    isGoodAtNight: true,
  },
  {
    id: "live-ilulissat",
    name: "Ilulissat",
    spot: "The icebergs of Disko Bay, Greenland",
    latitude: 69.22,
    longitude: -51.1,
    zone: "America/Nuuk",
    youtube: "VVa_nZtUofE",
    by: "afarTV",
    isGoodAtNight: false,
  },
  {
    id: "live-tromso",
    name: "Tromsø",
    spot: "The harbor, Norway",
    latitude: 69.65,
    longitude: 18.96,
    zone: "Europe/Oslo",
    youtube: "3y7_fkAzzps",
    by: "Vervet Tromsø",
    isGoodAtNight: true,
  },
  {
    id: "live-kilpisjarvi",
    name: "Kilpisjärvi",
    spot: "The northern sky, Finland",
    latitude: 69.05,
    longitude: 20.79,
    zone: "Europe/Helsinki",
    youtube: "ccTVAhJU5lg",
    by: "Starlapland",
    isGoodAtNight: true,
  },
  {
    id: "live-venice",
    name: "Venice",
    spot: "The water by St. Mark's Square, Italy",
    latitude: 45.43,
    longitude: 12.34,
    zone: "Europe/Rome",
    youtube: "7-XBRpKSv4Q",
    by: "I Love You Venice",
    isGoodAtNight: true,
  },
  {
    id: "live-etosha",
    name: "Etosha",
    spot: "The waterhole of Okaukuejo, Namibia",
    latitude: -19.18,
    longitude: 15.92,
    zone: "Africa/Windhoek",
    youtube: "AeMUdOPFcXI",
    by: "NamibiaCam",
    isGoodAtNight: true,
  },
  {
    id: "live-namib",
    before: "in the",
    name: "Namib Desert",
    spot: "A waterhole, Namibia",
    latitude: -24.75,
    longitude: 15.9,
    zone: "Africa/Windhoek",
    youtube: "ydYDqZQpim8",
    by: "NamibiaCam",
    isGoodAtNight: true,
  },
  {
    id: "live-everest",
    before: "at",
    name: "Mount Everest",
    spot: "The highest mountain on Earth, Nepal",
    latitude: 27.99,
    longitude: 86.93,
    zone: "Asia/Kathmandu",
    youtube: "qpI4A3nlfhQ",
    by: "afarTV",
    isGoodAtNight: false,
  },
  {
    id: "live-sydney",
    name: "Sydney",
    spot: "The harbor, Australia",
    latitude: -33.85,
    longitude: 151.21,
    zone: "Australia/Sydney",
    youtube: "5uZa3-RMFos",
    by: "WebcamSydney",
    isGoodAtNight: true,
  },
].map(toYoutubeFilm);

const OPEN_FILMS = [
  {
    // The lamps are on for 14 minutes every 3 hours, and all day on the 1st to the 3rd, the 10th and the 20th of a month. Between
    // that the stream is black, so random and the tour pass it by.
    id: "live-axial",
    before: "at",
    name: "Axial Seamount",
    spot: "A hot spring 1,500 m under the Pacific, off Oregon",
    latitude: 45.93,
    longitude: -130.01,
    zone: "America/Los_Angeles",
    stream: "https://stream.ocean.washington.edu/camhdLive/camhdWSE/playlist.m3u8",
    isGood: false,
    isGoodAtNight: true,
    source: {
      name: "NSF Ocean Observatories Initiative, WHOI",
      link: "https://oceanobservatories.org/streaming-underwater-video/",
      license: "free to use with credit",
      licenseLink: "https://oceanobservatories.org/how-to-use-acknowledge-and-cite-data/",
    },
  },
].map((film) => ({ ...film, ...NO_PICTURES }));

export const FILMS = [...YOUTUBE_FILMS, ...OPEN_FILMS];

export const isFromYoutube = (camera) => camera.youtube !== undefined;
export const isFilm = (camera) => isFromYoutube(camera) || camera.stream !== undefined;
