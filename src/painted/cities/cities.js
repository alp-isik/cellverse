// The cities that have paintings of their own, and which one shows when. A new city is one more entry here: its outline on
// the map, and its views (view.js has the name of each), the best one for a moment first. A view with no shows is for all the rest. Its place on the map also goes into place/start-city.js.

import { akerbrygge } from "../views/akerbrygge/view.js";
import { akerselva } from "../views/akerselva/view.js";
import { bjorvika } from "../views/bjorvika/view.js";
import { bluespoint } from "../views/bluespoint/view.js";
import { camoens } from "../views/camoens/view.js";
import { centralpark } from "../views/centralpark/view.js";
import { damstredet } from "../views/damstredet/view.js";
import { dyna } from "../views/dyna/view.js";
import { ekeberg } from "../views/ekeberg/view.js";
import { goldenhorn } from "../views/goldenhorn/view.js";
import { holmenkollen } from "../views/holmenkollen/view.js";
import { karljohan } from "../views/karljohan/view.js";
import { primrose } from "../views/primrose/view.js";
import { sognsvann } from "../views/sognsvann/view.js";
import { thames } from "../views/thames/view.js";
import { zojoji } from "../views/zojoji/view.js";
import { isInArea } from "./area.js";

export const CITIES = [
  {
    // The municipality with its wooded hills and its islands, but not Bærum, Lillestrøm, Lørenskog, Kolbotn or Nesodden.
    name: "Oslo",
    area: [
      ...[
        [10.64, 59.905],
        [10.637, 59.922],
        [10.628, 59.94],
        [10.622, 59.958],
        [10.58, 59.975],
        [10.54, 60.01],
      ],
      ...[
        [10.5, 60.05],
        [10.5, 60.1],
        [10.57, 60.132],
        [10.68, 60.132],
        [10.78, 60.1],
        [10.81, 60.04],
      ],
      ...[
        [10.84, 59.99],
        [10.9, 59.978],
        [10.945, 59.964],
        [10.945, 59.94],
        [10.92, 59.915],
        [10.925, 59.88],
      ],
      ...[
        [10.95, 59.85],
        [10.93, 59.82],
        [10.86, 59.817],
        [10.8, 59.826],
        [10.765, 59.827],
        [10.735, 59.86],
      ],
      ...[
        [10.7, 59.872],
        [10.665, 59.885],
      ],
    ],
    views: [
      {
        view: ekeberg,
        shows: [{ light: ["morning", "day"], weather: ["clear", "cloudy"] }],
      },
      // The jump and the wood look best in the snow.
      {
        view: holmenkollen,
        shows: [{ light: ["morning", "day"], weather: ["snow"] }],
      },
      {
        // The lake in the mist of the morning.
        view: sognsvann,
        shows: [{ light: ["morning"], weather: ["fog"] }],
      },
      {
        // The lighthouse has its best time in a storm.
        view: dyna,
        shows: [{ light: ["morning", "day", "evening", "night"], weather: ["storm", "hail"] }],
      },
      {
        // Rain fills the river.
        view: akerselva,
        shows: [{ light: ["morning", "day"], weather: ["rain"] }],
      },
      {
        view: bjorvika,
        shows: [{ light: ["morning", "day"], weather: ["overcast", "fog"] }],
      },
      // The dark street in snow, fog and under a grey sky: the lamps and the shop windows light it.
      {
        view: karljohan,
        shows: [{ light: ["evening", "night"], weather: ["snow", "overcast", "fog"] }],
      },
      // The lamps and the smoke over the roofs on a dry evening.
      {
        view: damstredet,
        shows: [{ light: ["evening"], weather: ["clear", "cloudy"] }],
      },
      // The night and a rainy evening, when the lamps light the planks.
      { view: akerbrygge },
    ],
  },
  {
    // Greater London, with Barnet, Croydon and Heathrow, but not Watford, Dartford or Epsom.
    name: "London",
    area: [
      ...[
        [-0.51, 51.47],
        [-0.49, 51.53],
        [-0.5, 51.61],
        [-0.4, 51.615],
        [-0.32, 51.638],
        [-0.25, 51.656],
      ],
      ...[
        [-0.2, 51.67],
        [-0.1, 51.692],
        [-0.012, 51.68],
        [0.02, 51.635],
        [0.07, 51.605],
        [0.14, 51.62],
      ],
      ...[
        [0.22, 51.632],
        [0.265, 51.6],
        [0.33, 51.54],
        [0.25, 51.5],
        [0.215, 51.48],
        [0.17, 51.45],
      ],
      ...[
        [0.15, 51.41],
        [0.15, 51.35],
        [0.09, 51.3],
        [0.03, 51.29],
        [-0.02, 51.335],
        [-0.06, 51.325],
      ],
      ...[
        [-0.1, 51.305],
        [-0.15, 51.3],
        [-0.17, 51.335],
        [-0.22, 51.35],
        [-0.26, 51.375],
        [-0.31, 51.33],
      ],
      ...[
        [-0.32, 51.39],
        [-0.4, 51.41],
        [-0.42, 51.435],
        [-0.46, 51.46],
      ],
    ],
    views: [
      {
        view: primrose,
        shows: [{ light: ["morning", "day"], weather: ["clear", "cloudy", "snow", "fog"] }],
      },
      // The river in the rain, under a grey sky, in the gold light of the evening and at night.
      { view: thames },
    ],
  },
  {
    // The 23 wards of Tokyo, but not Yokohama, Chiba, Saitama or Mitaka.
    name: "Tokyo",
    area: [
      ...[
        [139.61, 35.6],
        [139.565, 35.65],
        [139.59, 35.7],
        [139.565, 35.74],
        [139.6, 35.78],
        [139.66, 35.79],
      ],
      ...[
        [139.75, 35.805],
        [139.8, 35.815],
        [139.87, 35.8],
        [139.91, 35.74],
        [139.9, 35.68],
        [139.87, 35.62],
      ],
      ...[
        [139.83, 35.54],
        [139.77, 35.525],
        [139.7, 35.55],
        [139.65, 35.59],
      ],
    ],
    views: [{ view: zojoji }],
  },
  {
    // Both sides of the Bosphorus, from Küçükçekmece to Kartal, but not Gebze or Silivri.
    name: "Istanbul",
    area: [
      ...[
        [28.7, 40.95],
        [28.68, 41.05],
        [28.8, 41.14],
        [28.95, 41.2],
        [29.12, 41.2],
        [29.26, 41.08],
      ],
      ...[
        [29.32, 40.95],
        [29.24, 40.86],
        [29.05, 40.84],
        [28.95, 40.96],
      ],
    ],
    views: [{ view: goldenhorn }],
  },
  {
    // The 20 arrondissements of Paris, but not La Défense, Saint-Denis or Vincennes.
    name: "Paris",
    area: [
      ...[
        [2.224, 48.853],
        [2.255, 48.876],
        [2.28, 48.887],
        [2.32, 48.902],
        [2.395, 48.902],
        [2.413, 48.88],
      ],
      ...[
        [2.416, 48.845],
        [2.41, 48.825],
        [2.36, 48.815],
        [2.33, 48.817],
        [2.275, 48.83],
        [2.25, 48.845],
      ],
    ],
    views: [{ view: camoens }],
  },
  {
    // The 5 boroughs, but not Jersey City, Hoboken, Newark or Yonkers.
    name: "New York",
    area: [
      ...[
        [-73.918, 40.917],
        [-73.86, 40.9],
        [-73.78, 40.88],
        [-73.75, 40.8],
        [-73.7, 40.75],
        [-73.725, 40.68],
      ],
      ...[
        [-73.735, 40.59],
        [-73.95, 40.55],
        [-74.1, 40.53],
        [-74.25, 40.49],
        [-74.25, 40.54],
        [-74.2, 40.63],
      ],
      ...[
        [-74.08, 40.65],
        [-74.03, 40.685],
        [-74.022, 40.73],
        [-74.005, 40.77],
        [-73.965, 40.83],
      ],
    ],
    views: [{ view: centralpark }],
  },
  {
    // From the sea to Penrith, and from Hornsby and the northern beaches to Cronulla. Not the Blue Mountains or the Central Coast.
    name: "Sydney",
    area: [
      ...[
        [151.33, -33.58],
        [151.35, -33.7],
        [151.31, -33.83],
        [151.29, -33.9],
        [151.24, -34.02],
        [151.17, -34.1],
      ],
      ...[
        [151, -34.09],
        [150.8, -34.08],
        [150.66, -33.8],
        [150.7, -33.68],
        [150.9, -33.64],
        [151.1, -33.62],
      ],
    ],
    views: [{ view: bluespoint }],
  },
];

export function getCityAt(place) {
  return CITIES.find(({ area }) => isInArea(area, place)) ?? null;
}
