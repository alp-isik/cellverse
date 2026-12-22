// The cities that have paintings of their own, and which one shows when. A new city is one more entry here: its outline on
// the map, and its views, the best one for a moment first. A view with no shows is for all the rest.

import { primrose } from "../views/primrose/view.js";
import { thames } from "../views/thames/view.js";
import { isInArea } from "./area.js";

export const CITIES = [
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
        shows: [
          { light: ["morning", "day"], weather: ["clear", "cloudy", "snow"] },
          // Mist lies between the trees of the park, and the towers stand over it.
          { light: ["morning"], weather: ["fog"] },
        ],
      },
      // The river in the rain, in fog, under a grey sky, in the gold light of the evening and at night.
      { view: thames },
    ],
  },
];

export function getCityAt(place) {
  return CITIES.find(({ area }) => isInArea(area, place)) ?? null;
}
