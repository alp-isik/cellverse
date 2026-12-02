# Handoff

The task at hand. Everything else is in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `main`.

The 10 bug fixes of 2026-12-02 are done and live (devlog entry 38). A push to `main` now deploys to GitHub Pages, after the tests pass.

## Goal

Clothes for each season (PLAN.md, open feedback: "Clothes for each season"). Alp: "beachwear, winter wear, jacket for autumn type stuff".

1. Now the walkers wear a shirt in spring, summer and autumn, and a coat in winter (`PEOPLE` in `life/people.js`: `shirt`, `coat`).
2. Give each season its own clothes: swimwear, shorts and sun hats on the summer beach, T-shirts and summer dresses by the summer lake, light jackets in spring, jackets and scarves in autumn, raincoats in the rain, coats, hats, scarves and mittens in winter.
3. Keep the sizes (`drawing/sizes.js`, the size table in the plan) and the pixel rules (`FINE_PIXEL`).
4. Check with screenshots: one case per season, the rain, and a join where the walkers cross from one season to the next.

## Done (2026-11-25, second session)

- No code yet. The design below is ready to build.
- "Before" screenshots are in `tools/screenshots/out/before` (not in git, so only on the desktop PC). Filter used: `spring-day,summer-day,autumn-day,winter-day,weather-rain,land-hills-summer,join-autumn-winter-day,join-summer-autumn-day,climate-wet-winter-day,climate-tropical-bay-day`.
- Added 2 items to PLAN.md: better butterflies, and the bug "a search for Ås shows a lake, then the farms".

## Design for the clothes

- New file `life/clothes.js`: a `WARDROBES` list in the order of `PEOPLE` (like `WALKS`). Colors per person: `shirt`, `springJacket`, `autumnJacket`, `coat`, `knit` (scarf, winter hat, mittens), `swimwear`, `raincoat`, `shorts`. Also `beach` (`"trunks"`, `"swimsuit"` or `"summer"` for the older couple), `summerLegs` (`"shorts"`, `"dress"` or `"trousers"`) and `sunHat`.
- `getClothesKind(season, sceneName)`: winter -> `winter`, the scene `mildWinter` -> coat and scarf only. Rain (not winter) -> `rain`. Snow weather -> winter clothes. The scene `summer` -> `beach`. Other summer scenes -> `summer`.
- `drawPeople` gets the scene name too (`camera.js` lines 242, 270, 271).
- Draw: arms and legs with a covered part (`coverShare`: 1 long, 0.3 short sleeves or shorts, 0.15 trunks, 0 bare). Bare arms in a skin shade, so they show on a bare chest. Top reaches below the hips (0 shirt, 0.04 spring, 0.08 autumn, 0.1 raincoat, 0.12 coat, as share of height). Scarf: 1 fine pixel row at the neck and a 3 fine pixel end on the chest. Sun hat: straw crown 2 fine pixels with a band, brim 2 fine pixels wider each side (about 0.45 m). Mittens in the knit color. Barefoot on the beach. Hide the bun under any hat.
- Keep shape values (shares, hat kind) out of the colors object: `tintColors` cannot mix `null`.

## Open

- More beach trees by place: a stone pine on a Mediterranean coast that is too cold for palms (Istanbul, Rome), pines on the dunes of the North Sea and the Baltic (PLAN.md).
- Check the OpenStreetMap water live when the public Overpass servers are not full: search Ås, Hamar and Berlin (PLAN.md, "Check the box question live"). Check the Ås lake bug at the same time.
- After the clothes, from the plan: a city in front instead of farms for a big city (Beijing), better butterflies, the tour shows other parts of the town, real roads and bridges, a tractor.

## Files

- [src/background/life/people.js](src/background/life/people.js): the walkers and their clothes.
- [src/background/world/camera.js](src/background/world/camera.js): calls `drawPeople`.
- [docs/code-notes.md](docs/code-notes.md): the part on the people.

## Skills

- `commit-push` when Alp asks.
