# Handoff: afk run on Cellverse

Review this branch before new work here. After the merge, remove this file and the "review the `afk` branch" line in `PLAN.md`.

Run: desktop, started 2026-12-10 21:52, running

## Now

Task 4: the layout moves of `/tidy-github cellverse` part C. The proposal of the scan agent has 20 items in a safe order (item 1: dead code and exact copies, item 2: one ground drawer, item 3: one SHORE_Y, ...). Next step: before item 1, take screenshots `node tools/screenshots/take-screenshots.js layout-before`, then do item 1, run `npm test` (PowerShell), `npm run build`, screenshots `layout-after` and compare: all must be the same.

## Tasks

1. [x] The review fixes made in the chat before the run, with tests that failed first (commit 3134511, together with task 2: they share camera.js and demo.js).
2. [x] UI fixes by an agent: city search Enter (1), `?season=` date (4), tour status line (5), place name outline (10), panel grey (11), reduced motion incl. lightning (12), long place names (13), canvas label (14), sliders, tabs and Keys button (15), tab hover, 60 fps while the day runs fast (commit 3134511).
3. [x] Docs fixes by an agent, checked: plan reshape (22), README for a hiring reader (23), README errors (24), Node version (16), license decision (27), devlog and quotes (29).
4. [ ] Layout and code shape (17-21) with `/tidy-github cellverse` part C: one commit per item.
5. [ ] Close: `/simplify`, all checks, a fresh `/code-review`, the report.
