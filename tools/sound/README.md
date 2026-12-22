# Sound tools

`node tools/sound/measure-sound.js` works out how the lake sounds in 6 moments (a calm noon, wind, rain, a storm, a summer night, snow), faster than the clock and without a speaker, and prints how loud each is, how its power lies between low and high tones, and how much life it has. With a folder behind it, it writes a WAV file of each moment to listen to.

## A recording for the lake

Water, wind, rain and thunder are made in code (`src/painted/sound/synth.js`). What lives needs a real recording, with the license CC0:

1. Look up the name of the voice in `VOICES` in `src/painted/sound/recordings.js`, like `owl` or `ducks`.
2. Put the file into `src/painted/sound/recordings/` with that name: `owl.ogg`, `ducks.mp3`. The page finds it by itself.
3. Listen to it in its moment. The volume, the gaps and the hours stand next to the name.
