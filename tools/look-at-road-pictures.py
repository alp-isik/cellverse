"""Loads one picture of each road camera of a source, once, and measures it. road-pictures.js tells what it is for.

It reads addresses.json in the folder of the source, and writes pictures.json. The pictures stay in pictures/, so a second run asks
only for the ones that are missing. At most 4 requests at once. It needs Pillow:
  python tools/look-at-road-pictures.py <folder>
"""

import json
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from email.utils import parsedate_to_datetime
from pathlib import Path

from PIL import Image, ImageFilter, ImageStat

AT_ONCE = 4
SMALL = (480, 480)


def load(address, file):
    """Keeps the picture, and gives its time. A camera without a picture answers 404."""
    try:
        with urllib.request.urlopen(address, timeout=20) as answer:
            file.write_bytes(answer.read())
            return answer.headers['Last-Modified']
    except (urllib.error.URLError, TimeoutError):
        return None


def measure(file):
    """How large the file is, how wide, how bright, how much light and dark, and how sharp. None when the file is no whole picture."""
    try:
        picture = Image.open(file).convert('L')
    except OSError:
        return None
    width = picture.width
    picture.thumbnail(SMALL)
    light = ImageStat.Stat(picture)
    edges = ImageStat.Stat(picture.filter(ImageFilter.FIND_EDGES))
    return {
        'bytes': file.stat().st_size,
        'width': width,
        'bright': round(light.mean[0]),
        'contrast': round(light.stddev[0]),
        'sharp': round(edges.mean[0], 1),
    }


def look(name, address):
    file = folder / 'pictures' / f'{name.replace("/", "-")}.jpg'
    taken = load(address, file)
    seen = measure(file) if file.exists() else None
    if seen and taken:
        seen['taken'] = parsedate_to_datetime(taken).isoformat()
    return seen


folder = Path(sys.argv[1])
addresses = json.loads((folder / 'addresses.json').read_text('utf8'))
out = folder / 'pictures.json'
found = json.loads(out.read_text('utf8')) if out.exists() else {}
(folder / 'pictures').mkdir(exist_ok=True)
missing = {name: address for name, address in addresses.items() if name not in found}
with ThreadPoolExecutor(AT_ONCE) as pool:
    found |= zip(missing, pool.map(look, missing, missing.values()))
out.write_text(json.dumps(found), 'utf8')
print(f'{sum(1 for seen in found.values() if seen)} of {len(found)} have a picture')
