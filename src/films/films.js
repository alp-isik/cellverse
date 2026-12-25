// The places with a live film from YouTube. A film has the same parts as a camera (../cameras/cameras.js), so the dots, the search,
// random and the tour take it like one. It has no pictures, and youtube: the id of its stream.
// The plain ones, that are many more, stand in more-films.js.
// Left out: the space station (1NnJYU17ulc). It has no fixed place on the globe.
import { ASIA_AND_OCEANIA } from "./asia-and-oceania.js";
import { JAPAN } from "./japan.js";
import { TAIWAN } from "./taiwan.js";
import { NORTH_AMERICA } from "./north-america.js";
import { LATIN_AMERICA } from "./latin-america.js";
import { SOUTH_AMERICA } from "./south-america.js";
import { AFRICA } from "./africa.js";
import { MIDDLE_EAST } from "./middle-east.js";
import { EUROPE } from "./europe.js";
import { SOUTH_EUROPE } from "./south-europe.js";
import { NORDIC } from "./nordic.js";

const WATCH = "https://www.youtube.com/watch?v=";
export const YOUTUBE_TERMS = "https://www.youtube.com/t/terms";

// by: who sends the film.
export const toFilm = ({ by, youtube, ...film }) => ({
  ...film,
  youtube,
  smallPicture: null,
  fullPicture: null,
  isGood: true,
  source: { name: by, link: WATCH + youtube, license: "YouTube", licenseLink: YOUTUBE_TERMS },
});

export const FILMS = [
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
    latitude: -24.07,
    longitude: 15.89,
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
  ...ASIA_AND_OCEANIA,
  ...JAPAN,
  ...TAIWAN,
  ...NORTH_AMERICA,
  ...LATIN_AMERICA,
  ...SOUTH_AMERICA,
  ...AFRICA,
  ...MIDDLE_EAST,
  ...EUROPE,
  ...SOUTH_EUROPE,
  ...NORDIC,
].map(toFilm);

export const isFilm = (camera) => camera.youtube !== undefined;
