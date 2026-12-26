# Meanwhile

The real Earth with live open cameras. Plain JavaScript modules, three.js and Vite. `PLAN.md` holds the open work, `docs/decisions.md` the decisions, `devlog/README.md` the road.

- One file does one job, and stays short enough to read in one go. `src/globe/` holds the globe and the hand that turns it, with `earth/` (the land, its light and its sharp parts), `sky/` (the sun, the moon and the stars) and `dots/` (the cameras on it), `src/cameras/` knows the cameras (`camera-lists.js` loads all lists and says which dots show, `world/` the chosen ones, one file for each part of the world, and a folder for a source with many: `finland/`, `japan/`, `alps/`, and `roads/` for the road cameras), `src/places/` the names of the world, `src/search/` finds them (`search-box.js` is what people see), `src/screen/` shows the text and buttons, `src/saved/` keeps the cameras that the visitor saved, `src/data/` asks the open services, `src/windy/` the webcams of Windy, through `windy/worker.js`, that runs on a server.
- `src/films/films.js` holds the best live videos, `more-films.json` the plain ones that fill the globe. After a change of any list: `node tools/count-lists.js`.
- Every source stands in `docs/sources.md` with its license, and in the app next to its picture.
- Tests never ask a live service: they use the saved answers in `tests/saved-answers/`. Only the tools that load or check cameras ask the real ones.
- `demo-pages.json` has the pages for a live demo. Change it with the pages.
