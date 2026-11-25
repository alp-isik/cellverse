# Handoff

The task at hand. Everything else is in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `main`.

## Goal

Clothes for each season (PLAN.md, open feedback: "Clothes for each season"). Alp: "beachwear, winter wear, jacket for autumn type stuff".

1. Now the walkers wear a shirt in spring, summer and autumn, and a coat in winter (`PEOPLE` in `life/people.js`: `shirt`, `coat`).
2. Give each season its own clothes: swimwear, shorts and sun hats on the summer beach, T-shirts and summer dresses by the summer lake, light jackets in spring, jackets and scarves in autumn, raincoats in the rain, coats, hats, scarves and mittens in winter.
3. Keep the sizes (`drawing/sizes.js`, the size table in the plan) and the pixel rules (`FINE_PIXEL`).
4. Check with screenshots: one case per season, the rain, and a join where the walkers cross from one season to the next.

## Done (2026-11-25)

- Trees that fit the place (devlog entry 37): palms only where the coldest month is 8 °C or warmer, leafy trees where the winter is mild, a birch where it is cold (`getBeachTreesWith` in `world/climate.js`).
- A model can grow only at some places (`fitsPlace` in `drawing/models.js`).

## Open

- More beach trees by place: a stone pine on a Mediterranean coast that is too cold for palms (Istanbul, Rome), pines on the dunes of the North Sea and the Baltic (PLAN.md).
- Check the OpenStreetMap water live when the public Overpass servers are not full: search Ås, Hamar and Berlin (PLAN.md, "Check the box question live").
- After the clothes, from the plan: the tour shows other parts of the town, real roads and bridges, a tractor.

## Files

- [src/background/life/people.js](src/background/life/people.js): the walkers and their clothes.
- [docs/code-notes.md](docs/code-notes.md): the part on the people.
- [devlog/README.md](devlog/README.md): entry 37.

## Skills

- `commit-push` when Alp asks.
