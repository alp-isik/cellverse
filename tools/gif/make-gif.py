# Puts the frames from take-gif-frames.js together into media/globe.gif or media/tour.gif.
#   python tools/gif/make-gif.py globe     (or tour)
# It needs Python with Pillow (free, the HPND license): pip install pillow

import sys
from pathlib import Path

from PIL import Image

TOOL_DIR = Path(__file__).resolve().parent
FRAMES_DIR = TOOL_DIR / 'out'
MEDIA_DIR = TOOL_DIR.parent.parent / 'media'
WIDTH = 480
# colors: at most 256 for each frame. The dark globe looks the same with 128, and the file gets half as heavy.
GIFS = {
    'globe': {'ms_per_frame': 170, 'colors': 128},
    'tour': {'ms_per_frame': 260, 'colors': 256},
}


# Pillow picks the best colors for each frame.
def read_frame(file, colors):
    frame = Image.open(file).convert('RGB')
    small = frame.resize((WIDTH, frame.height * WIDTH // frame.width), Image.Resampling.LANCZOS)
    return small.quantize(colors=colors)


def main():
    name = sys.argv[1] if len(sys.argv) > 1 else ''
    if name not in GIFS:
        print('Which one? python tools/gif/make-gif.py globe, or tour')
        return
    frame_files = sorted(FRAMES_DIR.glob('frame-*.png'))
    if len(frame_files) == 0:
        print('No frames. Run first: node tools/gif/take-gif-frames.js ' + name)
        return
    frames = [read_frame(file, GIFS[name]['colors']) for file in frame_files]
    gif_file = MEDIA_DIR / f'{name}.gif'
    frames[0].save(
        gif_file,
        save_all=True,
        append_images=frames[1:],
        duration=GIFS[name]['ms_per_frame'],
        loop=0,
        optimize=True,
    )
    size_mb = gif_file.stat().st_size / 1024 / 1024
    print(f'{len(frames)} frames in {gif_file}, {size_mb:.1f} MB')


main()
