# Sound tools

`node tools/sound/measure-sound.js` works out how the lake sounds in 6 moments (a calm noon, wind, rain, a storm, a summer night, snow), faster than the clock and without a speaker, and prints how loud each is, how its power lies between low and high tones, and how much life it has. With a folder behind it, it writes a WAV file of each moment to listen to.

`python tools/sound/make-recordings.py <folder>` cuts the files of `src/painted/sound/recordings/` out of the originals in that folder. It needs ffmpeg and numpy.

## The recordings

All are from Freesound, with the license CC0. The originals are too big for git: download them from their page, and keep the names.

| Sound                      | Recording                                                                                  | By            |
| -------------------------- | ------------------------------------------------------------------------------------------ | ------------- |
| `water`                    | [Tiny waves lapping](https://freesound.org/people/guyburns/sounds/464799/)                 | guyburns      |
| `rain-light`, `rain-heavy` | [Rain on a lake](https://freesound.org/people/TRP/sounds/572429/)                          | TRP           |
| `wind`                     | [Wind in trees](https://freesound.org/people/alppdcjr12/sounds/662575/)                    | alppdcjr12    |
| `surf`                     | [Sea waves](https://freesound.org/people/keithpeter/sounds/124405/)                        | keithpeter    |
| `waterfall`                | [Waterfall](https://freesound.org/people/nsmusic/sounds/321886/)                           | nsmusic       |
| `thunder`                  | [Thunder, dry, distant, rolling](https://freesound.org/people/TRP/sounds/717890/)          | TRP           |
| `crickets`                 | [Night, field crickets](https://freesound.org/people/sengjinn/sounds/175020/)              | sengjinn      |
| `owl`                      | [Tawny owl in a calm environment](https://freesound.org/people/BlueDelta/sounds/367964/)   | BlueDelta     |
| `blackbird`                | [Blackbird](https://freesound.org/people/robbertbecker/sounds/850223/)                     | robbertbecker |
| `small-birds`              | [Great tit at dawn](https://freesound.org/people/pulswelle/sounds/346066/)                 | pulswelle     |
| `ducks`                    | [Mallards crossing over ice, Karlskrona](https://freesound.org/people/vhio/sounds/842617/) | vhio          |
| `bees`                     | [Many bees flying around](https://freesound.org/people/Audeption/sounds/528265/)           | Audeption     |
| `frogs`                    | [Nature sounds, frog](https://freesound.org/people/Sandermotions/sounds/278868/)           | Sandermotions |

## A new recording

1. Find one with the license CC0. Add its cuts to `RECORDINGS` in `make-recordings.py`, and its row above.
2. An animal: give it a volume, its hours and its gaps in `VOICES` in `src/painted/sound/recordings.js`, with the same name.
3. Any other sound: play it with `setLoop` in `src/painted/sound/soundscape.js`.
4. Run `measure-sound.js`, and listen to it in its moment.
