# Full detail in every window size: plan and review

The line numbers are from before the files were split (devlog entry 74). Search for the name instead.

## Plan: 0. Today

- The canvas is always 640 x 360 (`canvas.js`). CSS stretches it with `object-fit: cover` (`styles/page.css` `#background, #cells`).
- One canvas pixel is `max(W/640, H/360)` CSS px (`getCoverScale`). This is a whole number of device pixels only by luck.
- `--fine-pixel` in `styles/page.css` copies the same formula for the clock and the text.
- The world is a ring of scenes. Each scene is 320 steps wide and each join is 160 (`WORLD_SPACING` 480). The camera's left edge is on the scene's left edge (`world-view.js drawWorld`). At rest only 1 piece is drawn.
- `WIDTH` has 2 meanings: the width of a scene in the world (about 70 uses), and the width of the screen (about 25 uses). The plan splits them first.

## Plan: 1. Files that use the fixed size, grouped by what changes

A. The fit and the canvas

- `src/world/drawing/canvas.js`: `WIDTH`, `HEIGHT`, `VIEW_TOP`, the 640 x 360 canvas, `getCoverScale`, `makeLayer`, `drawOnLayer`, `drawLayerAt`, the default area of `getCachedCanvas`.
- New `src/world/drawing/screen-fit.js` (pure function) and `tests/screen-fit.test.js`.
- `src/world/frame-loop.js`: `putWorldOnScreen` (`VIEW_TOP`, the fill above the world with `WIDTH`). Applies a new size at the start of a frame.
- `src/styles/page.css`: `object-fit: cover` on `#background, #cells`, and `--fine-pixel: max(100vw / 640, 100vh / 360)`.
- `src/ui/look.js`: `getScreenWidth` (cover scale).
- `src/world/globe/globe.js`: `getCoverScale` in `turnGlobeBy`, `getShownCanvasSize`, `getGlobeSpot`. The star field is made once. The view table key has no canvas size.
- `src/core/test-values.js`: the new `?view=`.
- `index.html`: maybe `viewport-fit=cover` (choice H).

B. The camera and the pieces

- `world/world-view.js`: camera left x, `getPiecesNear` (fixed index -1 to +1), the skip test against `WIDTH`, `skyLayer = makeLayer()`, layers keyed by scene name.
- `world/layout.js`: `WORLD_SPACING = WIDTH + JOIN_WIDTH` (rename only).
- `foreground/foreground-frame.js`: `getSceneAtScreenX` (camera left x).

C. The sky: x on the screen, y in the world

- `sky/sky-colors.js` (bands 0 to `HORIZON_Y` across `WIDTH`), `drawing/shapes.js` (`drawBands` default `toX`), `sky/stars.js` (60 rows from `VIEW_TOP`, x 80 to `WIDTH - 40`, shooting star), `sky/sun.js` (arc x 20 to `WIDTH - 20`), `sky/clouds.js` (loop `WIDTH + 50`), `sky/northern-lights.js`, `life/birds.js`, `city/balloons.js`, `weather/thunder.js` (bolt start), `weather/cloud-shadows.js` (already uses `sky.offsetX`).

D. In front of the camera (screen x and y)

- `weather/rain.js`, `weather/snow.js`, `weather/hail.js` (`LAND_TOP_Y`, `LAND_BOTTOM_Y`), `weather/fog.js` (`SCREEN_HORIZON_Y`), `weather/thunder.js` (flash), `drawing/falling.js` (width as an argument: snow on screen, leaves in the world), `core/math.js` (`makeRandomPoints` x over `WIDTH`).

E. The foreground frame (design grid 320 x 180, plus its place on the screen)

- `foreground/foreground-frame.js`: `CORNERS`, `getShownArea`, `getCornerPlace`, `JOIN_MIDDLE_X`, rim light side `lightPosition.x < WIDTH / 2`.
- `frame-shapes.js` (`FOOT_Y = HEIGHT + 1`, `columnX`), `frame-kinds.js`, `bottom-plants.js`: become `FRAME_WIDTH`, `FRAME_HEIGHT`, no pixel change.

F. Scene width only (rename `WIDTH` to `SCENE_WIDTH`): drawing/ (haze, mountains, trees, walk-path, water), city/skyline.js, life/ (insects, land-animals, water-animals, people), world/ (boat, joins), all seasons/, tests/walkers.test.js.

G. Front ground: `WORLD_HEIGHT` as the bottom of a fill (only if step 4): canvas.js layers and cache; plants/grass.js 66-70, water.js 34, far-fields.js 65; ground fills of autumn 150-154, desert 224-248, harbour 167-206, winter 259-265, summer 203-205; world/joins.js 88, 224, 350, 363; weather/cloud-shadows.js 73; life/people.js 234, 607. Seeded point ranges and `metersToSteps(m, WORLD_HEIGHT)` in frame-shapes.js stay at 188, so 16:9 stays byte for byte.

H. Tools and tests: `tools/screenshots/take-screenshots.js` (a device scale per case), `tools/speed/time-frames.js` (`--screens`), `tests/foreground-frame.test.js`. `tools/gif/take-gif-frames.js` needs no change.

I. Docs: `CLAUDE.md` (Grid, Screens), `docs/code-notes.md`, `docs/usage.md` (`?view=`), `PLAN.md`, devlog.

## Plan: 2. The scale rule (all in device pixels)

- Wd, Hd: the window in device pixels. `ResizeObserver` with `device-pixel-content-box`; fallback `round(innerWidth * devicePixelRatio)` (Safari; iOS DPR is whole).
- k_near = round(sqrt(Wd * Hd / (640 * 360))).
- k_safe = floor(min(Wd / 320, Hd / 300)): the middle 160 x 150 steps always fit.
- k = max(1, min(k_near, k_safe)): device pixels per canvas pixel.
- canvas.width = min(1280, 2 * ceil(Wd / (2k))). canvas.height = 2 * ceil(Hd / (2k)).
- CSS size = canvas size * k / dpr. Offset = cut or bar / 2, rounded to whole device pixels, / dpr. Cut at most 2k - 1 device px.
- `--fine-pixel` = k / dpr CSS px, set by the script.
- Vertical: e = rows - 180. Rows below world row 188: g = e < 0 ? max(-8, e/3) : min(16, e/4), rounded to a fine pixel. Rows above: e - g. viewTop = 8 - (e - g), may be below 0.
- Horizontal: camera centered on the scene. Left x = position * 480 + (320 - columns) / 2.

| Window                                                    | Device px   | Today           | k_near / k_safe / k | Canvas           | Steps shown | Top / bottom | CSS px per fine px |
| --------------------------------------------------------- | ----------- | --------------- | ------------------- | ---------------- | ----------- | ------------ | ------------------ |
| 4K at 150%, Chrome page 3200 x 1799 (DPR 1.2 at 80% zoom) | 3840 x 2159 | 6.0, 320 x 180  | 6/6/6               | 640 x 360        | 320 x 180   | 0/0          | 5                  |
| 2560 x 1600 laptop, maximized                             | 2560 x 1344 | 4.0, 320 x 168  | 4/4/4               | 640 x 336        | 320 x 168   | -8/-4        | 2.67               |
| 1920 x 1080 maximized                                     | 1920 x 945  | 3.0, 320 x 158  | 3/3/3               | 640 x 316        | 320 x 158   | -15/-7       | 3                  |
| 1920 x 1080 F11                                           | 1920 x 1080 | 3.0, 320 x 180  | 3/3/3               | 640 x 360        | 320 x 180   | 0/0          | 3                  |
| 1366 x 768 maximized                                      | 1366 x 633  | 2.13, 320 x 148 | 2/2/2               | 684 x 318        | 342 x 159   | -14/-7       | 2                  |
| iPhone 16 Pro Max upright                                 | 1320 x 2868 | 7.97, 83 x 180  | 4/4/4               | 330 x 718        | 165 x 359   | +163/+16     | 1.33               |
| iPhone 16 Pro Max sideways                                | 2868 x 1320 | 4.48, 320 x 147 | 4/4/4               | 718 x 330        | 359 x 165   | -10/-5       | 1.33               |
| iPad Air 11 upright                                       | 1640 x 2360 | 6.56, 125 x 180 | 4/5/4               | 410 x 590        | 205 x 295   | +99/+16      | 2                  |
| iPad Air 11 sideways                                      | 2360 x 1640 | 4.56, 259 x 180 | 4/5/4               | 590 x 410        | 295 x 205   | +19/+6       | 2                  |
| 34" ultrawide                                             | 3440 x 1305 | 5.38, 320 x 121 | 4/4/4               | 860 x 328        | 430 x 164   | -11/-5       | 4                  |
| 49" 32:9                                                  | 5120 x 1305 | 8.0, 320 x 82   | 5/4/4               | 1280 x 328 (cap) | 640 x 164   | -11/-5       | 4                  |
| Portrait monitor                                          | 1080 x 1785 | 4.96, 109 x 180 | 3/3/3               | 360 x 596        | 180 x 298   | +102/+16     | 3                  |

1920 x 1080 and 1280 x 720 at DPR 1 give exactly 640 x 360: the default screenshot cases must stay byte for byte the same.

## Plan: 3. What fills the extra room, and the limits

- Wider: more world to the sides. Ring 480 steps per scene; view capped at 640 steps. 342 wide shows 11 steps of each join, 430 shows 55, 640 both whole joins. Narrow windows cut the sides evenly. Pieces come from the visible range (left - 48 to right + 48).
- Taller: today's 8 sky bands keep their rows; above world row 0 more bands of the same height toward a darker zenith, then flat (D). Stars fill the high sky. Clouds, sun and moon arc heights, aurora and balloons keep their rows. Up to 16 rows of front ground (step 4); frame bottom corners stay on the screen bottom.
- Cuts: only short, wide windows, at most 8 rows at the bottom (world row 180 always shows), the rest off the top. Worst case world rows 30 to 180. Less than today's cuts.
- Limits: 640 steps wide, then black bars. No cap on tall. A 1-scene ring on a wide window shows the winter-winter join for the first time.

## Plan: 4. Steps (each leaves the app working; build, lint, test after each)

0. Test cases first: screenshot cases with `scale` (fit-4k, fit-laptop-2560, fit-1080-maximized, fit-1366, iPhone and iPad both ways, ultrawide, 32:9, portrait monitor; noon plus some night, snow, fog, globe). Headless Chrome min width 512: upright iPhone as 512 x 1112 at 2.578125. Speed tool `--screens`. Take `before` and the speed baseline.
1. Split the names, no pixel change: `SCENE_WIDTH`; screen behind `getScreen()` returning `{ columns: 320, rows: 180, viewTop: 8 }`; remove `WIDTH`/`HEIGHT` exports so the build finds every use; `FRAME_WIDTH`/`FRAME_HEIGHT`; no top-level const from `getScreen()` (fog and hail constants become functions). All screenshots 0 changed.
2. World and screen parts follow any size behind `?view=430x164` (CSS still cover): `setScreenSize` at frame start; camera centered; pieces from visible range; layers keyed by ring position; sky layer as wide as the screen; sun arc 20 to columns - 20 (E); clouds, birds, balloons loop over columns + 50; stars, clouds, balloons repeat per 320-column tile with a new seed per tile (tile 0 keeps today's seed); rain and snow tile; fog and hail use `HORIZON_Y - viewTop`; frame corners at canvas corners, corner scene at center +- min(columns/2, 160) (I); globe uses canvas size, star field remade on resize, size in the view table key, one helper `getCssPixelsPerFinePixel()`. Checks: defaults 0 changed; `?view=` cases 430x164, 640x164, 342x159, 165x180, a join, snow, fog, hail, flash, globe, transition 1.33; speed with `?view=`.
3. Taller sky: viewTop below 0, new bands, stars in the high sky, tilt fill uses the top color. Checks `?view=165x359`, `205x295` day, dusk, night, aurora, transition.
4. Front ground (if picked, C): `LAYER_HEIGHT = WORLD_HEIGHT + 16`; group G fills to the layer bottom; seeded ranges stay at 188; light texture with new seeds; joins too. Checks: defaults 0 changed, `?view=320x220` for 14 scenes and 2 joins, speed (layers 8.5% taller).
5. The fit goes live: `getScreenFit(Wd, Hd)` unit-tested with the table; measure window, listen to resize and a `matchMedia` resolution change; apply at frame start; set canvas CSS size, place and `--fine-pixel`; `styles/page.css` drops `object-fit: cover` (keep old `--fine-pixel` as fallback); `getCoverScale` gone; `?view=` stays. Checks: unit, UI, all screenshots (1080/720 cases 0 changed), a pixel-grid check (each color run a multiple of k at DPR 1.2, 1.5, 3), speed, by hand (1080p, 1440p, 4K at 150%, drag edge, zoom 80-125%, other monitor, iPhone and iPad).
6. Docs: Grid and Screens rules in CLAUDE.md, a safe-band look rule (scene x 80 to 240, world rows 30 to 180), code-notes, usage, PLAN, devlog.

## Plan: 5. Risks

1. Cost: a window wider than 320 steps draws both joins at rest (3 pieces). Measure in step 2; if slow, draw only the visible strip.
2. Frame corners sink when the screen edge is within 48 steps of a join middle (384-576 wide). Center +- 160 rule fixes it.
3. Fractional DPR: one canvas row 1 device pixel thicker. Place from device pixel values; pixel-grid check.
4. Load order: removed exports make the build find every use.
5. Resize mid-frame resets the context: apply at frame start only.
6. Same scene twice on one screen: key layers by ring position; check winter-winter self-join with an Antarctica place.
7. Repeated pattern on wide screens: new seed per tile for still parts.
8. Headless min width 512: fractional scale.
9. `styles/page.css` is being edited by another change: step 5 last.

## Plan: Open choices (recommendation first)

- A. Scale rule: nearest size (k_near with safe band). Other: never cut (k = floor(Hd / 352)): 1080p maximized drops to k = 2 (art a third smaller), 1366 x 768 to k = 1 (tiny art, 3x the area to draw).
- B. Safe band 160 x 150 steps, bottom cut at most 8 (at 156 rows a 1080p window with a bookmarks bar jumps to k = 2).
- C. Front ground: 1/4 of the extra rows, at most 16. Simpler: all extra to the sky, skip step 4.
- D. High sky: more bands toward a darker zenith, then flat. Others: one flat color, or stretched bands.
- E. Sun and moon arc across the shown width. Other: fixed over the middle 320.
- F. Clock and text follow `--fine-pixel`: upright iPhone clock from about 414 to 253 CSS px wide. Keep one grid and check on a real phone.
- G. Very wide: cap at 640 steps, then black bars.
- H. Later: `viewport-fit=cover` with safe-area padding.
- I. Frame corners on wide screens: scene at center +- 160.
- J. Keep `?view=` after step 5: yes.

## Review (2026-12-16): go with changes

The review below was checked with a test page in headless Chrome and the plan's math for 25 more windows. Step 0 makes that test page again as a kept tool.

The core idea is right and I proved it: a canvas that follows the window, with CSS size = canvas size x k / DPR, gives exactly k device pixels per canvas pixel in Chrome at DPR 1.2, 1.5, 2.625 and 3. (DPR = device pixels per CSS pixel.) The code claims and line numbers in the plan are almost all correct. But the plan is not ready to build: its test tooling cannot see the real result, two choices (F and B) hide regressions, step 2 is too big, and about a third of the work can be cut from the first version.

What I ran (no repo file changed):

Not checked: Safari, Firefox, a real graphics card, a real phone.

### Findings, worst first

#### 1. The planned tests cannot see the real fit (proved)

Playwright's `deviceScaleFactor` is an emulated scale, and Chrome does not treat it like a real one.

- `ResizeObserver` with `device-pixel-content-box`, the plan's first measure (section 2), returns CSS pixels there: 3200 x 1799 at scale 1.2, 440 x 956 at scale 3. The rule then picks k = 5 on the "4K" case, with 640 device pixels of black on the right, and k = 1 on the phone.
- With the fallback (`innerWidth * devicePixelRatio`) the canvas box snaps to CSS pixels, not device pixels. Scale 3 with k = 4 (the iPhone row): 2 rows come out 5 device pixels thick. Scale 2.625: one column 4 wide, one row 2 high. Scales 1.2, 1.25 and 1.5 pass only because the CSS sizes are whole there.
- With a real scale (`--force-device-scale-factor=3` as a Chrome start argument) everything is exact: the box is 1320 x 2868, every run is k.

So the step 0 cases "with scale" and the step 5 pixel-grid check would fail on correct code, or pass on wrong code. The speed tool has the same trap: `tools/speed/time-frames.js:20` uses an emulated 1.2. `startChrome` (`tools/test-browser.js:45-51`) needs a scale argument, one browser per scale.

#### 2. Choice F shrinks the clock and text on every phone, and the table shows only the best phone

The table has one phone, the biggest (1.33 CSS px per fine pixel). Common phones get less:

| Phone (browser viewport)              | k   | CSS px per fine px, today -> plan | Clock width       | Capital letter |
| ------------------------------------- | --- | --------------------------------- | ----------------- | -------------- |
| iPhone 15, Safari, 390 x 664 at DPR 3 | 3   | 1.84 -> 1.00                      | 350 -> 190 CSS px | 13 -> 7 CSS px |
| Android 360 x 680 at DPR 3            | 3   | 1.89 -> 1.00                      | 338 -> 190        | 13 -> 7        |
| Pixel 412 x 785 at DPR 2.625          | 3   | 2.18 -> 1.14                      | 387 -> 217        | 15 -> 8        |
| iPad Air upright, whole screen        | 4   | 3.28 -> 2.00                      | 623 -> 380        | 23 -> 14       |

The phone viewports are typical values, not measured here.

Evidence: `CAPITAL_HEIGHT = 7` (`src/ui/pixel-font.js:119`), the clock is 95 pixels of 2 fine pixels (`src/styles/clock.css`), small text is 1 fine pixel per pixel (`src/styles/page.css`). The place name is a button, so its tap target shrinks too. This is not a "check on a real phone" item. It is a known result, and it needs a rule before step 5: the UI pixel is a whole multiple of the fine pixel (so it stays on the grid), picked for a smallest readable size.

Also: the phone and tablet rows use the whole screen (440 x 956), not what a browser gives (about 440 x 746 in Safari). PLAN.md line 155 asks for sizes "as real users have them". An iPhone on its side in Safari is about 832 x 380 (my estimate), which gives k = 3 and 416 x 190 steps, not the row in the table.

#### 3. Choice B puts a cliff next to the most common windows, and the cost below it is not named

`k_safe = floor(Hd / 300)` drops k at 600, 900 and 1200 device pixels of height.

- 1080p maximized with a bookmarks bar is about 912: 12 pixels above the cliff. At 899: k = 2, 480 x 225 steps, the art a third smaller, the canvas 1.88 times today's area, and both joins drawn at rest.
- 1366 x 768 maximized with a bookmarks bar is about 600: on the cliff. At 599: k = 1, a 1280 x 600 canvas (3.33 times the area), art half the size, 3 pieces drawn, and 43 px black bars on each side because of the 1280 cap. This is the weakest kind of laptop, and PLAN.md line 28 says the joins already take 17 to 28 ms on a slow processor.

Risk 1 names only the 3 pieces. It does not name the bigger canvas, or that the 640-step cap (choice G) is also hit by short, wide windows at a low k. Fix: a lower height band (Hd / 270 gives 135 rows, cliffs at 540 and 810, far from real windows), and add these windows to the table and the speed run. The 160-step width band and the bottom cut of 8 rows are fine.

#### 4. Step 2 is the whole project in one step, and parts are over-built

Step 2 changes the camera, the pieces, the layer keys, the sky layer, 8 sky parts, 5 weather parts, the frame and the globe at once. One "defaults 0 changed" check over all of that cannot say which part broke. Split it (see the changes below).

What can be cut from the first version:

- **Step 4 (front ground)**: about 14 files of ground fills (the plan's group G) and all layers 8.5% taller on every device, for at most 16 rows that only tablets and upright phones see (16 of 359 rows on the iPhone). Send all extra rows to the sky. It can come later without rework, because the split of the rows is one formula.
- **Choice D, the extra sky bands**: the flat fill above the world exists already (`src/world/frame-loop.js:134-138`, made for the globe tilt). Ship flat plus the stars, look at a phone picture, then decide on bands.
- **Tiles with new seeds for clouds and balloons**: step 2 names clouds twice, "loop over columns + 50" and "repeat per 320-column tile". Tiles break moving parts: a cloud that wraps in its own tile vanishes at the seam (`getCloudX`, `src/world/sky/clouds.js:94-97`). Tiles only for still points (stars, rain, snow). Moving parts get one loop over the shown width.
- A simpler sky rule the plan misses: keep sky x in today's 320-wide space, centered on the screen. Then every window up to 320 steps wide is a plain crop, and stars, clouds, balloons and the aurora need no change. Only wide windows add tiles, and only the sun and moon arc (choice E) and the bird trip use the shown width.

#### 5. `#cells` (the display modes) is not in the plan

Step 5 drops `object-fit: cover` from `#background, #cells` (`src/styles/page.css`). But `#cells` often has another shape than the canvas: `getGridSize` floors (`src/cells/cell-math.js:5-7`), so 640 wide at cell 3 is 213 columns, 639 pixels. Without `cover` it stretches unevenly. The plan lists only `getScreenWidth` in `look.js`. Say what box `#cells` gets (I suggest columns x cell x k / DPR, so a cell is a whole number of device pixels) and what shows in the rest strip. Add display-mode cases at a size that is not 640 x 360.

#### 6. "Layers keyed by ring position" does not fix risk 6

`getRingIndex` wraps by the ring length (`src/world/camera.js:77-79`). In a ring of 1 scene every copy has ring position 0, and in a ring of 2 a wide view shows index i - 1 and i + 1, the same position. Both copies would share one layer, drawn for one `offsetX` only (`world-view.js:130-146`), so the second copy gets the wrong reflection. The raw index as key grows without end in a tour. Key by the index wrapped over a length that is at least the number of pieces on screen (a multiple of the ring length, 3 or more). Test rings of 1 and 2 scenes, not only winter-winter.

#### 7. Resize details that are missing

- **A new size must force a full drawing in the same screen frame.** Setting `canvas.width` clears the canvas and its transform (`canvas.js:21-25`). A still scene draws at 30 a second (`frame-loop.js:249`), so a skipped frame shows black. The frames in between reuse old layers (`frame-loop.js:255-258`): with a new size the sky layer is the wrong size.
- **Simpler than listeners:** read the size at the start of each screen frame and compare. No `resize` or `matchMedia` listener, and risk 5 is gone. The `ResizeObserver` only stores its last box.
- **Leak:** `drawBands` names its cache by its x range (`src/world/drawing/shapes.js:84`). With `toX` = the screen width, a window drag makes one cache canvas per width, never freed. Give the sky bands one fixed name.
- **Globe:** the plan names the star field and the view table. `imageData` (`globe.js:824-826`), `fadeCanvas` (`864-868`) and `pictureKey` (`831-846`) also hold the old size.
- **Sky layer height:** step 3 puts stars above world row 0, but the sky layer is a world layer, 188 rows from row 0 (`canvas.js:63-70`). Say that it gets taller.
- **The probe element is not named.** After step 5 the canvas has its own size, so the observer needs another element (a fixed `inset: 0` box).
- **The fallback can be 1 device pixel off** when the CSS width is not whole (a maximized window at DPR 1.5 is 1706.67 CSS px wide). Round up, so the result is a 1 px cut, never a black line.
- **First paint:** the old `--fine-pixel` formula stays as fallback, so on a phone the text is drawn about twice too big until the module runs. Set the value before the first paint.

#### 8. The table has small errors, and the rounding rule is not fixed

- Row 1: k_safe is 7, not 6 (floor(min(3840 / 320, 2159 / 300))). k = 6 is right.
- Top / bottom: the text says "rounded to a fine pixel", the table uses whole steps toward zero. By the text, 1920 x 945 is -14.5 / -7.5 (table: -15 / -7), 3440 x 1305 and 5120 x 1305 are -10.5 / -5.5 (table: -11 / -5), iPad sideways is +18.5 / +6.5 or +19 / +6. Pick whole steps: then `viewTop` is whole, and fog rows and band tops stay on steps.
- All other cells I recomputed are right: the DPR 1.2 row (6, 640 x 360), the DPR 1.5 laptop (4, 640 x 336, -8 / -4, 2.67), the iPhone (4/4/4, 330 x 718, 165 x 359, +163 / +16, 1.33), 1366 (2, 684 x 318), both iPads, both ultrawides, the portrait monitor, and 1920 x 1080 and 1280 x 720 giving 640 x 360.

The unit test takes its values from this table, so fix the table first.

#### 9. Smaller points

- **"Headless Chrome min width 512" is not true now.** A 440 x 956 viewport gives `innerWidth` 440 in my run, and the tool has 390 x 844 cases already (`tools/screenshots/take-screenshots.js:265, 373`). The 512 comes from an old comment (`take-screenshots.js:297-299`). Use real phone sizes and fix the comment.
- `columnX` is in `bottom-plants.js:32`, not `frame-shapes.js`. `frame-shapes.js` has `fromEdge` (`63-68`).
- Docs missing from list I: `README.md:26`, `docs/features.md:25`, `docs/frame-study.md:15, 41`, `tools/screenshots/README.md`.
- The UI tests (`tests/ui/`) are not in list H. Their phone cases (320 x 568) get a 1 px fine pixel.
- Group G (only if step 4 comes back) misses the floor of the falling leaves and petals: `autumn.js:259`, `spring.js:381`.
- Safari on a Mac keeps `devicePixelRatio` at 2 when the page is zoomed, so the fallback is wrong there. Same as today, no step back. Name it.
- The canvas can be up to 2k - 1 device pixels bigger than the window. Check that this adds no scroll or zoom on a phone, or put it in a fixed box with `overflow: hidden`.
- The rotate hint and the "Screens" rule still hold (an upright phone shows 160 to 200 of 320 steps).

### What is right

- Sections 0 and 1 match the code: `canvas.js:10-25, 63-70, 109-116`, `world-view.js:28, 131, 150-172, 178, 192`, `foreground-frame.js:53-76, 84-86, 106-113, 258`, `frame-loop.js:127-138`, `globe.js:226, 250-253, 529-540, 546-553, 557-576`, `styles/page.css:5, 41-51`, `look.js:59-61`. All line numbers in group G are exact.
- Step 1 (split `WIDTH`, remove the exports so the build finds every use) is the right safety net: 46 files use `WIDTH`. The build catches a missing export, Vitest does not, so the 2 test files need a search by hand.
- The even canvas size keeps the centered camera on whole fine pixels.
- The area rule keeps the canvas near today's size (0.8 to 1.2 times) in every row where k_safe does not bite. Finding 3 has the rows where it does.

### Changes I would make to the plan

1. **Step 0, add:** the spike page as a kept tool; `startChrome(scale)` with `--force-device-scale-factor`; real phone sizes, no 512 trick; more rows in the table: 1366 x 600, 1920 x 912, 1920 x 870, iPhone 15 in Safari, Android 360 x 680, Pixel at 2.625, iPhone on its side in Safari; the fixed table. Open the spike in real Chrome at 80% and 100% zoom on the 4K screen, and on a real phone, before any refactor.
2. **Decide F and B before the build.** F can be seen today without code: set `--fine-pixel: 1px` in DevTools at 390 x 844.
3. **Split step 2** into 4 commits, each with its own screenshot compare: (a) the world: centered camera, pieces by range, layer keys, sky layer width; (b) the sky parts; (c) the parts in front: weather and frame; (d) the globe.
4. **Step 3:** flat high sky (the code is there) plus stars. Bands later, if it looks dull.
5. **Cut step 4.** Note it in PLAN.md under Later.
6. **Step 5, add:** the `#cells` box, the UI pixel rule, the forced drawing on a new size, the size read at frame start, the probe element, the band cache name, the globe buffers.
7. **Step 6, add** the 4 missing docs and the old comment.
8. **Optional order:** go live right after step 2 with the rows capped at 188 (one `max` in the rule: k at least ceil(Hd / 376)). Desktop and laptop get the value at once, and the risky CSS part is tested on real screens before the tall sky is built. Cost: one line that step 3 removes.

### The open choices

- **A. Nearest size: agree.** It is the cheapest rule that keeps the drawing cost. Its weak point is k_safe, see B.
- **B. Safe band: change the height.** 160 steps of width and the bottom cut of 8: agree. 150 rows: no, the cliff sits at 600 and 900 device pixels. Use about 135 rows.
- **C. Front ground: take the simpler one.** All extra rows to the sky, skip step 4.
- **D. High sky: start flat,** not with more bands. Stars in the high sky: yes, needed.
- **E. Sun and moon arc across the shown width: agree.** With a fixed arc a phone loses the sun for about 40% of the day. 16:9 does not change.
- **F. Clock and text follow `--fine-pixel`: disagree as written.** See finding 2. One grid, yes. One size, no: a whole multiple of the fine pixel.
- **G. Cap at 640 steps, then black bars: agree,** once B no longer pushes short windows into it.
- **H. `viewport-fit=cover` later: agree.** But measure the phone rows as a browser shows them.
- **I. Frame corner scene at center +- 160: agree.** It is required: without it the corners are sunk at rest from 384 to 576 steps.
- **J. Keep `?view=`: until step 5 yes, after it no.** A window of 2C x 2R device pixels at DPR 1 gives the same canvas (k = 1) for every view in the plan's checks, so the tools can set the window and test the real rule. `?view=` would be a second path, and the plan does not say what the CSS does under it once `cover` is gone. Keep it only if a big picture for the eye is wanted.
