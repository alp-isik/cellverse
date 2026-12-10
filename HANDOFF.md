# Handoff: the afk run of 2026-12-10

The `afk` branch holds the work of an `/afk` run. Review it before new work on this project:

1. Read the report below and answer "Needs you".
2. Try the demo.
3. Merge `afk` into `main` (the steps under "Branches" in the `commit-push` skill), remove this file and the "Review the afk branch" line in `PLAN.md`, then delete the branch here and on GitHub.

Pictures named `~/afk-logs/...` are only on the desktop PC.

**Needs you:**
1. Display modes sort and the dark frame (PLAN Open feedback): both say "plan first, then your yes". Not started. My pick: the modes sort next, as you described it (keep Mosaic, Pixel, ASCII, Dots; drop Blocks; one brightness rule; hide controls that do nothing).
2. Pines on the North Sea and Baltic dunes (the second half of the beach trees line): which places? A rule like "cold winter + sandy coast" needs a sand-coast fact we do not have. My pick: wait, until the land data has a coast type.
3. A big city with a city in front, not farms (PLAN): a big new drawing in every season and join. Plan first? My pick: yes, plan it with you before the build.
4. The seated couple: sits 20 s in the middle of each scene, every round (about every 70 s). More often, less often, or only now and then? My pick: keep it, look at it first.
5. Rotate hint (PLAN idea): today it floats over the page top, and one CSS rule moves the clock down when it would cover the place name. In the page flow it needs no such rule, but the clock moves down about 40 px on every upright screen while the hint shows. My pick: keep it floating.

**What you see now:**
- Rain: puddles are wide flat pools that mirror the sky, with wet mud and drops (ed55290).
- Butterflies: real kinds per scene, wings that beat and fold, they land on a flower and rest (40d20b4).
- The older couple stops in the middle of each scene: on the bench, seen from behind, or standing to look at the view (353f4aa).
- Istanbul-like coasts (mild winter, hot dry summer) get a stone pine on the beach (91e7b03).
- Review fixes: the couple walks in front of the tulips and the path light; no butterfly on the bench; puddle drops past the pool (f570b52).

**Demo:** `npm start` in cellverse, then http://localhost:5173.
- `?weather=rain&season=autumn`: the puddles on the path.
- `?season=spring&hour=12`: the butterflies; wait about 10 s to see one land on a flower.
- `?season=autumn&hour=12`: wait for the older couple (grey-haired pair): they walk up behind the bench and sit.
- `?climate=wet&season=summer&hour=12`: the stone pine on the beach.
- Devlog entries 45 to 48 have before/after pictures.

**Decisions I made:**
- Butterfly kinds per scene: brimstone, small white, peacock (spring); common blue, small tortoiseshell, small white (summer lake); brimstone, small white, small tortoiseshell (bay); morpho, sulphur, julia (rainforest) (40d20b4).
- Only the older couple sits, not "a walker" at random; the stop is at the same moment in every scene, so the walkers still hand over in the joins. Without a bench, or in falling snow, they stand (353f4aa).
- Stone pine rule: Köppen Csa (warmest month 22 °C or more, driest summer month under 40 mm and a third of the wettest winter month). ?climate=wet got Istanbul's ERA5 rain (91e7b03).
- After /simplify the seated couple is half a step lower (metersToSteps rounding) (2052a96).
- The slope up to the bench is 6 steps, not 12: steeper, but in front of the tulips and the light (f570b52).

**Skipped and not checked:**
- Bench drag in edit mode (?edit): the couple still sits at the old bench spot, and the old bench shape is cut out of them. Edit mode is a dev tool; the fix reads the bench model box each frame.
- City search: Tab out of the box leaves the search open, and Escape closes it all (the WAI-ARIA example closes only the list). A focusout that closes it is small; not done, because it changes how the search behaves.
- A weather change to snow while the couple sits makes them jump to the path (rare).
- Not checked on a phone.
- All 195 screenshots on the final afk state (86e7bf6): 0 script errors.
- npm run speed, main against afk (04:20, a main worktree in the scratchpad, removed after): the same within noise, 0.8 to 5 ms a frame in every case.

**Ideas:**
- A shared positive-modulo helper in math.js: about 8 copies of ((a % b) + b) % b.
- Cache the puddles (drawn each frame in rain, also before this run).

Closed 04:09.

Ideas built (after close; the pull-the-lever review still ran, and Cellverse is separate):
- [x] wrap helper (a13160a): wrap(value, length) in drawing/math.js, used in 7 files. climate.js keeps its own copy (it loads no drawing code; math.js loads the canvas). Checked: 237 tests, build, 9 screenshots same pixels.
- [x] City search as a real combobox (86e7bf6, a PLAN idea from the 2026-12-09 review): role=combobox, listbox, options out of the Tab order, aria-activedescendant. Who: a screen reader user hears the list and the marked city. Checked: 238 tests (1 new, failed before), build, 18 UI tests, Chrome accessibility tree with a fake geocoding answer (nothing sent out).
- Cellverse closed again: a fresh agent reviewed the 2 after-close commits. No bugs. Fixed in ce7c20e: the empty search message was display:none, so a screen reader could miss its first text; a failed search kept the old list clickable; 1 missed wrap; the header comment; 3 tests (1 failed before). Checked: 241 tests, build, Chrome (same form height, status in the accessibility tree), all 195 screenshots 0 errors. Left: Tab out of the search leaves it open, and Escape closes the whole search (the APG closes only the list): your choice, under Skipped; wrap stays in math.js (climate.js keeps its copy).
- [-] Rotate hint in the page flow (PLAN idea): skipped. In the flow it pushes the clock down about 40 px on every upright screen, and #clock-container is 90vh, so the page would scroll: a look change for you (Needs you 5).
- [-] Keyboard moves in the edit mode (PLAN idea): skipped. Edit mode is a dev tool (?edit); no visitor gains.
- [-] Puddle cache: skipped. The puddles cost microseconds per frame (simplify agent), so a cache adds code and no speed a user can feel.
