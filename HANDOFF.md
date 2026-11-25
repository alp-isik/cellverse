# Handoff

Branch: `climate-seasons`. Last commit: `bafcdda` "Pick the seasons from the place's climate".

## Goal

Finish the season model, then merge `climate-seasons` to `main`. In this order:

1. Pick a climate data source that is accurate for the whole world. Compare Open-Meteo's climate model, ERA5 and ERA5-Land with station normals (1991-2020) for about 20 cities in every climate.
2. Snow makes winter: a month with real snow is winter.
3. Done: buttons stay seasons. A summer-only place gets the beach and the bay, with one Summer button. The harbour is done too. Next: the rainforest scene (see the plan).
4. Done: the weather row of the panel follows the place: no Snow button in Singapore.

## Done

- The seasons come from the place's climate (`pickSeasonOfEachMonth`). The world, the tour and the season buttons show only the seasons of the place.
- The join from autumn to spring works. Alp checked it in the tour.
- A test season uses the middle month of that season at the place, also south of the equator.
- First data check: the climate API is a model, often 1-2 °C off. ERA5 matches Istanbul's station. Both are wrong for Tromsø, a coast town. The numbers are in the plan.

## Open

- Alp must decide: the data source, the snow-day threshold (1 snow day a month gives Istanbul December to February but London only January), and the button idea for one-season places (3 ideas in the plan).
- Open-Meteo answers "429 Too Many Requests" after about 12 requests of 10 years of daily data. Test many cities slowly, or with fewer years.
- No devlog entry yet for the climate seasons. Add it at the end of the work session, with a screenshot of the autumn-to-spring join (`climate-mild-join-autumn-spring-day`).
- `climate-tropical-stays-summer`: a world of 1 season keeps the camera on it. The tour stands still there for now.

## Files

- [PLAN.md](PLAN.md): "Next" at the top, and phase 7, "Seasons that fit the place's climate", with all findings and ideas.
- [src/background/world/climate.js](src/background/world/climate.js): the rule, the request and the saved answers.
- [src/background/world/season.js](src/background/world/season.js): `getSeason`, `getPlaceSeasonRing`, `placeHasSeason`.
- [src/background/world/camera.js](src/background/world/camera.js): the ring in `updateCamera`.
- [tests/climate.test.js](tests/climate.test.js): the rule on real month means.
- [docs/code-notes.md](docs/code-notes.md): how the climate code works.
- Test values: `?climate=mild` and `?climate=tropical`.

## Skills

- `grill-plan`: settle the open decisions with Alp, one question at a time.
- `commit-push`: commit when Alp asks. Merge to `main` only when the season model is done.
