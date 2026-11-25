# Handoff

The plan for right now. The full checklist and the history are in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `land-facts`, committed, not merged. `main` is pushed and clean (last: `2640b58`).

## Goal

Finish step 3 of PLAN.md "Next": the land fits the place. Ås must stop showing a sea beach.

1. The sea beach (summer scene "summer") only where `seaKm` is 5 or less. Inland, summer needs a lake scene: a new scene (meadow, leafy trees, a wooden jetty, water lilies). Lake: `lakeKm` 2 or less. Add a test land for it to `TEST_LANDS` in `land.js` (`?land=`).
2. Then the scene versions for spring, autumn and winter (no lake where there is none, see PLAN.md "Scene versions for every season").
3. Devlog entry 35: mild winter follow-ups (spring trees, bench, fallen leaves, summer scenes by place) and the land facts. Screenshots: `land-flat-winter` and `land-hills-winter`.
4. Merge `land-facts` to `main` when it works, and delete the branch.

## Done

- The land facts of the whole world: 460 blocks, 13.6 MB in `public/land/`, 5 layers (sea, lake, river, relief, height). Built by `tools/land/build-land.py`, read by `getLandAt` in `src/background/world/land.js`. Checked in Chrome: Ås, Berlin, Bergen and open sea.
- MODIS removed (Alp, 2026-11-25: as independent and clean as it can be). `pyhdf` uninstalled.
- The mountains follow the relief (`getMountainShare`): 0.2 at 40 m or less, full at 300 m or more. Set each frame in `showLandOfPlace` (`main.js`), cached by `setLandVariant` (`canvas.js`).
- `?land=flat|hills|steep` test value and the `land-*` screenshot cases. Without `?land=`, screenshots keep full mountains (no network).
- Data credits behind an i button in the demo panel (`index.html`, `styles.css`, `toggleCredits` in `ui/demo.js`) and in the README.
- Docs: PLAN.md, README.md, CLAUDE.md, docs/code-notes.md, tools/land/README.md. Tests: 120 pass, build OK.

## Open

- Denver gets low hills: the relief looks only about 9 km around. Idea: a 6th layer with the highest land within about 50 km (PLAN.md).
- Low hills in a snowy winter are bare grey rock (PLAN.md).
- Later idea: bundle the climate too, as a grid like the land facts.

## Files

- [tools/land/README.md](tools/land/README.md): the data, the setup, the build.
- [src/background/world/land.js](src/background/world/land.js): reads the block of the place.
- [src/background/world/season.js](src/background/world/season.js): `getPlaceSceneRing`, where the beach and lake rule goes.
- [PLAN.md](PLAN.md): "The land fits the place too", "Every kind of landscape".

## Skills

- `commit-push`: commit and push when Alp asks.
