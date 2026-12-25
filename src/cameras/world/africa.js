// Cameras: the mainland of Africa, and the islands by its coast.
import { SPANISH_WEATHER, PHENOCAM, getPhenoCamPictures } from "./sources.js";

export const CAMERAS_OF_AFRICA = [
  {
    id: "teide",
    before: "at",
    name: "Teide",
    spot: "The volcano of Tenerife, above the clouds, Canary Islands",
    latitude: 28.309,
    longitude: -16.499,
    zone: "Atlantic/Canary",
    smallPicture: null,
    fullPicture: "https://izana.aemet.es/wp-content/rtime/camaras/orotava.jpg",
    isImageOnly: true,
    source: SPANISH_WEATHER,
    // No crop: the terms want the date in the picture to stay.
    focus: 0.3,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "ileret",
    name: "Ileret",
    spot: "The dry land by Lake Turkana, Kenya",
    latitude: 4.2888,
    longitude: 36.2611,
    zone: "Africa/Nairobi",
    ...getPhenoCamPictures("ileret"),
    source: PHENOCAM,
    crop: { top: 3.3 },
    focus: 0.3,
    isGood: true,
    isGoodAtNight: false,
  },
];
