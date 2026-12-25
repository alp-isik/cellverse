"""Makes the small maps that the globe shows first, while its big ones are on the way: public/globe/first/.

It reads the maps in public/globe/, so run it after build-earth.py, from the project folder. It needs Pillow:
  python tools/make-first-maps.py
"""

from pathlib import Path

from PIL import Image

MAPS = Path(__file__).resolve().parents[1] / 'public' / 'globe'
# How many times smaller each map is, and its quality.
FIRST = {'earth': (4, 60), 'lights': (4, 60), 'seasons': (4, 70)}

(MAPS / 'first').mkdir(exist_ok=True)
for name, (scale, quality) in FIRST.items():
    big = Image.open(MAPS / f'{name}.webp').convert('RGB')
    small = big.resize((big.width // scale, big.height // scale), Image.Resampling.BOX)
    path = MAPS / 'first' / f'{name}.webp'
    small.save(path, quality=quality, method=6)
    print(
        f'Wrote first/{name}.webp: {small.width} x {small.height}, {path.stat().st_size // 1024} KB'
    )
