# afk run handoff

Review this branch before new work. After the merge, remove this file and the "First: review the `afk` branch" line in `PLAN.md`.

Run: desktop (MWAI-GAME-COMP), started 2026-12-11 01:14, running.

## Now

Task 2: the speed pass. Next step: run `npm run speed` and `npm run speed -- --slow`, find the biggest cost (the caches that redraw at each color change), fix it, measure again.

## Tasks

Decided work from `PLAN.md`, in its order. The items with "plan first", the climate grid (waits for the CDS account) and Alp's own checks are skipped.

1. [x] The Globe view. G or the View row shows the Earth from space: real land, sea and big lakes, the day and night line of the shown time, city lights at night, a dot on the place, drag to turn. Checked: 13 new unit tests, UI tests, 4 new screenshot cases, Mosaic mode, Chrome with no console errors. Speed: 3.6 ms for a new picture, about 0 ms while nothing changes.
2. [ ] Speed pass: measure with `npm run speed`, fix the biggest cost, measure again.
3. [ ] Cloud shadows shade the trees, the flat parts and the people inside them.
4. [ ] The sky follows the camera in a season slide, not the target season.
5. [ ] Houses that cut trees in the scenes: check the cabin and the mild winter park, fix what overlaps.
6. [ ] ESLint with the recommended rules, `npm run lint`, and a run in CI (Next 3).

## Notes for the report

- Needs you: download Natural Earth populated places (public domain, about 1 MB, from the natural-earth-vector repo on GitHub) for a full city lights list. The run may not download files.
- Needs you: the `/afk` hook did not mark this chat when `/afk` was typed in VS Code (2nd time). Fix in `claude-config` (`skills/afk/alp-is-back.js`): the prompt there may not start with `/afk`.
- Decision: in the Globe view the arrow keys still move the hour (so the day and night line moves), and a drag turns the globe. The place shows 35 degrees above the middle, so the clock does not cover its dot.
- Not checked: screenshots of the scenes before and after (no "before" run of `main`); the scene code path did not change, and the unit and UI tests pass.
- Ideas: desert and steppe colors on the globe from the offline climate grid (rain per cell); snow cover in winter; clouds from the weather.
