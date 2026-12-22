// The sound of the place, on the page: it is off until somebody turns it on, and follows the picture (see
// sound/soundscape.js for what sounds, and sound/recordings.js for what lives there).

import { getHoot } from "./life/critters.js";
import { makeSoundscape } from "./sound/soundscape.js";

const VOLUME = 0.7;
const FADE_SECONDS = 1.6;

let audio = null;
let main = null;
let soundscape = null;
let isOn = false;

function start() {
  audio = new AudioContext();
  main = audio.createGain();
  main.gain.value = 0;
  // A soft limit, so many sounds at once never get harsh.
  const limit = audio.createDynamicsCompressor();
  main.connect(limit).connect(audio.destination);
  soundscape = makeSoundscape(audio, main);
}

export function isSoundOn() {
  return isOn;
}

export function setSoundOn(value) {
  isOn = value;
  if (value && audio === null) {
    start();
  }
  if (audio === null) {
    return;
  }
  audio.resume();
  main.gain.setTargetAtTime(value ? VOLUME : 0, audio.currentTime, FADE_SECONDS / 3);
  if (!value) {
    setTimeout(() => !isOn && audio.suspend(), FADE_SECONDS * 1500);
  }
}

// Follows the picture: the same wind as the leaves, the same rain, the same night. state and info: what the painted view
// shows (see painted-state.js and draw in engine/scene.js). info.sounds: how its water sounds now, leaves: how many of them
// rustle there, and cicadas: how loud they sing. isSilentNight: no crickets live there.
// water: { lake } is how loud the recording of small waves on pebbles plays, about 0 to 1, for a calm shore of stones or
// sand. Any other water is made in code: { volume, hertz, deep }. With no water, none is heard. Without
// sounds, it is the lake park. A drawn scene and the globe are quiet: state is null.
export function playSound(state, info = null) {
  if (!isOn || audio === null) {
    return;
  }
  if (state === null) {
    soundscape.silence(audio.currentTime);
    return;
  }
  // The next picture is on its way: the sound goes on as it is.
  if (info === null) {
    return;
  }
  soundscape.update(state, info, audio.currentTime, getHoot(state.time));
}
