# Scenes

The list of scenes that together cover every kind of place in the world. `[x]` is done, `[ ]` is still to do. A scene is one drawing: one kind of land in one look of the year. A place gets the scenes of its climate (the seasons it really has) and its land (the water and the shape of the land). The count is in the [plan](../PLAN.md).

The groups follow the climate (the Köppen groups, from the offline climate grid), because the climate decides which looks of the year a place has. The water of a place (sea, lake, river or fields, `land/water.js`) and the mountains (`?land=`) already change inside each scene; they are not separate scenes here.

The scenes are being painted one landscape at a time ([painted-views.md](painted-views.md)). "Painted" stands at the ones that are. The land of the place picks between the lake, the beach, the harbour, the fjord, the valley, the forest, the savanna, the rice steps, the dry hills, the rainforest, the oasis, the steppe, the high dry land and the tundra (`src/painted/painted-scenes.js`).

Last update: 2026-12-22.

## Four seasons (Oslo, Berlin, New York, Tokyo)

- [x] Lake park, spring (painted; drawn: `spring.js`)
- [x] Lake park, summer (painted; drawn: `summer-lake.js`)
- [x] Lake park, autumn (painted; drawn: `autumn.js`)
- [x] Lake park in snow, winter (painted; drawn, with the log cabin: `winter/`)
- [x] Sea beach, spring (painted)
- [x] Sea beach, summer (painted; drawn, with the lighthouse island: `summer/`)
- [x] Sea beach, autumn (painted)
- [x] Sea beach, winter: snow on the dry sand (painted)
- [x] Rocky coast or fjord, spring (painted)
- [x] Rocky coast or fjord, summer (painted)
- [x] Rocky coast or fjord, autumn (painted)
- [x] Rocky coast or fjord, winter (painted)
- [x] Harbour quay, spring (painted)
- [x] Harbour quay, summer (painted)
- [x] Harbour quay, autumn (painted)
- [x] Harbour quay, winter (painted)
- [x] Forest with no water, spring (painted)
- [x] Forest with no water, summer (painted)
- [x] Forest with no water, autumn (painted)
- [x] Forest with no water, winter (painted)
- [x] Mountain valley, spring: a full waterfall (painted)
- [x] Mountain valley, summer: alpine meadow with cows (painted)
- [x] Mountain valley, autumn (painted)
- [x] Mountain valley, winter: a ski slope (painted)

## Mild winter (London, Istanbul, Vancouver, Rome)

- [x] Park by a lake that does not freeze, winter (painted; drawn: `mild-winter.js`)
- [x] Mediterranean hills, winter and spring: green grass, wild flowers, the olive harvest before it (painted)
- [x] Mediterranean hills, summer: dry gold grass, olive trees, cypresses (painted; drawn: `dry-hills.js`)

## Tropical (Singapore, Rio, Lagos, Mumbai)

- [x] Rainforest, at high and at low water (painted; drawn: `rainforest.js`)
- [x] Bay with a lawn and palms (`bay.js`)
- [x] Harbour quay (painted; drawn: `harbour.js`)
- [x] Monsoon, wet season: rice fields under rain (painted, on steps in the hills)
- [x] Monsoon, dry season: dry fields after the harvest (painted, on steps in the hills)
- [x] Savanna, wet season: green grass, acacias (painted, in Africa)
- [x] Savanna, dry season: gold grass, dry acacias, dust (painted, in Africa)

## Dry (Cairo, Dubai, Riyadh, Ulaanbaatar)

- [x] Hot desert: a giant dune, an oasis with date palms (painted; drawn: `desert/`)
- [ ] Desert coast city: sea, sand, a corniche
- [x] Steppe, spring to autumn: green, then wide dry grass (painted)
- [x] Steppe, winter: thin or deep snow, wind (painted)
- [x] Cold desert, summer: rocks, bare hills (painted, as the high dry land)
- [x] Cold desert, winter: frost on the rocks, an icy lake (painted)

## Cold and polar (Tromsø, Yakutsk, Nuuk, Antarctica)

- [ ] Taiga, summer: dark spruce, a river
- [ ] Taiga, winter: deep snow, polar night
- [x] Tundra, summer: moss, cotton grass, a bay with icebergs (painted)
- [x] Tundra, winter: snow, sea ice, northern lights (painted)
- [x] Ice: a glacier front, sea ice, the coast of Antarctica (painted)

## High land (La Paz, Quito, Lhasa, Addis Ababa)

- [x] High plateau, dry season: bare earth, a crust of salt (painted, in the Andes and in Tibet)
- [x] High plateau, wet season: green grass (painted, in the Andes and in Tibet)
