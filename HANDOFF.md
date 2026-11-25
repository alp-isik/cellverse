# Handoff

The task at hand. Everything else is in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `main`.

## Goal

Trees that fit the place (PLAN.md, open feedback: "Trees that fit the place"). Alp: "palm trees only where there is actually palm".

1. Palms only where palms grow: the beach palms (`seasons/summer.js`) and the bay palm (`seasons/bay.js`) show only in a warm climate. Decide the rule from the climate of the place (`world/climate.js`, the coldest month), for example the coldest month at 10 °C or more. Oslo's summer beach then gets other trees.
2. Other trees where they make sense: birches and pines in the north, leafy trees in the middle latitudes. Use the same place rule as the buildings and the farms (`pickPlaceStyle`) or the climate, whichever is closer to the real thing.
3. Check with screenshots: the summer cases, the bay, and a warm and a cold place.

## Done (2026-11-25)

- The water of the place in every season, measured on OpenStreetMap from the exact spot (devlog entry 36).
- Farm houses as pictures at landmark quality, with 7 styles by place (`places/farms.js`, `tools/farms/`).
- Women and girls among the walkers, and "Made by Alp Işık" in the i panel.

## Open

- Check the OpenStreetMap water live when the public Overpass servers are not full: search Ås, Hamar and Berlin, and see the scene change from the grid's guess to the map's answer within a minute (PLAN.md, "Check the box question live").
- After the trees, from the plan: clothes for each season, the tour shows other parts of the town, real roads and bridges, a tractor.
- To see the frozen lake: Hamar, Östersund, Kuopio or Tampere.

## Files

- [src/background/seasons/summer.js](src/background/seasons/summer.js) and [bay.js](src/background/seasons/bay.js): the palms.
- [src/background/world/climate.js](src/background/world/climate.js): the climate of the place (`hasMildWinterAt`, `hasRainforestAt`).
- [src/background/places/place-style.js](src/background/places/place-style.js): the one rule for how a place looks.

## Skills

- `commit-push` when Alp asks.
