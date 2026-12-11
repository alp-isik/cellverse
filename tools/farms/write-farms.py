# Writes the farm pictures (farm_pictures.py) and the farm styles (farm_styles.py) into
# src/background/places/farm-pictures.js.
#   python tools/farms/write-farms.py
# Needs Pillow (pip install pillow), like the landmark tool. Check the look first with preview-farms.py.
import json
from pathlib import Path

from farm_pictures import make_all_pictures
from farm_styles import FARM_STYLES

OUTPUT_FILE = (
    Path(__file__).resolve().parents[2] / 'src' / 'background' / 'places' / 'farm-pictures.js'
)

HEADER = """// The farm buildings in the fields, drawn in our own style, one character per fine pixel (half a grid
// step), like the landmarks. Each building is seen at an angle from the left: the gable end in full
// light, the long side with the roof sloping back. The letters are roles: L lit gable wall, W long
// wall, S shade, E corner board, T trim, V verge, Q ridge, R roof, K eaves, w window, D house door,
// H barn door, C chimney, F foundation, G shutter, X Y Z silo (middle, lit, shade), O silo dome.
// FARM_STYLES gives the colors of the roles for each style (see places/farms.js for which place gets
// which style).
// Made by tools/farms/write-farms.py: change the pictures or the colors there, then run it again.
"""


def to_js(value, indent):
    # JSON is valid JavaScript. None becomes null, True and False become true and false.
    return json.dumps(value, indent=2, ensure_ascii=False).replace('\n', '\n' + indent)


pictures = make_all_pictures()
text = HEADER
text += 'export const FARM_PICTURES = ' + to_js(pictures, '') + ';\n\n'
text += 'export const FARM_STYLES = ' + to_js(FARM_STYLES, '') + ';\n'
OUTPUT_FILE.write_text(text, encoding='utf-8', newline='\n')
print(f'{len(pictures)} sizes and {len(FARM_STYLES)} styles written to {OUTPUT_FILE}')
