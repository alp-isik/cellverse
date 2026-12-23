// The sound of the place, on the page: it is off until somebody turns it on, and follows the picture (see
// sound/soundscape.js for what sounds, and sound/recordings.js for what lives there).

import { getHoot } from "./lake-engine/life/critters.js";
import { makeSoundscape } from "./sound/soundscape.js";

// The sound is a quiet guest: this is how loud all of it is together. A storm stays far under a calm video.
const VOLUME = 0.2;
// A soft limit before it brings loud and quiet closer together, so a quiet lake is not lost.
const LIMIT = { threshold: -50, knee: 20, ratio: 3, attack: 0.02, release: 0.6 };
const FADE_SECONDS = 1.6;

let audio = null;
let main = null;
let soundscape = null;
let isOn = false;
let isWaking = false;

function start() {
  audio = new AudioContext();
  main = audio.createGain();
  main.gain.value = 0;
  const limit = audio.createDynamicsCompressor();
  for (const [name, value] of Object.entries(LIMIT)) {
    limit[name].value = value;
  }
  limit.connect(main).connect(audio.destination);
  soundscape = makeSoundscape(audio, limit);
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
    // A thunder on its way must not wait for the sound to come back.
    soundscape.silence(audio.currentTime);
    setTimeout(() => !isOn && audio.suspend(), FADE_SECONDS * 1500);
  }
}

// The system can stop the sound, like for a call. Then it starts again as soon as the browser lets it: a no is asked again with the
// next picture.
async function wakeAudio() {
  if (audio.state === "running" || isWaking) {
    return;
  }
  isWaking = true;
  try {
    await audio.resume();
  } catch {
    // Not yet.
  }
  isWaking = false;
}

// Follows the picture: the same wind as the leaves, the same rain, the same night. state and info: what the painted view
// shows (see painted-state.js and draw in lake-engine/scene.js). info.sounds: what is heard in the view, each from 0 to about 1:
// leaves, lake (small waves on a calm shore of stones or sand), surf and waterfall. isSilentNight: no crickets live there.
// What a view does not name is not heard. Without sounds, it is the lake park. A plain sky and the globe are quiet: state
// is null.
export function playSound(state, info = null) {
  if (!isOn || audio === null) {
    return;
  }
  wakeAudio();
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
