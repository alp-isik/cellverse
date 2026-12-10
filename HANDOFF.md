# Handoff: afk run on Cellverse

Review this branch before new work here. After the merge, remove this file and the "review the `afk` branch" line in `PLAN.md`.

Run: desktop, started 2026-12-10 21:52, running

## Now

Task 1: commit the fixes of the review that the chat made before the run (they were not committed yet), one commit per job. Next step: wait for the UI and docs agents, then run `npm test` (PowerShell), `npm run build` and `npm run test:ui`, and commit by job.

## Tasks

1. [ ] Commit the review fixes made before the run: sun date, farms at night in the joins, farm walls, land 404, weather gaps, saved names and climate, screenshot run names, cloud shadows on the ground, people thin out by the hour, Singapore by the sea, mild winter puddles once, deploy rights, location rounded to 100 m.
2. [ ] UI fixes (agent): city search Enter (1), `?season=` date (4), tour status line (5), place name contrast (10), panel grey (11), reduced motion (12), long place names (13), canvas label (14), sliders, tabs and keys (15), tab hover, 60 fps while the day runs fast.
3. [ ] Docs fixes (agent): plan reshape (22), README for a hiring reader (23), README errors (24), Node version (16), license decision (27), devlog and quotes (29).
4. [ ] Layout and code shape (17-21) with `/tidy-github cellverse` part C: one commit per move.
5. [ ] Close: `/simplify`, all checks, a fresh `/code-review`, the report.
