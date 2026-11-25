# Handoff

The task at hand. Everything else is in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `main`.

## Goal

Farm houses at the quality of the landmarks, with a style for each place (PLAN.md, open feedback: "Farm houses at the quality of the landmarks").

1. Draw the farm house and the barn as pictures, like `places/building-pictures.js`: a few fixed sizes for the near and far hedge rows, symmetric by hand, in real colors, lit from the left. Today `drawFarmBody` in `drawing/water-kinds.js` works them out from meters, and the rounding to fine pixels makes some gables, roofs and windows lopsided.
2. A farm style by place with `pickPlaceStyle`: red barns and white houses in the Nordic countries, other styles elsewhere.
3. Check with screenshots: `node tools/screenshots/take-screenshots.js after water,land`, then one crop of the farms.

## Done (2026-11-25)

- The water of the place in every season: sea, lake, river or fields with farms (devlog entry 36). Women and girls among the walkers. "Made by Alp Işık" in the i panel.

## Open

- After the houses, from the plan: trees that fit the place (palms only where palms grow), the tour shows other parts of the town, real roads and bridges from OpenStreetMap, a tractor.
- To see the frozen lake: Ås, Hamar, Lillehammer, Östersund, Kuopio or Tampere. Tromsø and Oslo stand on the sea, so they get the snowy coast.

## Files

- [src/background/drawing/water-kinds.js](src/background/drawing/water-kinds.js): the fields and the farms (`drawFarm`, `drawFarmHouse`, `drawFarmBarn`, `drawFarmBody`).
- [src/background/places/building-pictures.js](src/background/places/building-pictures.js) and [place-style.js](src/background/places/place-style.js): how the buildings get a style by place.
- [docs/code-notes.md](docs/code-notes.md): "The water of the place".

## Skills

- `commit-push` when Alp asks.
