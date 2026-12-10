# Climate study

Why the seasons of a place come from ERA5, and how the source was checked. Done 2026-11-25. The rule that turns the month means into seasons is in [code-notes.md](code-notes.md) (`world/climate.js`).

## The sources

- The climate API (`climate-api.open-meteo.com`, model `EC_Earth3P_HR`) is a climate model, a simulation, not measurements. It is often 1-2 °C off: Oslo's November is 0.2 °C in the model and 2.5 °C in ERA5.
- ERA5 (weather data rebuilt from real measurements) is in Open-Meteo's historical API (`archive-api.open-meteo.com/v1/archive`, `daily=temperature_2m_mean,snowfall_sum`). Istanbul in January: ERA5 6.0 °C, model 6.5 °C, the Kireçburnu station 5.9 °C (1991-2020, Wikipedia "Climate of Istanbul").
- A fixed rule (below 0 °C winter, above 18 °C summer) was tried on real data first: Oslo, Bergen and London got no summer. So the rule takes the warmest and the coldest months of each place.

## Test: 22 cities against the station normals

22 cities against station normals 1991-2020 (Wikipedia climate boxes, from the national weather office or NOAA). Sources, all 2010-2019, at the place rounded to 0.1 degree like the page then: A the climate API (`EC_Earth3P_HR`), B ERA5 (`models=era5`), C ERA5-Land (`era5_land`), D the archive API with no model (best match). The numbers are the mean error of the 12 months in °C. The last column names the sources where `pickSeasonOfEachMonth` gives other seasons than on the station means.

| City                      | Station                    | A           | B               | C           | D           | Other seasons              |
| ------------------------- | -------------------------- | ----------- | --------------- | ----------- | ----------- | -------------------------- |
| Oslo                      | Blindern, Met Norway       | 1.7         | 0.5             | 1.1         | 0.9         | A, C                       |
| Tromsø                    | Tromsø, Met Norway         | 6.3         | 4.1             | 6.0         | 5.8         | A, B, C, D                 |
| Reykjavik                 | Reykjavík, IMO             | 0.8         | 1.0             | 0.6         | 0.5         | A                          |
| Moscow                    | VDNKh, Pogoda.ru.net       | 0.9         | 0.7             | 1.0         | 1.0         | B, D                       |
| London                    | Greenwich Park, Met Office | 1.4         | 0.7             | 1.1         | 1.1         | A                          |
| Istanbul                  | Kireçburnu, TSMS           | 1.0         | 1.5             | 1.0         | 0.9         | -                          |
| Ankara                    | Keçiören, TSMS             | 0.5         | 0.8             | 0.5         | 0.4         | B, C, D                    |
| New York                  | Central Park, NOAA         | 1.1         | 0.5             | 1.0         | 1.0         | -                          |
| Vancouver                 | Airport, ECCC              | 0.9         | 0.8             | 0.6         | 0.4         | A, C, D                    |
| Tokyo                     | Kitanomaru, JMA            | 1.1         | 0.5             | 0.8         | 0.8         | -                          |
| Singapore                 | Changi, NEA                | 0.6         | 0.3             | 0.7         | 0.7         | -                          |
| Mumbai                    | Colaba, IMD                | 1.2         | 1.2             | 1.3         | 1.3         | -                          |
| Nairobi                   | Airport (1615 m), DWD      | 1.1         | 0.7             | 1.1         | 1.1         | A, B, C, D                 |
| Quito                     | Old airport, WMO           | 1.4         | 0.4             | 1.5         | 1.5         | -                          |
| Denver                    | Central Park, NOAA         | 1.5         | 0.6             | 1.7         | 1.6         | -                          |
| Riyadh                    | Riyadh Old, NOAA           | 0.9         | 0.3             | 0.7         | 0.6         | -                          |
| Dubai                     | Airport, NOAA              | 0.4         | 0.4             | 0.3         | 0.4         | B                          |
| Lima                      | Campo de Marte, SENAMHI    | 1.2         | 1.1             | 0.8         | 0.5         | A, B                       |
| Sydney                    | Observatory Hill, BoM      | 0.9         | 0.8             | 0.6         | 0.8         | A, C, D                    |
| Buenos Aires              | Central Observatory, SMN   | 1.0         | 0.5             | 0.6         | 0.6         | A                          |
| Cape Town                 | Airport, NOAA              | 0.2         | 0.2             | 0.1         | 0.1         | A                          |
| Nuuk                      | Nuuk, DMI                  | 2.6         | 1.7             | 3.3         | 2.9         | A, B, C, D                 |
| **Mean** (without Tromsø) |                            | 1.30 (1.06) | **0.88 (0.72)** | 1.20 (0.97) | 1.14 (0.92) | A 11, B 7, C 7, D 7 cities |

- ERA5 (B) is the best. It has the smallest mean error, and almost no bias (-0.03 °C without Tromsø). A, C and D are about 0.6-0.7 °C too cold on average. C and D are good on flat coasts (Cape Town, Vancouver, Lima), but 1-2 °C too cold in mountain cities (Quito, Denver, Nairobi).
- Tromsø is wrong because of the rounding, not the data. 69.6, 19.0 is on the mountain east of the town, at 699 m, and Open-Meteo corrects the temperature to the height of the point. With 2 decimals (69.65, 18.96, 9 m), ERA5 is 1.3 °C off and gives the station's seasons. Nairobi also gets the station's seasons with 2 decimals (0.3 °C off). Other cities change by 0.5 °C or less.
- Most other changed seasons are months within 0.5 °C of a limit of the rule: Ankara September 19.6 °C (summer from 20 °C), Dubai January 19.9 °C, Moscow November -0.5 °C, Nuuk October 0.2 °C. No source fixes these. Still off with every source: Nuuk (ERA5 3.9 °C too cold in May) and Mumbai (1.2 °C too cold).

## Snow days

ERA5, 2010-2019, mean days a month with 1 cm of snow or more:

- 1 or more: Oslo November to March (January 7.7), Reykjavik October to April, Moscow October to April, Denver October to April, New York December to March, Nuuk October to May, Tromsø October to May (but the point is at 699 m), Istanbul December to February, London only January (1.1), Ankara only January (1.5), Tokyo only February (1.9).
- Below 1 in every month: Vancouver (February 0.9).
- No snow: Singapore, Mumbai, Nairobi, Quito, Riyadh, Dubai, Lima, Sydney, Buenos Aires, Cape Town.
- Against the stations: ERA5's days with 1 cm match New York's station days with 0.25 cm (January 3.1 and 3.7, February 3.9 and 3.2, December 2.2 and 2.1). ERA5 gives fewer days than the stations in Istanbul (March 0.4, station 2.9 with 0.1 cm), Vancouver and Denver. Most stations count any snow, so their numbers are higher (Moscow January 25, Reykjavik January 12).
- Ankara's temperature already gives winter from December to February, but snow only in January. So snow must add winter months, never take them away.
- Take the snow from ERA5. ERA5-Land has no snowfall in Open-Meteo, and best match gives too much snow where it is too cold (Vancouver 4-6 days a month from December to March).
- The rule chosen: a day with 0.2 cm of snow or more is a snow day, and a month with 1 snow day or more on average is winter. A stricter rule, snow in that month in most years, gave Vancouver no winter.

## The request and its cost

- The page asks `archive-api.open-meteo.com/v1/archive`, `models=era5`, `daily=temperature_2m_mean,snowfall_sum,precipitation_sum`, 2010-2019, with the place at 2 decimals (request and saved key). It is about 70 KB before compression. No API key.
- Cost: Open-Meteo counts one call for each 2 weeks of data, so 10 years are about 261 calls (the review of 2026-12-10; the study first counted 52). The free limit for each visitor's IP is 600 calls a minute, 5,000 an hour and 10,000 a day: about 2 new places a minute and 19 an hour. The 5th search in 45 s got HTTP 429. A test of many cities must go slowly.
- 5 years (2015-2019) halve the cost. Alp chose to keep the 10 years and build an offline climate grid, with Open-Meteo as the backup (see the plan).
- License: free only for non-commercial use, with credit to Open-Meteo (CC BY 4.0) and Copernicus for ERA5. A portfolio is non-commercial.
