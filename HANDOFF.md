# afk run handoff

Review this branch before new work. After the merge, remove this file and the "First: review the `afk` branch" line in `PLAN.md`.

Run: desktop (MWAI-GAME-COMP), started 2026-12-11 01:14, running.

## Now

Task 1: the Globe view (PLAN.md, Now). Next step: read `docs/code-notes.md` and `src/background/main.js`, then plan the files.

## Tasks

Decided work from `PLAN.md`, in its order. The items with "plan first", the climate grid (waits for the CDS account) and Alp's own checks are skipped.

1. [ ] The Globe view: a tool builds a world map from `public/land/`, a new view draws the turning Earth with the day and night line, city lights and the place dot, G key and a World tab button.
2. [ ] Speed pass: measure with `npm run speed`, fix the biggest cost, measure again.
3. [ ] Cloud shadows shade the trees, the flat parts and the people inside them.
4. [ ] The sky follows the camera in a season slide, not the target season.
5. [ ] Houses that cut trees in the scenes: check the cabin and the mild winter park, fix what overlaps.
6. [ ] ESLint with the recommended rules, `npm run lint`, and a run in CI (Next 3).
