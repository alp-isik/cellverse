# Writes the landmark pictures from pictures.py into src/background/places/landmarks.js.
#   python tools/landmarks/write-landmarks.py
# Needs Pillow (pip install pillow), like the GIF tool.
from pathlib import Path

from pictures import LANDMARKS

OUTPUT_FILE = Path(__file__).resolve().parents[2] / 'src' / 'background' / 'places' / 'landmarks.js'

HEADER = """// The landmarks, drawn in our own style, one character per fine pixel (half a grid step). Each landmark
// has its own colors, and "." is empty. The light comes from the left, like in the rest of the scene.
// They stand right of the lake, on the far shore, and rise well above the other buildings, so each one
// is easy to know (see skyline.js). The key is the landmark's name. Which place shows which landmarks
// is in PLACE_LANDMARKS (see skyline.js).
// Made by tools/landmarks/write-landmarks.py: change the pictures there, then run it again.
export const LANDMARKS = {
"""


def wrap_comment(text, indent):
    # Splits a comment into lines of at most 100 characters.
    lines = []
    line = indent + '//'
    for word in text.split():
        if len(line) + 1 + len(word) > 100:
            lines.append(line)
            line = indent + '//'
        line += ' ' + word
    lines.append(line)
    return '\n'.join(lines)


def make_landmark_js(key, draw, description, legend):
    grid, colors = draw()
    rows = grid.rows()
    used = sorted({c for row in rows for c in row if c != '.'})
    if used != sorted(colors) or used != sorted(legend):
        raise ValueError(f'{key}: the characters {used} do not match the colors and the legend')
    legend_text = ', '.join(f'{letter} {meaning}' for letter, meaning in legend.items())
    text = wrap_comment(f'{description} {legend_text}.', '  ') + '\n'
    text += f'  "{key}": {{\n    colors: {{\n'
    for letter, color in colors.items():
        text += f'      {letter}: "{color}",\n'
    text += '    },\n    rows: [\n'
    for row in rows:
        text += f'      "{row}",\n'
    text += '    ],\n  },\n'
    return text


parts = [make_landmark_js(key, *entry) for key, entry in LANDMARKS.items()]
OUTPUT_FILE.write_text(HEADER + ''.join(parts) + '};\n', encoding='utf-8', newline='\n')
print(f'{len(parts)} landmarks written to {OUTPUT_FILE}')
