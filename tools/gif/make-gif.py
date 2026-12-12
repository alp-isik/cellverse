# Puts the frames from take-gif-frames.js together into a GIF at the top of the README.
#   python tools/gif/make-gif.py tour      (or globe)
# It needs Python with Pillow (free, the HPND license): pip install pillow

import sys
from pathlib import Path

from PIL import Image

TOOL_DIR = Path(__file__).resolve().parent
FRAMES_DIR = TOOL_DIR / 'out'
MEDIA_DIR = TOOL_DIR.parent.parent / 'media'
GIF_NAMES = ['tour', 'globe']
# The same speed as FRAMES_PER_SECOND in take-gif-frames.js: 8 frames per second.
MS_PER_FRAME = 125


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in GIF_NAMES:
        print('Say which GIF: tour or globe.')
        return
    gif_file = MEDIA_DIR / f'{sys.argv[1]}.gif'
    frame_files = sorted(FRAMES_DIR.glob('frame-*.png'))
    if len(frame_files) == 0:
        print('No frames. Run first: node tools/gif/take-gif-frames.js')
        return
    # A GIF has at most 256 colors in each frame. Pillow picks the best 256 for each frame.
    frames = [Image.open(file).convert('RGB').quantize(colors=256) for file in frame_files]
    gif_file.parent.mkdir(exist_ok=True)
    frames[0].save(
        gif_file,
        save_all=True,
        append_images=frames[1:],
        duration=MS_PER_FRAME,
        loop=0,
        optimize=True,
    )
    size_mb = gif_file.stat().st_size / 1024 / 1024
    print(f'{len(frames)} frames in {gif_file}, {size_mb:.1f} MB')


main()
