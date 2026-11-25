# Handoff

The plan for right now. The full checklist and the history are in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `climate-seasons`, all committed. `main` does not have this work yet.

## Goal

1. Merge `climate-seasons` to `main` and delete the branch (Alp says when, and if it is pushed).
2. Then the next big step in PLAN.md "Next": scenes that fit the place. First the mild winter scene for places with little snow, like London and Istanbul.

## Done on this branch

- The seasons come from the place's climate: ERA5 from Open-Meteo, 2010-2019, place at 2 decimals. A month with 1 snow day or more is winter. See devlog entry 33.
- The weather row follows the place. Near the equator, summer all year until the answer comes.
- A summer-only place has 4 summer scenes (beach, bay, harbour, rainforest), with one Summer button and slide dots.

## Open

- Open-Meteo counts 10 years of daily data as about 52 requests, and allows 5,000 an hour. Test many places slowly.
- Alp's ideas in the plan, not started: people that vanish at the edge of a scene, green spring trees and a cream-white bird cherry, the summer scenes by place, a credit for Open-Meteo on the page.

## Files

- [PLAN.md](PLAN.md): "Next" at the top, phase 7 for the seasons and scenes.
- [src/background/world/climate.js](src/background/world/climate.js): the data and the season rule.
- [src/background/world/season.js](src/background/world/season.js): the scenes (`SCENES`) and the scene ring.
- [src/background/seasons/](src/background/seasons/): one file per scene.
- [devlog/README.md](devlog/README.md): entry 33.

## Skills

- `commit-push`: commit and push when Alp asks.
