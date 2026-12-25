// Cameras: the far north and the far south.
import { NOAA, POLAR_INSTITUTE } from "./sources.js";

export const CAMERAS_OF_THE_POLES = [
  {
    id: "ny-alesund",
    name: "Ny-Ålesund",
    spot: "Svalbard, from the Zeppelin mountain",
    latitude: 78.907,
    longitude: 11.889,
    zone: "Arctic/Longyearbyen",
    smallPicture: null,
    fullPicture:
      "https://next.api.npolar.no/dataset/9fd6dae0-863b-11e2-8036-005056ad0004/attachment/_blob?take=1&order=created:desc",
    isImageOnly: true,
    source: POLAR_INSTITUTE,
    crop: { top: 1.3 },
    focus: 0.45,
    isGood: true,
    // The lights of the village. In winter it is dark all day.
    isGoodAtNight: true,
  },
  {
    id: "south-pole",
    before: "at the",
    name: "South Pole",
    spot: "Amundsen-Scott South Pole Station, Antarctica",
    latitude: -89.99,
    longitude: -24.8,
    zone: "Antarctica/McMurdo",
    smallPicture: null,
    fullPicture: "https://gml.noaa.gov/webdata/spo/webcam/cmdlfullsize.jpg",
    source: NOAA,
    crop: { top: 3 },
    focus: 0.6,
    isGood: true,
    isGoodAtNight: false,
  },
];
