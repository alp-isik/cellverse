# Draws all landmarks side by side, big, on a plain sky, to check a picture before it goes in the app.
#   python tools/landmarks/preview-landmarks.py preview.png
# The colors are mixed with a far mountain color, like in the app (LANDMARK_COLOR_SHARE in skyline.js).
import sys

from PIL import Image

from grid import hex_rgb, mix
from pictures import LANDMARKS

FAR_MOUNTAIN = hex_rgb('#9fb0dc')
LANDMARK_COLOR_SHARE = 0.85
SKY = (112, 160, 220)
SHORE = (150, 50, 30)
WATER = (90, 140, 200)
SCALE = 5
TILE_WIDTH = 70
TILES_PER_ROW = 4

output_file = sys.argv[1]
# Each tile is as tall as the tallest landmark, with room for the shore under it.
TILE_HEIGHT = max(draw()[0].height for draw, _, _ in LANDMARKS.values()) + 8
tile_rows = (len(LANDMARKS) + TILES_PER_ROW - 1) // TILES_PER_ROW
sheet = Image.new('RGB', (TILE_WIDTH * TILES_PER_ROW, TILE_HEIGHT * tile_rows), SKY)
for index, (draw, _, _) in enumerate(LANDMARKS.values()):
    grid, colors = draw()
    left = (index % TILES_PER_ROW) * TILE_WIDTH + (TILE_WIDTH - grid.width) // 2
    top = (index // TILES_PER_ROW) * TILE_HEIGHT + TILE_HEIGHT - 4 - grid.height
    for y, row in enumerate(grid.rows()):
        for x, letter in enumerate(row):
            if letter != '.':
                sheet.putpixel(
                    (left + x, top + y),
                    mix(FAR_MOUNTAIN, hex_rgb(colors[letter]), LANDMARK_COLOR_SHARE),
                )
    shore_top = (index // TILES_PER_ROW + 1) * TILE_HEIGHT - 4
    for x in range((index % TILES_PER_ROW) * TILE_WIDTH, (index % TILES_PER_ROW + 1) * TILE_WIDTH):
        for y in range(shore_top, shore_top + 4):
            sheet.putpixel((x, y), SHORE if y < shore_top + 2 else WATER)
sheet.resize((sheet.width * SCALE, sheet.height * SCALE), Image.NEAREST).save(output_file)
print(f'{len(LANDMARKS)} landmarks drawn in {output_file}')
