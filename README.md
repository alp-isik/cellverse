# Postcard Earth

[![Tests](https://github.com/alp-isik/postcard-earth/actions/workflows/test.yml/badge.svg)](https://github.com/alp-isik/postcard-earth/actions/workflows/test.yml)

A quiet window to a real place, as it is right now: painted views of real cities, with their true time, light, weather and season.

**Live:** [alp-isik.github.io/postcard-earth](https://alp-isik.github.io/postcard-earth/)

![Oslo from Aker Brygge, Ekeberg and Bjørvika, by day, at night and in the snow](media/oslo.jpg)

## What it does

- **The real world, right now.** The picture follows the time, the sun, the moon and the live weather of your place, or of any city you search.
- **Every place looks like itself.** Oslo, London, Tokyo, Istanbul, Paris, New York and Sydney have paintings of their real places. Everywhere else, the land and the climate pick one of 14 landscapes, or the real sky over a dark horizon.
- **One painting lives through the whole year.** Leaves turn and fall, snow lies as deep as it really does, rice ripens, and the sea freezes only where it really freezes.
- **The whole Earth.** A painted globe with day and night, the snow of the month and the city lights. Click a painted city to fly down into it.

![Six painted places in the light of different hours](media/places.jpg)

More: [what it shows](docs/features.md), [the menu and the keys](docs/usage.md), [how it grew](devlog/README.md), [what comes next](PLAN.md).

## How it's built

Plain JavaScript, WebGL 2 and canvas, with Vite. No framework. Python tools for the data and the art. Vitest, Playwright, ESLint, Prettier and Ruff.

- **The light is worked out for each pixel.** Masks say what each pixel of a painting is and how far away it lies. The graphics card gives it the light of the hour, the snow, the wind and the mist, for about 1 ms a frame. [How a view is made](docs/painted-views.md).
- **The land and the climate are built once, offline,** from public maps and 10 years of ERA5 data, into small files next to the page. [Why ERA5](tools/climate/README.md).
- **Pixel-exact screenshot tests.** The clock is frozen, and 2 runs are compared byte for byte, so a refactor proves that it keeps the look.
- **CI** runs the linters, the unit tests, the tests in a real Chrome, the build and a package audit. A failing unit test does not go live.

## Run it

You need [Node.js](https://nodejs.org/) 22 (22.12 or newer), 24 or newer.

```bash
git clone https://github.com/alp-isik/postcard-earth.git
cd postcard-earth
npm install
npm start
```

`npm test` runs the unit tests, and `npm run test:ui` the tests in Google Chrome.

## Your location

The page asks for it only after a click on "Go to my location". It goes, rounded, to 3 services: for the weather, the name of the place and the water near you. [The details](docs/features.md#your-location-and-your-data).

## Credits

- Weather and city search: [Open-Meteo](https://open-meteo.com/), with the cities of [GeoNames](https://www.geonames.org/) (both [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Climate: contains modified Copernicus Climate Change Service information, [ERA5 monthly means](https://doi.org/10.24381/cds.f17050d7) (Hersbach et al. 2023, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Place names: [BigDataCloud](https://www.bigdatacloud.com/) free reverse geocoding.
- Water: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), through the Overpass API.
- Land: [Natural Earth](https://www.naturalearthdata.com/) (public domain), [HydroLAKES](https://www.hydrosheds.org/products/hydrolakes) (Messager et al. 2016, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and [NOAA ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model) (public domain).
- Sounds: 13 recordings from [Freesound](https://freesound.org/) (CC0) by guyburns, TRP, BlueDelta, sengjinn, robbertbecker, pulswelle, vhio, Audeption, Sandermotions, alppdcjr12, keithpeter and nsmusic ([the list](tools/sound/README.md#the-recordings)).
- Font: [Jost](https://github.com/indestructible-type/Jost) by the Jost Project Authors ([SIL Open Font License 1.1](public/fonts/jost/OFL.txt)).

## License

© 2026 Alp Işık. All rights reserved. No license, on purpose: you can read the code and learn from it, but not reuse it.
