# Meanwhile

A calm window on the entire world, like a screensaver: clean live camera views, a clock and the weather, and nothing in the way.

**Live:** [meanwhile.isik.no](https://meanwhile.isik.no/)

![The globe of Meanwhile: the Earth with its clouds, day and night, and light blue dots for the cameras](docs/globe.webp)

- The globe shows the Earth as it is now: day and night, the city lights, the snow of the month and the latest clouds.
- The sun and the moon stand where they really are, and the moon has the phase of this moment. Turn the globe to find them, or press **The sun** or **The moon** in **About**.
- Each light blue dot is a live camera, and more dots show as you come closer. Click it, or anywhere near it. They stand at volcanoes in Hawaii, Alaska, Japan and New Zealand, by the red cliffs of Arizona, on the rivers and in the national parks of the United States, at the telescopes of Chile, above the clouds of Tenerife, in the Alps and the Pyrenees, on Svalbard, at the South Pole, and by the lakes, islands and fells of Finland. More follow.
- From near, small quiet dots show the road cameras too: of Norway, Finland, Iceland, British Columbia, Iowa, Austin and California. A search for a town with no other camera opens the nearest one. Random and the tour never go there.
- Drag the globe or throw it, and zoom with the wheel or two fingers. It stays sharp down to about 190 km over the ground.
- The search (the `/` key works everywhere) finds every country and 65,000 places. A place without a camera shows its clock and its weather.
- The filter at the top right (or the `V` key) shows all, only the cameras, or only the live videos, such as the lava of Kilauea, the harbor of Sydney and a waterhole in the Namib. The films come from YouTube, and nothing loads from there before you say yes.
- **Random camera** and **Play tour** go to the best views. No sound, no film and no jump starts by itself.
- The star at the top right of a camera saves it, only in your browser. On the globe the same star has the number of saved ones and lists them with their picture, the time and the temperature there, and **Play these** makes a tour of them.
- After 10 quiet seconds the buttons go away, and only the picture stays, with its place and its clock. Move the mouse, and they are back.
- **About**, at the bottom right, opens beside the Earth: press a line, and the Earth turns to it. It also tells how it came to be, and who made what.
- Keyboard: the arrow keys turn, `+` and `-` zoom, Enter opens the camera in the middle, `R` a random one, `T` plays the tour, `S` saves the camera, `V` changes to live video, Escape goes back.

## How it is built

Plain JavaScript modules, [three.js](https://threejs.org/) and Vite. No framework and no server: the browser asks the open services itself. Vitest, ESLint and Prettier. [What was decided, and why](PLAN.md), and [how it came to be](devlog/README.md).

## Your data

No account, no cookie of ours, no counting of visitors. What you save stays in your browser. YouTube gets data only after a yes. **About** in the app says the rest.

## Run it

```bash
npm install
npm run dev
```

`npm run dev:saved` shows the same app with saved answers and blocks every other host. Use it to work on the look, and for pictures: `?at=2026-12-25T21:30Z` shows another moment, `?line=slow` (or `fast`) the wait of a real line, `?broken=pictures` (or `weather`, `clouds`, `deep`, `old`) a service that is down, and `?dots=ff7f9f` another color of the dots.

In both, `?view=night` or `?view=62,26,1.9` (latitude, longitude, distance) opens another side of the Earth, and `#rovaniemi-napapiiri` a camera.

## Where it all comes from

| What                                                                                       | From                                                                                                                                                 | License                                                                                            |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| The Earth by day, the city lights, the clouds of yesterday                                 | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/), part of NASA's Earth Science Data and Information System (ESDIS)                            | free to use, with credit                                                                           |
| The finest land, from very near                                                            | [EOxCloudless](https://cloudless.eox.at) 2016 by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2016                               | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                          |
| The face of the moon, its colors and its hills                                             | [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), NASA's Scientific Visualization Studio                                                               | [free to use, with credit](https://www.nasa.gov/nasa-brand-center/images-and-media/)               |
| The snow of each month                                                                     | monthly weather of ERA5 (Copernicus Climate Change Service), coasts of [Natural Earth](https://www.naturalearthdata.com/)                            | CC BY 4.0, public domain                                                                           |
| The pictures of the road cameras of Finland                                                | [Fintraffic / digitraffic.fi](https://www.digitraffic.fi/en/)                                                                                        | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                          |
| The pictures of the road cameras of Norway                                                 | [The Norwegian Public Roads Administration](https://www.vegvesen.no/en/)                                                                             | [NLOD 2.0](https://data.norge.no/nlod/en/2.0)                                                      |
| The pictures of the road cameras of British Columbia, and 6 views of its lakes and ferries | [DriveBC](https://www.drivebc.ca/), Province of British Columbia. Contains information licensed under the Open Government Licence – British Columbia | [OGL - British Columbia](https://www2.gov.bc.ca/gov/content?id=A519A56BC2BF44E4A008B33FCF527F61)   |
| The pictures of the road cameras of Iowa                                                   | [Iowa Department of Transportation](https://www.arcgis.com/home/item.html?id=c4063f200a7b4da5826e2ac86c677cf5)                                       | [CC0](https://creativecommons.org/publicdomain/zero/1.0/)                                          |
| The pictures of the road cameras of Austin, Texas                                          | [City of Austin, Texas](https://data.austintexas.gov/d/b4k4-adkb)                                                                                    | [public domain](https://data.austintexas.gov/stories/s/ranj-cccq)                                  |
| Kilauea, Mauna Loa and Yellowstone                                                         | [U.S. Geological Survey](https://www.usgs.gov/)                                                                                                      | [public domain](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) |
| The volcanoes of the Cascade Range, and rivers, lakes and beaches of the United States     | [U.S. Geological Survey](https://www.usgs.gov/), volcano cameras and [HIVIS](https://apps.usgs.gov/hivis/)                                           | [public domain](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) |
| National parks of the United States                                                        | [National Park Service](https://www.nps.gov/). No protection is claimed in original U.S. Government works.                                           | [public domain](https://home.nps.gov/aboutus/disclaimer.htm)                                       |
| Volcanoes of Alaska                                                                        | [Alaska Volcano Observatory](https://avo.alaska.edu/) / U.S. Geological Survey                                                                       | [public domain](https://avo.alaska.edu/image/)                                                     |
| Ny-Ålesund                                                                                 | [Norwegian Polar Institute](https://doi.org/10.21334/npolar.2013.9fd6dae0)                                                                           | [CC0](https://creativecommons.org/publicdomain/zero/1.0/)                                          |
| 9 views of the Pyrenees in Catalonia                                                       | [Ferrocarrils de la Generalitat de Catalunya](https://dadesobertes.fgc.cat/explore/dataset/webcams-actives-tim/)                                     | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                          |
| Paranal                                                                                    | [ESO](https://www.eso.org/public/outreach/webcams/)                                                                                                  | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                          |
| Raoul Island, Whakaari, Tongariro and Taranaki                                             | [GeoNet](https://www.geonet.org.nz/), © Institute of Geological and Nuclear Sciences                                                                 | [CC BY 3.0 NZ](https://creativecommons.org/licenses/by/3.0/nz/)                                    |
| 15 volcanoes of Japan                                                                      | [Japan Meteorological Agency](https://www.data.jma.go.jp/vois/data/obs/volcam/volcam.php)                                                            | [PDL 1.0](https://www.digital.go.jp/en/resources/open_data/public_data_license_v1.0)               |
| Kanmon Strait and three capes of Japan                                                     | [Japan Coast Guard](https://www6.kaiho.mlit.go.jp/livecamera.html)                                                                                   | [PDL 1.0](https://www.kaiho.mlit.go.jp/questions/post-1.html)                                      |
| Warnemünde, Hamburg, Frankfurt and Hohenpeißenberg                                         | [Deutscher Wetterdienst](https://www.dwd.de/)                                                                                                        | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                          |
| The pictures and videos of the road cameras of California                                  | [California Department of Transportation (Caltrans)](https://cwwp2.dot.ca.gov/vm/iframemap.htm)                                                      | [public domain](https://dot.ca.gov/conditions-of-use)                                              |
| 5 views of Iceland, and its road cameras                                                   | [Icelandic Road and Coastal Administration (IRCA)](https://www.vegagerdin.is/), road cameras                                                         | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                          |
| 19 views of the coast and the rivers of Galicia                                            | [MeteoGalicia, Xunta de Galicia](https://abertos.xunta.gal/catalogo/medio-abiente/-/dataset/0385/json-camaras-meteogalicia)                          | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)                                    |
| 21 views of Slovenia                                                                       | Slovene Public Information, EARS - [meteo.si](https://meteo.arso.gov.si/)                                                                            | [free reuse with credit](https://meteo.arso.gov.si/uploads/meteo/help/en/notice.html)              |
| Views of the Alps, and a few in the rest of Germany and Austria                            | [www.foto-webcam.eu](https://www.foto-webcam.eu/) and the owners of the cameras                                                                      | [free to show with a link](https://www.foto-webcam.eu/page/webcam-infos.html)                      |
| Views of nature in North America, Gscheidegg, Sierra de las Nieves and Doñana              | [PhenoCam Network](https://phenocam.nau.edu/) and its stations                                                                                       | [CC BY 4.0](https://phenocam.nau.edu/webcam/fairuse_statement)                                     |
| Cerro Tololo and Cerro Pachón                                                              | [CTIO/NOIRLab/NSF/AURA](https://noirlab.edu/science/observing-noirlab/weather-webcams)                                                               | [CC BY 4.0](https://noirlab.edu/public/copyright/)                                                 |
| South Pole                                                                                 | [NOAA Global Monitoring Laboratory](https://gml.noaa.gov/obop/spo/livecamera.html)                                                                   | [public domain](https://gml.noaa.gov/about/disclaimer.html)                                        |
| Teide and Izaña                                                                            | [© AEMET](https://izana.aemet.es/webcams/), the weather service of Spain                                                                             | [free reuse with credit](https://www.aemet.es/es/nota_legal)                                       |
| The live videos, in the player of YouTube                                                  | the channel that stands under each film, on [YouTube](https://www.youtube.com/)                                                                      | [terms of YouTube](https://www.youtube.com/t/terms)                                                |
| The names of the places, their time zones and sizes                                        | [GeoNames](https://www.geonames.org/)                                                                                                                | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                          |
| The weather                                                                                | [Open-Meteo](https://open-meteo.com/)                                                                                                                | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                          |
| The letters: [Jost](https://github.com/indestructible-type/Jost)                           | The Jost Project Authors                                                                                                                             | SIL Open Font License 1.1                                                                          |
| The drawing on the graphics card: [three.js](https://threejs.org/)                         | three.js authors                                                                                                                                     | MIT                                                                                                |

The name of its channel stands under each live video, with a link.

## The files that a script made

`tools/` holds the scripts. The app never needs them, and most of them run once. The head of each file says how.

- `build-places.js` makes `src/places/big-places.json` and `small-places.json` from a list of GeoNames.
- `build-america.js` makes `src/cameras/america/cameras.json` from `america-views.txt`: the cameras of the Americas, picked by eye from the lists of the U.S. Geological Survey, the National Park Service and PhenoCam.
- `build-stations.js` makes `src/cameras/finland/stations.json` from `finland-views.txt`: the views of the road cameras of Finland that show a lake, the sea, a fell or a town, 23 out of 2,251, picked by eye.
- `build-roads-norway.js` makes `src/cameras/roads/norway.json` from the open list of the Norwegian Public Roads Administration, and `road-rows.js` holds what such lists share.
- `build-roads-finland.js` and `build-roads-iceland.js` make `src/cameras/roads/finland.json` and `iceland.json`: one plain view of the road for each place, 1.5 km or more from the next one.
- `build-roads-british-columbia.js`, `build-roads-iowa.js` and `build-roads-austin.js` make the same lists for North America, with one each 0.7 km in the towns. `look-at-road-pictures.py` looks at each camera once for them, and `road-pictures.js` leaves out the dead ones.
- `build-roads-california.js` makes the list of California, with the addresses of its live videos.
- `check-films.js` makes no file: it asks YouTube which live videos do not play any more, and names the live ones of the same channel. Run it once a month, because a stream often comes back with a new address. It needs the free key of `.env.example`.
- `build-earth.py` makes `public/globe/earth.webp` and `lights.webp` from 150 tiles of NASA. `make-first-maps.py` makes the small copies that show first.
- `build-land.py` makes `public/globe/land`: 2,402 small parts of the Earth with its city lights, in three levels, from NASA.
- `build-moon.py` makes `public/globe/moon.webp` from two maps of NASA: the side of the moon that looks at the Earth.
- `public/globe/seasons.webp` has 12 grey maps of 720 x 360, January on top: how much snow and sea ice lies in each month. It was counted from the snowfall and the warmth of each month in ERA5. Its script needs 700 MB of raw weather data, so it is not here.

## License

© 2026 Alp Işık. All rights reserved. No license, on purpose: you can read the code and learn from it, but not reuse it. The pictures and the data belong to the sources above.
