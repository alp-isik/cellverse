# Handoff

The plan for right now. The full checklist and the history are in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `main`. The land work is merged.

## Goal

Scene versions by the land for spring, autumn and winter (PLAN.md phase 7, "Scene versions for every season"). Now every season but summer stands by a lake, so a place with no lake near still shows one.

1. Pick the kinds: by the sea (a shore, no beach outside summer), by a lake (the scenes now), by a river, and with no water (fields, a meadow or a forest).
2. One rule from `getLandAt` picks the version, like `isNearTheSea` in `season.js`. Lake: `lakeKm` 2 or less.
3. The joins must work between any two versions: the water ends in a shore where the next version has none.

## Done (2026-11-25)

- The land facts of the world (`world/land.js`, `tools/land/`, `public/land/`), the mountains by the relief, the summer lake in place of the beach away from the sea, the data credits behind the i button. Devlog entry 35.

## Open

- Denver gets low hills: the relief looks only about 9 km around. Idea: a 6th layer with the highest land within about 50 km (PLAN.md).
- Low hills in a snowy winter are bare grey rock (PLAN.md).
- Later idea: bundle the climate too, as a grid like the land facts.

## Files

- [src/background/world/season.js](src/background/world/season.js): `getPlaceSceneRing` and `isNearTheSea`.
- [src/background/seasons/summer-lake.js](src/background/seasons/summer-lake.js): the newest scene, a model for the next ones.
- [src/background/world/joins.js](src/background/world/joins.js): how two scenes meet.
- [PLAN.md](PLAN.md): "The land fits the place too", "Every kind of landscape".

## Skills

- `commit-push`: commit and push when Alp asks.
