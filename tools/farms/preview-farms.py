# Draws one farm of each style in each size on a field, big, to check the pictures before they go in
# the app. Each row is a style, each column a size from large to tiny.
#   python tools/farms/preview-farms.py preview.png
import sys

from PIL import Image

from farm_pictures import make_all_pictures
from farm_styles import FARM_STYLES

SKY = (150, 186, 224)
FIELD = (150, 180, 100)
SCALE = 4
TILE_WIDTH = 100
TILE_HEIGHT = 40
SIZE_NAMES = ['large', 'medium', 'small', 'tiny']


def hex_rgb(color):
    return tuple(int(color[i : i + 2], 16) for i in (1, 3, 5))


def put_picture(sheet, rows, palette, left, bottom):
    # Puts a picture with its lowest row at bottom, one cell per pixel. Returns its width.
    top = bottom - len(rows)
    for y, row in enumerate(rows):
        for x, letter in enumerate(row):
            if letter in palette:
                sheet.putpixel((left + x, top + y), hex_rgb(palette[letter]))
    return len(rows[0])


def get_house_palette(style):
    palette = dict(style['house'])
    palette.update(style['houseWalls'][0])
    if not style['hasShutters']:
        palette['G'] = palette['W']
    return palette


output_file = sys.argv[1]
pictures = make_all_pictures()
sheet = Image.new('RGB', (TILE_WIDTH * len(SIZE_NAMES), TILE_HEIGHT * len(FARM_STYLES)), SKY)
for row, style in enumerate(FARM_STYLES.values()):
    ground = (row + 1) * TILE_HEIGHT - 4
    for x in range(sheet.width):
        for y in range(ground, ground + 4):
            sheet.putpixel((x, y), FIELD)
    for column, size_name in enumerate(SIZE_NAMES):
        left = column * TILE_WIDTH + 2
        sized = pictures[size_name]
        left += put_picture(sheet, sized['house'], get_house_palette(style), left, ground) + 2
        left += put_picture(sheet, sized[style['barnKind']], style['barn'], left, ground) + 1
        if style['silo'] is not None:
            put_picture(sheet, sized['silo'], style['silo'], left, ground)
sheet = sheet.resize((sheet.width * SCALE, sheet.height * SCALE), Image.NEAREST)
sheet.save(output_file)
print(f'Preview in {output_file}')
