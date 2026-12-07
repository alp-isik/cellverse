# Handoff

The task at hand. Everything else is in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `main`. Last work on the code: devlog entry 39 (2026-12-04). On 2026-12-06 and 2026-12-07 only the plan changed: a look like Wild n Chill, Cellverse (the pixel universe idea), and a game idea (PLAN.md, open feedback and parked ideas).

## Goal

The dark foreground frame, the first lesson from Wild n Chill (PLAN.md, "A look like Wild n Chill"). Alp picked it on 2026-12-07. The plan is not built yet. Show Alp the plan again in a few lines and wait for a yes before you build.

1. A new file draws near-black plants: reeds and grass at the bottom corners, and branches that hang in at the top corners. Fixed to the screen in version 1, drawn after the world and the weather in front (`putWorldOnScreen` in `main.js`), before the clock.
2. The plants change with the season: summer reeds, spring leaves, autumn leaves and bare twigs, winter branches with snow.
3. The color comes from the season's darkest color and gets darker at night (`tintColors`). A thin warm edge light at dawn and dusk.
4. It stays out of the middle: no people and no clock under it. Check an upright screen too.
5. Draw it once with `drawCached`. Later it can move a bit faster than the camera, for more depth.
6. Check: new "before" screenshots first (the old ones in `tools/screenshots/out/before` are from 2026-11-25), then "after", one crop, and `npm run speed` before and after.

Reference: `inspo/wild-n-chill/` (10 screenshots and 2 trailers, not in git). Take the style lessons, not the art.

## Next: clothes for each season

The design is ready (2026-11-25). Alp: "beachwear, winter wear, jacket for autumn type stuff".

- New file `life/clothes.js`: a `WARDROBES` list in the order of `PEOPLE` (like `WALKS`). Colors per person: `shirt`, `springJacket`, `autumnJacket`, `coat`, `knit` (scarf, winter hat, mittens), `swimwear`, `raincoat`, `shorts`. Also `beach` (`"trunks"`, `"swimsuit"` or `"summer"` for the older couple), `summerLegs` (`"shorts"`, `"dress"` or `"trousers"`) and `sunHat`.
- `getClothesKind(season, sceneName)`: winter -> `winter`, the scene `mildWinter` -> coat and scarf only. Rain (not winter) -> `rain`. Snow weather -> winter clothes. The scene `summer` -> `beach`. Other summer scenes -> `summer`.
- `drawPeople` gets the scene name too (the calls are in `camera.js`).
- Draw: arms and legs with a covered part (`coverShare`: 1 long, 0.3 short sleeves or shorts, 0.15 trunks, 0 bare). Bare arms in a skin shade, so they show on a bare chest. Top reaches below the hips (0 shirt, 0.04 spring, 0.08 autumn, 0.1 raincoat, 0.12 coat, as share of height). Scarf: 1 fine pixel row at the neck and a 3 fine pixel end on the chest. Sun hat: straw crown 2 fine pixels with a band, brim 2 fine pixels wider each side (about 0.45 m). Mittens in the knit color. Barefoot on the beach. Hide the bun under any hat.
- Keep shape values (shares, hat kind) out of the colors object: `tintColors` cannot mix `null`.
- Check with screenshots: one case per season, the rain, and a join where the walkers cross from one season to the next.

## Open

- More beach trees by place, and the live check of the OpenStreetMap water (PLAN.md).
- After these, from the plan: a city in front instead of farms for a big city, better butterflies, the tour shows other parts of the town, real roads and bridges.

## Files

- [src/background/main.js](src/background/main.js): the frame loop and the draw order.
- [src/background/life/people.js](src/background/life/people.js): the walkers and their clothes.
- [docs/code-notes.md](docs/code-notes.md): read only the part you work on.
