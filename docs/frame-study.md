# The dark foreground frame: a study of Wild n Chill

A review of the 10 Steam screenshots and 2 trailers in `inspo/wild-n-chill/` (2026-12-11), for the PLAN item "The dark foreground frame". Style lessons only: no shapes or pixels are copied (see the Decisions in PLAN.md).

## What Wild n Chill does

- **Where:** a frame is in all 7 outdoor pictures, at every time of day: a tree or branch on one side (heavier on one side, never symmetric), plants along the bottom. The screen edge cuts the objects: trunks and roots are off screen. It covers about 25 to 40% of the screen (60% in the rainforest). One picture has only a bottom frame and is still cozy.
- **Color:** near-black, tinted by the scene, never pure black: red-brown at dusk, navy at night, dark green by day, navy with blue-white snow in winter. A warm rim light on the edges that face a low sun. No blur, no outline, as sharp as the scene.
- **Shapes:** big leaves (about 10 times the size of the leaves in the scene), thin branches with twig tips into the sky, many holes where the scene shows through.
- **Motion:** parallax of about 2 times the camera speed, and a small sway of a few pixels in steps.
- **Depth:** the frame gives about a third of the cozy mood. The rest comes from haze layers, light from behind, and cool shadows against warm light.

## Spec for Cellverse version 1

Grid steps of 320 x 180, measured from the edges of the part of the canvas that shows (`getCoverScale`, so an upright phone keeps its frame).

| Corner       | Reach                                                |
| ------------ | ---------------------------------------------------- |
| Top left     | x up to 70, y up to 40 at the edge, thinning to 12   |
| Top right    | x from 265, y up to 30 (smaller: not symmetric)      |
| Bottom left  | x 0 to 45, tips up to y 125 at the edge, 150 at x 45 |
| Bottom right | x 285 to 320, tips up to y 135                       |

- **Always clear:** x 90 to 230 at full height (the clock at x 114 to 208, y 70 to 100, and the people in the middle), and the bottom middle x 45 to 285. Total cover about 10 to 12%, less than Wild n Chill, because the clock and the people need the room. The top right stays under y 30, so the dusk sun and the northern lights stay clear. On an upright phone the top corners stay above y 65.
- **Plants per season:**
  - Spring: a twig with small young leaves and a few blossom dots; grass blades and an unrolling fern.
  - Summer: no top branches (the open beach sky). Lyme grass with seed heads and a driftwood stub; reeds and cattails at the summer lake.
  - Autumn: a branch with few leaves and big gaps; dry grass, brown bracken, bare twigs at the bottom right.
  - Winter: a spruce bough with snow on its top edges; dry stalks out of a snow mound. A mild winter: bare twigs and dark evergreens, no snow.
  - In a join: the left corners take the season under the left screen edge, the right corners the season under the right edge.
- **Color:** the season's darkest tree or ground color, mixed 60 to 75% toward the darkest sky band, then `tintColors`. About 8 to 15% bright by day, 3 to 8% at night, never black. By day a second, a bit lighter tone for leaf veins; at night one tone. Snow on boughs: the scene's snow color at half brightness.
- **Rim light:** 1 fine pixel on the edges that face the sun, only on tips against the sky, only when the sun is low (dawn and dusk) and the clouds are thin. Its color is the horizon band.
- **Shapes:** leaves 4 to 6 steps with fine-pixel edges. Shapes with gaps, no alpha, no gradient: a band or a gradient looks like a vignette. A fixed size in `docs/sizes.md`, because `metersToSteps` does not fit a part at the camera.
- **Motion:** none in version 1 (`drawCached`). Version 2: tips that move 1 fine pixel in steps with the wind, and parallax of about 1.5 to 2 times the camera speed in the tour.
- **Off** in the Globe view and in the screenshot tool by default (its own cases), so the old screenshots stay the same.

## Risks

- The bottom plants cover the walkers at the screen edges for 2 to 3 seconds.
- Dark branches on the bright summer beach look heavy: summer has no top branches.
- The canvas uses `object-fit: cover`: a frame drawn in the canvas corners vanishes on an upright phone. Anchor it to the part that shows.

## Version 1 as built (2026-12-11)

Where the build differs from the spec above, and why. The code: `src/background/foreground/`; how it works: [code-notes.md](code-notes.md).

- **Height:** first no plant was taller than a person (Alp: "the plants shouldn't be bigger than people, obviously"), and the frame covered only 1 to 1.6% of the screen. Alp then asked for more (2026-12-11: "it's just too little right now, both below and above ... we would need a little bit more"). Now the plants are 1.45 times the size at the front edge, as if closer to the camera: the tallest is 1.6 m, 22.5 steps, about 1.5 times a person on the path, and the bottom corners reach about y 160 at the edge, not 125. The top left comes down to y 72. The top right has only the top bough and ends above y 34, so the northern lights and the dusk sky stay clear, as the spec asks. Dense leaves read as dark smears, so the leaves are small, on short stalks, with sky between them. The frame covers about 2.5 to 5.5% of the screen in the forests and parks (winter 5.5%, spring 3.0%, autumn 2.9%, the mild winter park 2.5%), 3.3% in the rainforest, 0.6 to 1% at the beach, the lake and the bay, and almost nothing at the harbour: less than the 10 to 12% of the spec.
- **Bottom corners (2026-12-11, second pass):** Alp found the first ones flat ("it looks still a lil bit bad"). Now each corner is a row of round clumps that overlap: a solid heart, and blades that fan out of it with gaps, so the top is ragged and the ground shows between the blades. The tall plants of the scene stand out of the clumps: ferns with leaflets on alternate sides, a dandelion gone to seed, cattails, lyme grass with seed heads like ears of wheat, plantain leaves with ribs, big leaves with ribs (one split like a monstera), bracken, a broken blade, a stone with a pine cone, dry leaves, a shell and pebbles, a small spruce. Two more dark tones give depth: a near tone for the leaves closest to the camera, and an edge light (the sky on some blade tips, the veins of the near leaves). Small details are pixel pictures at 1 or 2 fine pixels. The cover stays about the same (spring 3.1 to 3.0%, winter 5.7 to 5.5%: the gaps take away a bit of the old flat mass).
- **Down to the screen edge:** the heart of every clump reaches the bottom row of the screen, so no ground shows under the frame (Alp: "blacks should go all the way down"). Two causes showed a line of the scene under the plants: the winter snow mound reached the bottom edge in a light color (now the snow lies on top of dark clumps), and the shown area was rounded in to fine pixels, so on a window that is not 16:9 (a browser with its bars) the bottom corners ended up to 1 fine pixel above the screen edge (now it is rounded out). A unit test checks the bottom row of each kind.
- **Color:** the scene's darkest plant color mixed 70% toward a near-black blue. The tint is the sky tint made 70% darker, not a mix toward the darkest sky band: the cache needs day colors that do not change with the sky, and the light pink tint of dawn made the frame light. At night 40% black goes over it, so it stays darker than the top of the night sky. Snow on boughs is the scene's snow mixed 35% toward the shadow color: at half brightness it looked grey.
- **Rim light:** one warm orange for all skies, not the horizon band: coloring the rim again in each frame cost about 3 ms in the slowest frame of a fast dusk.
- **Joins:** a corner sinks out over the screen edge within 48 steps of the middle of a join, and the corner of the new scene comes back in, so nothing pops and nothing fades.
- **Screenshots:** the frame is on in the screenshot tool too, so most cases changed once. The case `frame-off-autumn-day` (`?frame=off`) keeps the old look.
