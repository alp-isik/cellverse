# afk run handoff

Review this branch before new work. After the merge, remove this file and the "First: review the `afk` branch" line in `PLAN.md`.

Run: desktop (MWAI-GAME-COMP), started 2026-12-11 01:14, running.

## Now

Closing the project. Step 1 (`/simplify`) is done and committed. Next: all checks (`npm run lint`, `npm test`, `npm run test:ui`, `npm run build`, browser), a fresh agent runs `/code-review` on `main...afk`, then the report below.

## Tasks

Decided work from `PLAN.md`, in its order. The items with "plan first", the climate grid (waits for the CDS account) and Alp's own checks are skipped.

1. [x] The Globe view. G or the View row shows the Earth from space: real land, sea and big lakes, the day and night line of the shown time, city lights at night, a dot on the place, drag to turn. Checked: 13 new unit tests, UI tests, 4 new screenshot cases, Mosaic mode, Chrome with no console errors. Speed: 3.6 ms for a new picture, about 0 ms while nothing changes.
2. [x] Speed pass, part 1. A still join caches its faded sides as one picture: 24 to 17 ms a frame on a 4x slowed processor, the same pixels in all 38 join screenshots. New speed cases for a fast dusk show the rest of the problem (see Needs you).
3. [x] Cloud shadows shade what stands in them: trees, the bench, flat parts like the path, people and the dog, on a sunny day with clouds. Checked: 12 new screenshot cases (a cloudy midday per season at 3 moments), only the parts in the shade change; speed the same on a clear day (about 1.1 ms). Left: the 2 trees in each join are not models, so they are not shaded.
4. [x] The sky follows the camera: the northern lights fade in and out with the winter ground during a slide and in the tour, and the bird kind follows the scene in view. Checked: 3 new unit tests; at rest the screenshots are the same, and the joins next to winter now show the lights at half strength (before, a winter click showed them at once over summer). The sky colors still jump with the date (see PLAN.md).
5. [x] Houses that cut trees: checked, nothing to fix. The cabin is the only building model in a scene and overlaps no tree box; the mild winter park has no house; the skyline stands in front of the far forest by design.
6. [x] ESLint with the recommended rules: `npm run lint` and a step in CI (`.github/workflows/test.yml`). It found 5 unused `error` names in `catch`, now plain `catch {`. The same 3 packages as pull-the-lever: `eslint`, `@eslint/js`, `globals`.

## Notes for the report

- Needs you: add lint to the checks in the project's `CLAUDE.md` (a rule change). Proposed: in How to test, "Code that does not change the look: `npm run build`, `npm run lint` and `npm test`", and "CI runs `npm run format:check` and `npm run lint`, so run `npm run format` and `npm run lint` before a commit."

- Needs you: the dusk hitch. Through dawn and dusk the colors change once a minute, and about 85 caches draw again: 91 ms in autumn and 142 ms in winter on a 4x slowed processor (a stutter once a minute; at a fast day, in every frame). Options: (A) draw each cache once in day colors and lay the tint over the copy, one fill per frame: removes the redraws, but the mountain snow gets a smaller tint, so it needs its own layer, and every screenshot changes a little; (B) spread the redraws over frames: no stutter, but on a slow device some parts lag the others by many frames at a fast dusk; (C) fewer color steps: fewer stutters at the real speed, none fixed at a fast day. My pick: A, as its own planned task, because only A gives 60 frames a second at a fast dusk.

- Needs you: download Natural Earth populated places (public domain, about 1 MB, from the natural-earth-vector repo on GitHub) for a full city lights list. The run may not download files.
- Needs you: the `/afk` hook did not mark this chat when `/afk` was typed in VS Code (2nd time). Fix in `claude-config` (`skills/afk/alp-is-back.js`): the prompt there may not start with `/afk`.
- Decision: in the Globe view the arrow keys still move the hour (so the day and night line moves), and a drag turns the globe. The place shows 35 degrees above the middle, so the clock does not cover its dot.
- Not checked: screenshots of the scenes before and after (no "before" run of `main`); the scene code path did not change, and the unit and UI tests pass.
- Simplify (4 review agents): fixed a cache that did not follow a moved part (`getCachedCanvas` now resizes when its area changes, so a cloud-shaded model is right after a drag in the edit mode); edge trees now keep their cloud shade in front of the people; the shade caches are named after the scene, so the edit mode reaches them; one PNG reader for the land files and the world map (`core/grey-png.js`); one cover-scale function; the globe view table builds in 7.6 ms instead of 13.5 ms (only during a vertical drag). 209 screenshots unchanged.
- Skipped from simplify: the globe redraw at a fast time-lapse (3.6 ms, fine); a promise in place of the 50 ms poll in the screenshot tool's world-map wait (tool only); `getCloudShadows` worked out once per person (small).
- Ideas: desert and steppe colors on the globe from the offline climate grid (rain per cell); snow cover in winter; clouds from the weather.
