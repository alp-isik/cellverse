# Handoff

The plan for right now. The full checklist and the history are in [PLAN.md](PLAN.md). When this goal is done, this note gets the next goal.

Branch: `main`, all committed and pushed.

## Goal

The next part of PLAN.md "Next" 2, scenes that fit the place: the spring trees by place. Green leafy trees for the default spring (like the Singapore bay trees, Alp's choice), cream-white bird cherry in the Nordic countries, pink cherry in Japan. Then the summer scenes by place.

## Done before (merged)

- The mild winter park for places where the coldest month is above 0 °C, with bare trees and frost on clear, cold nights. See devlog entry 34. Test with `?climate=wet&season=winter`.
- The seasons come from the place's climate (ERA5). A summer-only place has 4 summer scenes. See devlog entry 33.

## Open

- Open-Meteo counts 10 years of daily data with 3 values as about 78 requests, and allows 5,000 an hour. Test many places slowly.
- Alp's ideas in the plan, not started: people that vanish at the edge of a scene, village houses for places under 100 000 people (far shore and front), a credit for Open-Meteo on the page.

## Files

- [PLAN.md](PLAN.md): "Next" at the top, phase 7 for the seasons and scenes.
- [src/background/world/season.js](src/background/world/season.js): the scenes (`SCENES`) and the scene ring.
- [src/background/seasons/spring.js](src/background/seasons/spring.js): the spring scene and its cherry trees.
- [src/background/places/](src/background/places/): `pickPlaceStyle`, the rule that picks a look by city, country and region.
- [devlog/README.md](devlog/README.md): entry 34.

## Skills

- `commit-push`: commit and push when Alp asks.
