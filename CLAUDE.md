# Postcard Earth

A quiet window to a real place, as it is right now: painted landscapes with the real time, sun, moon, weather and season of any place, and one small menu. Plain HTML, CSS and JavaScript modules, run with Vite.

**Goal:** a world as true to life as a painting allows, that is easy to pick up again: clear code, one rule for each job.

The app was called Cellverse until 2026-12-23. Two storage keys keep that name, so nobody loses what the browser saved (`docs/code-notes.md`), and the old address sends people on (the repo `alp-isik.github.io`).

| Where                    | What                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `PLAN.md`                | Open work, ideas, decisions with why                                                                       |
| `docs/code-notes.md`     | Where each part of the code is, and how it works. Read the first part                                      |
| `docs/painted-views.md`  | How a new place is made, step by step, with the rules for the art and motion                               |
| `docs/features.md`       | Which place shows what and when, and what happens with the location                                        |
| `docs/usage.md`          | The menu, the keys and the values in the address                                                           |
| `docs/places.md`         | Cities to paint next, and the sight of each one                                                            |
| `tools/<name>/README.md` | How the data, the sounds and the screenshots are made                                                      |
| `devlog/README.md`       | How it grew                                                                                                |
| `demo-pages.json`        | About 8 good places for a live demo. Change it when a new place comes in                                   |
| `media/`                 | The pictures of the README. `globe.gif` and `tour.gif` are linked from outside this repo: keep their names |

## The look

- **True to nature:** an effect shows only where and when it really happens. The menu offers only the weather that can happen at the place.
- **Weather is separate from the season:** a clear winter day has no falling snow.
- **Reflection only on water**, never on land.
- **The places are empty:** nothing walks or drives by. What moves is compared with a film of the real thing.
- **The title** stands in the lower left corner of every view, on every screen: the time without seconds, the place and the weather. The seconds show on hover, focus or a tap. At most one extra line at a time, by its order (`ui/title-extra.js`).
- **One small menu** in the lower right corner, closed at the start, that hides itself. One page: scene, time, season, weather, and behind More what few people use. One Back to now. Speeds: Pause, Real, 1 min/s, 10 min/s, 1 h/s, no 2x or 5x. A control that does nothing at a place or on the globe is not there.
- **An upright screen** shows the middle of the picture, with a small rotate hint that can be closed. No forced rotation.
- **Text** on the picture uses the font of the title, Jost (`public/fonts/jost/`), and so do the menu and all other boxes.

## Rules that break things when you forget them

- **Made by a tool:** change the tool in `tools/`, never these files: `world/globe/city-lights.js`, `ui/zone-countries.js`, all art and `.json` lists in `src/painted/`, and all of `public/land/`, `climate/`, `waves/`, `globe/`, `icons/` and `link/`.
- **Load order:** a `const` worked out while a file loads must come from a file that loaded already, or the page stops with "before initialization". Functions may import in a loop. To change another file's variable, call its setter.
- **Time:** read the hour and the month only through `getCurrentHour` and `toShownTime`, never `getHours()`, so they follow the shown time zone.
- **Motion:** never multiply the time by something that changes, like the wind. More: `docs/painted-views.md`, "Rules for everything that moves".
- **Long lists of points or colors** need a `// prettier-ignore` line above them, or Prettier puts each number on a line of its own.
- **Tests and tools never ask a live service:** they use saved answers. The free services have strict limits.

## Run and test

`npm start` or the VS Code task "Start Postcard Earth". A plain file or Live Server does not work.

Check as much as the change needs:

- **Docs:** `npm run format:check`.
- **Code that keeps the look:** `npm run lint`, `npm test`, `npm run build`. For drawing code also all screenshots: 0 may differ.
- **A look change:** screenshots of the cases it touches, before and after, and one crop. A big one, or one that could slow the drawing: all of them, and `npm run speed`.
- **The title, the menu, the keys or the styles:** `npm run test:ui` (a real Chrome, about 2 minutes).

The commands:

- Screenshots: `node tools/screenshots/take-screenshots.js before`, then `after`, then `node tools/screenshots/compare-screenshots.js before after`. Parts of names pick cases: `after painted-fjord,title`. More: `tools/screenshots/README.md`.
- Pictures of the README: `npm run readme:pictures`. Pictures of a link: `node tools/screenshots/take-link-pictures.js`.
- Speed: `npm run speed`, with `--slow` for a slow processor, `--only=fjord` for one view, and `--no-card` for a PC without a graphics card.
- `node tools/world-check/film.js` films a view and finds jumps.
- `npm run format` before a commit: CI checks the format and the lint. Python tools: `ruff check tools` and `ruff format tools`.
- Vitest finds no tests when the path starts with a small `c:`: go to the folder with a capital `C:`.
- `npm test` runs in plain Node. "document is not defined" or "window is not defined" in a new test: its first line is `// @vitest-environment jsdom`.
- `tests/setup.js` gives jsdom a stand-in canvas, and fails a test that asks a host other than localhost.

## Upkeep

- **Devlog:** the newest day on top, one entry for a day or a theme: a title a person understands, 1 to 3 short lines on what changed for the visitor, and one small picture only when the look changed (`devlog/images/`, named after what it shows).
- **Plan:** open work only. A done item goes.
- **This repo is public:** only the product goes in it.
