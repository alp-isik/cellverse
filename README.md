# Meanwhile

A calm window on the entire world: the Earth as it is right now, and over 20,000 open cameras to look through.

**Live:** [meanwhile.isik.no](https://meanwhile.isik.no/)

![The globe of Meanwhile: the Earth with its clouds, day and night, and blue dots for the cameras](docs/globe.webp)

![A camera in the app: the red Vermilion Cliffs in Arizona, with the local time and the weather](docs/camera.webp)

Picture in the camera: [PhenoCam Network](https://phenocam.nau.edu/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped, with the words of the app over it.

## What you can do

- **See the Earth of this moment:** day and night, the clouds of yesterday, the city lights, and the sun and the moon where they really are.
- **Press a dot and be there.** Each light blue dot is a live camera or a fresh photo: a volcano, a harbor, a road on the Arctic Circle, the South Pole.
- **Walk from camera to camera** with two arrows, first through the town, then wider and wider.
- **Search** 65,000 places. A place without a camera shows its clock and its weather.
- **Lean back:** play a tour or save your favorites. After 10 quiet seconds the buttons go away.

## The hard parts

- **The globe stands at once.** A first Earth of only 40 KB shows before the fine one. From near, [2,402 small pieces](src/globe/earth/sharp-ground.js) make it sharp, and they come in for the whole window at once. [How the Earth loads](src/globe/earth/earth.js)
- **20,434 cameras, and no two dots touch.** Each dot is as large as the [room around it](src/globe/dots/dot-size.js), and the graphics card does that work. [A test](tests/dot-gaps.test.js) checks all real cameras at five heights.
- **Dead cameras hide themselves, and a broken check cannot empty the globe.** A job looks at all of them once a day. When more than half of a source fails, or more than 5% of everything would go, [it hides nothing new](tools/down-list.js).
- **The secret key never reaches the browser.** The app has no server, but for [one file of 139 lines](windy/worker.js) that adds the key for the webcams of Windy. It answers two kinds of questions, and only for our own pages.

## Run it and test it

You need Node.js 22 (from 22.12) or 24 and newer. No key and no account.

```bash
npm install
npm run dev        # the app with the live cameras
npm run dev:saved  # the same app with saved answers, and no other host is asked
npm test           # all tests, they ask no live service
npm run lint
npm run build
```

Built with plain JavaScript modules, [three.js](https://threejs.org/) and Vite, with no framework. Vitest, ESLint and Prettier check it.

For another moment or place, add this to the address:

- `?view=night` or `?view=62,26,1.9` (latitude, longitude, distance) opens another side of the Earth, and `#rovaniemi-napapiiri` a camera.
- Only with `npm run dev:saved`: `?at=2026-12-25T21:30Z` shows another moment, `?line=slow` (or `fast`) the wait of a real line, `?broken=pictures` (or `weather`, `clouds`, `deep`, `old`) a service that is down, and `?dots=ff7f9f` another color of the dots.

## Find your way in the project

- [What was decided, and why](docs/decisions.md), by topic.
- [What comes next](PLAN.md).
- [How it came to be](devlog/README.md), with pictures.
- [The scripts that make the maps and the lists](docs/tools.md).
- [The small server part for Windy](windy/README.md), and how to get a key of your own for it while you work on the app.

## More to know

- **Where the dots stand:** at volcanoes, on coasts, in national parks, in the Alps, at telescopes and at the South Pole, and along the roads of whole countries. Cameras on the same spot share one dot, and its label says how many there are.
- **Closer still,** more dots come in from the 67,000 webcams of Windy, for the part of the globe in the window. They show the pictures of the last 24 hours.
- **By hand:** drag the globe or throw it, and zoom with the wheel or two fingers. It stays sharp down to about 190 km over the ground.
- **By keyboard:** `/` searches, the arrow keys turn the globe and walk from camera to camera, `+` and `-` zoom, Enter opens the camera in the middle, `R` a random one, `T` plays the tour, `S` saves the camera, `V` changes between all, cameras and live videos, Escape goes back.
- **Nothing starts by itself:** no sound, no video and no jump to another place.

## Your data

No account, no cookie of ours, no counting of visitors. What you save stays in your browser. YouTube gets data only after a yes, and a webcam of Windy loads from windy.com when you open it. **About** in the app says the rest.

## Where it all comes from

More than 50 open sources: weather services, road offices, volcano watchers, observatories and NASA. Each license was read at the source before its pictures came in, and [the list of sources](docs/sources.md) has every name, link and license. The finest land is by [EOX](https://cloudless.eox.at) and contains modified Copernicus Sentinel data 2016. The live videos of YouTube and the webcams of Windy show only in their own players.

## License

© 2026 Alp Işık. All rights reserved. No license, on purpose: you can read the code and learn from it, but not reuse it. The pictures and the data belong to [their sources](docs/sources.md).
