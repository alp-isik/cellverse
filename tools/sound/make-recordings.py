"""Cuts the sounds of src/painted/sound/recordings/ out of the original recordings.

The originals stay out of git: they are big. README.md says who made them and where they are. Put them
in one folder. Each name starts with its number on Freesound, as the download gives it:
  python tools/sound/make-recordings.py <folder>
  python tools/sound/make-recordings.py <folder> ducks rain-light
It needs ffmpeg. A second run gives the same files.

A loop gets a folder with one file, loop.mp3. Its end runs into its start, and LOOP_MARGIN seconds of
the same circle stand before and after it, so the silence that an MP3 adds never gets into the loop.
A call (a hoot, a quack) is a file of its own: 1.mp3, 2.mp3 and so on.
"""

import subprocess
import sys
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parents[2] / 'src' / 'painted' / 'sound' / 'recordings'
RATE = 44100
# See LOOP_MARGIN in src/painted/sound/soundscape.js: the same number.
LOOP_MARGIN = 0.25
# How loud each kind is, in dB under full: a loop as a whole, a call in its loudest 0.4 seconds.
LOOP_LEVEL = -27
CALL_LEVEL = -20
CALL_WINDOW = 0.4
# Only these tones count for the level, so a rumble or a hiss that nobody hears does not.
LEVEL_TONES = (200, 8000)
HIGHEST_PEAK = -1.5
# All files have one channel: the page plays a loop at 2 places at once, left and right, and puts a call
# where its animal is. Rain is all noise, and a low bitrate makes noise gurgle, so a loop gets more.
LOOP_BITRATE = '96k'
CALL_BITRATE = '64k'
# How many samples flatten_tones looks at in one go, and how many tones on each side of a tone.
FLAT_WINDOW = 1024
FLAT_REACH = 14
FADE_IN = 0.12
FADE_OUT = 0.5

# filters: what ffmpeg does to the original. loop: (start, seconds, seconds of the seam), and the seam
# comes after the loop in the original. calls: (from, to) in seconds, with an end that fades in fade
# seconds, and a start that takes rise seconds. is_flat: see flatten_tones.
RECORDINGS = {
    # The rumble goes, and a thin tone at 9.4 kHz. The noise of the microphone gets quieter between the
    # waves. The glug of the pebbles is turned down and made flat, and a hiss at 8.5 kHz. So are the biggest
    # waves: they were 20 dB over the others.
    'water': {
        'source': '464799',
        'filters': 'highpass=f=260:poles=2,bandreject=f=9360:width_type=h:width=700,lowpass=f=15000,'
        'afftdn=nr=8:nf=-62:gs=12,agate=threshold=-53dB:ratio=2:range=0.2:attack=15:release=350:knee=6,'
        'equalizer=f=750:width_type=o:width=1.8:g=-9,'
        'equalizer=f=8500:width_type=o:width=0.8:g=-6,volume=18dB,'
        'acompressor=threshold=-32dB:ratio=4:attack=4:release=250:knee=6,'
        'alimiter=limit=0.08:attack=4:release=60:level=0',
        'is_flat': True,
        'loop': (43, 44, 3),
    },
    'rain-light': {
        'source': '572429',
        'filters': 'highpass=f=150,highshelf=f=6000:g=-3,volume=24dB,alimiter=limit=0.4:attack=2:release=40:level=0',
        'loop': (12, 20, 3),
    },
    'rain-heavy': {
        'source': '572429',
        'filters': 'highpass=f=150,highshelf=f=6000:g=-3,volume=10dB,alimiter=limit=0.4:attack=2:release=40:level=0',
        'loop': (196, 20, 3),
    },
    # A deep rumble of the microphone goes, and the leaves hiss less.
    'wind': {
        'source': '662575',
        'filters': 'highpass=f=170:poles=2,highpass=f=170:poles=2,highshelf=f=4500:g=-6,lowpass=f=12000',
        'loop': (12, 20, 4),
    },
    # A ship hums at 90 to 150 Hz, and a thin tone at 293 Hz.
    'surf': {
        'source': '124405',
        'filters': 'highpass=f=230:poles=2,highpass=f=230:poles=2,bandreject=f=293:width_type=h:width=14',
        'loop': (40, 22, 4),
    },
    # Single drops hit the microphone: they are turned down.
    'waterfall': {
        'source': '321886',
        'filters': 'highpass=f=80,alimiter=limit=0.16:attack=1:release=40:level=0',
        'loop': (1, 13, 3),
    },
    # 4 rolls. The deep tones that only shake a speaker are turned down, and the hiss over the thunder goes. The
    # claps are softer, so nobody jumps. A horn sounds at 72, 141, 158 and 168 seconds.
    'thunder': {
        'source': '717890',
        'filters': 'highpass=f=80:poles=2,lowshelf=f=190:g=-15,lowpass=f=1200:poles=2,'
        'acompressor=threshold=-34dB:ratio=3:attack=8:release=300:knee=6,'
        'volume=8dB,alimiter=limit=0.12:attack=5:release=120:level=0',
        'calls': [(2, 13.5), (24.5, 35), (104, 114.5), (185, 196)],
        'rise': 1.5,
        'fade': 4,
    },
    'crickets': {
        'source': '175020',
        'filters': 'highpass=f=1200',
        'loop': (33, 20, 2),
    },
    'bees': {
        'source': '528265',
        'filters': 'highpass=f=150,lowpass=f=6000',
        'calls': [(2.5, 9.5), (13, 21), (24, 31)],
        'fade': 2,
    },
    'blackbird': {
        'source': '850223',
        'filters': 'highpass=f=1200,lowpass=f=9000,afftdn=nr=8:nf=-60:gs=8',
        'calls': [
            (0.3, 4.8),
            (8.3, 11),
            (16.6, 19),
            (51.3, 53.7),
            (37, 40.2),
            (59, 62.6),
            (74, 77),
        ],
    },
    'small-birds': {
        'source': '346066',
        'filters': 'highpass=f=2000,lowpass=f=12000',
        'calls': [
            (0.7, 4.3),
            (13.2, 16.7),
            (40.1, 45.9),
            (61.8, 65.1),
            (188.5, 190.5),
            (231.8, 235),
        ],
    },
    # A church bell rings at 38 seconds and fades until 55, and a motor hums from 17 to 27.
    'owl': {
        'source': '367964',
        'filters': 'highpass=f=450:poles=2,lowpass=f=5000,afftdn=nr=8:nf=-66:gs=8',
        'calls': [(0.3, 9.6), (59.3, 68.8), (92.7, 101.6), (118.2, 127.2)],
    },
    # Only quacks: ice cracks at 24, 158 and from 311 to 318 seconds.
    'ducks': {
        'source': '842617',
        'filters': 'highpass=f=450:poles=2,lowpass=f=3800:poles=2,afftdn=nr=10:nf=-60:gs=8',
        'calls': [(51.7, 55.2), (108.8, 112), (278.9, 281.6), (291.3, 293.9), (372.2, 375.4)],
    },
    # The frog croaks 3 times. The rest is a rumble and birds.
    'frogs': {
        'source': '278868',
        'filters': 'highpass=f=350:poles=2,lowpass=f=2400:poles=2,afftdn=nr=10:nf=-66:gs=8',
        'calls': [(5.95, 6.75), (9.98, 10.75), (17.15, 17.95)],
        'fade': 0.3,
    },
}


def read_original(folder, number, filters):
    found = list(folder.glob(f'{number}__*'))
    if len(found) != 1:
        sys.exit(f'Found {len(found)} files that start with {number}__ in {folder}, not 1.')
    # The filters run on the whole original, so they have settled before the first cut.
    sound = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', found[0], '-af', filters]
        + ['-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-'],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(sound, np.float32)


def smooth(power):
    """The mean of each tone and its neighbours."""
    sums = np.cumsum(np.concatenate([[0], np.pad(power, FLAT_REACH, mode='edge')]))
    width = 2 * FLAT_REACH + 1
    return (sums[width:] - sums[:-width]) / width


def flatten_tones(samples):
    """Lets no tone stand out over its neighbours. A bubble of air sings one short tone, and many of them
    sound like a gargle. Flat, the same wave is a splash."""
    step = FLAT_WINDOW // 4
    window = np.hanning(FLAT_WINDOW + 1)[:-1]
    flat = np.zeros(len(samples))
    for start in range(0, len(samples) - FLAT_WINDOW, step):
        part = slice(start, start + FLAT_WINDOW)
        tones = np.fft.rfft(samples[part] * window)
        power = np.abs(tones) ** 2 + 1e-15
        # A strong tone lifts the mean around it, so the mean is taken again without its top.
        around = smooth(np.minimum(power, 2 * smooth(power)))
        flat[part] += np.fft.irfft(tones * np.sqrt(np.minimum(1, around / power))) * window
    return flat


def cut(samples, start, end):
    return samples[round(start * RATE) : round(end * RATE)].copy()


def make_loop(samples, start, seconds, seam):
    """What comes after the loop fades out over its start, so its last sample leads into its first."""
    length = round(seconds * RATE)
    fade = round(seam * RATE)
    piece = cut(samples, start, start + seconds + seam)
    # The two are different sounds, so their powers add up, not their heights: a quarter of a circle.
    turn = np.arange(fade) / fade * np.pi / 2
    loop = piece[:length]
    loop[:fade] = loop[:fade] * np.sin(turn) + piece[length:] * np.cos(turn)
    return loop


def add_margin(loop):
    margin = round(LOOP_MARGIN * RATE)
    return np.concatenate([loop[-margin:], loop, loop[:margin]])


def fade_ends(samples, fade_in, fade_out):
    edge = round(fade_in * RATE)
    tail = round(fade_out * RATE)
    samples[:edge] *= np.linspace(0, 1, edge)
    samples[-tail:] *= np.linspace(1, 0, tail) ** 2
    return samples


def to_decibel(value):
    return 20 * np.log10(value)


def get_level(samples, window=None):
    """The level in dB of the loudest window, or of all."""
    tones = np.fft.rfft(samples)
    hertz = np.fft.rfftfreq(len(samples), 1 / RATE)
    tones[(hertz < LEVEL_TONES[0]) | (hertz > LEVEL_TONES[1])] = 0
    power = np.fft.irfft(tones, len(samples)) ** 2
    if window is None:
        return to_decibel(np.sqrt(power.mean()))
    size = round(window * RATE)
    sums = np.cumsum(np.concatenate([[0], power]))
    return to_decibel(np.sqrt((sums[size:] - sums[:-size]).max() / size))


def write_sound(file, samples, bitrate):
    peak = to_decibel(np.abs(samples).max())
    if peak > HIGHEST_PEAK:
        sys.exit(f'{file.name} has a peak of {peak:.1f} dB. Turn down its level or its peaks.')
    file.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE)]
        + ['-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', bitrate]
        + ['-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', file],
        input=samples.astype(np.float32).tobytes(),
        check=True,
    )
    size = file.stat().st_size
    seconds = len(samples) / RATE
    name = f'{file.parent.name}/{file.name}'
    print(f'{name:22}{seconds:6.1f} s{size / 1000:7.0f} kB   peak {peak:6.1f} dB')
    return size


def make_recording(folder, name):
    recording = RECORDINGS[name]
    samples = read_original(folder, recording['source'], recording['filters'])
    if recording.get('is_flat'):
        samples = flatten_tones(samples)
    if 'loop' in recording:
        loop = make_loop(samples, *recording['loop'])
        loop *= 10 ** ((LOOP_LEVEL - get_level(loop)) / 20)
        return write_sound(OUT / name / 'loop.mp3', add_margin(loop), LOOP_BITRATE)
    size = 0
    for number, (start, end) in enumerate(recording['calls'], 1):
        fades = recording.get('rise', FADE_IN), recording.get('fade', FADE_OUT)
        call = fade_ends(cut(samples, start, end), *fades)
        call *= 10 ** ((CALL_LEVEL - get_level(call, CALL_WINDOW)) / 20)
        size += write_sound(OUT / name / f'{number}.mp3', call, CALL_BITRATE)
    return size


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    names = sys.argv[2:] or list(RECORDINGS)
    total = sum(make_recording(Path(sys.argv[1]), name) for name in names)
    print(f'{total / 1e6:.2f} MB')


main()
