// Cameras: the Pyrenees of Catalonia, from the wide pictures of its railway company. Three more stand in ./europe.js.
import { CATALAN_RAILWAYS } from "./sources.js";

// The address of a file stays the same, and its picture is new every few minutes.
const PICTURES =
  "https://dadesobertes.fgc.cat/api/explore/v2.1/catalog/datasets/webcams-actives-tim/files";

const VIEWS = [
  {
    id: "boi-taull-cap-de-vaques",
    before: "at",
    name: "Boí Taüll",
    spot: "The snow peaks from Cap de Vaques, 2,300 meters, Catalonia",
    latitude: 42.4729,
    longitude: 0.8608,
    file: "ad8b20196afabc1b8299f4b238213e16",
    focus: 0.6,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "port-aine",
    name: "Port Ainé",
    spot: "The chain of the Pyrenees from 2,300 meters, Catalonia",
    latitude: 42.4152,
    longitude: 1.2067,
    file: "d7b488702dbc3bbebeab0b25955eff44",
    focus: 0.5,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "espot",
    name: "Espot",
    spot: "The Pyrenees from Cap de la Pala, 2,400 meters, Catalonia",
    latitude: 42.5427,
    longitude: 1.069,
    file: "1c37da183e3c7049e1b7da5ed2ca0e87",
    focus: 0.6,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "niu-de-l-aliga",
    before: "at",
    name: "Niu de l'Àliga",
    spot: "The mountain top of Tosa d’Alp, 2,537 meters, Catalonia",
    latitude: 42.3208,
    longitude: 1.8925,
    file: "3ae4179c7b9b5749b3affbace555e19a",
    focus: 0.4,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "vallter",
    before: "at",
    name: "Vallter",
    spot: "The eastern Pyrenees from 2,535 meters, Catalonia",
    latitude: 42.43,
    longitude: 2.26,
    file: "ba2a6bc97f5497572e017a3deca2188c",
    focus: 0.3,
    isGood: true,
    isGoodAtNight: false,
  },
  {
    id: "montsec",
    before: "at",
    name: "Montsec",
    spot: "The domes of an observatory, Catalonia",
    latitude: 42.0247,
    longitude: 0.737,
    file: "6742125dd6a8adf7f665ae3878029f6d",
    focus: 0.7,
    isGood: true,
    isGoodAtNight: false,
  },
];

export const CAMERAS_OF_CATALONIA = VIEWS.map(({ file, ...camera }) => ({
  ...camera,
  zone: "Europe/Madrid",
  smallPicture: null,
  fullPicture: `${PICTURES}/${file}`,
  // The server sends no time of the picture.
  isImageOnly: true,
  source: CATALAN_RAILWAYS,
}));
