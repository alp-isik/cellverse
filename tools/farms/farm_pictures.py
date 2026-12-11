# The pictures of the farm buildings in the fields (see src/background/drawing/far-fields.js), one
# character per fine pixel (half a grid step), like the landmarks. Each building is seen at an angle from
# the left: the gable end on the left, in full light, and the long side on the right, with the roof
# sloping back to the ridge. The parts are whole cells and mirror around the middle, so every gable,
# door and row of windows is even.
#
# The letters are roles, not colors. Each farm style gives its own colors (see farm_styles.py):
#   L lit gable wall, W long wall, S wall in shade (the right end, under the eaves)
#   E corner board, T trim (window and door frames, the cross on a barn door), V verge (the gable edge)
#   Q roof at the ridge, R roof, K roof at the eaves (dark)
#   w window pane (glows at night), D house door, H barn door, C chimney, F foundation
#   G shutter (a style without shutters gives it the wall color)
#   X silo, Y silo lit, Z silo shade, O silo dome
#   . empty
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'landmarks'))
from grid import Grid

# The sizes of each building for each row of fields, in fine pixels. The rows nearer to us get the
# bigger sizes (see FARM_SIZES in src/background/places/farms.js). gable is the width of the gable end,
# width the long side, wall the wall height, roof the roof height, chimney how far the chimney stands
# above the ridge. pane is a window pane (width, height), door the house door or the barn door, and
# spots where the windows left of the door start on the long side (the right ones mirror them).
SIZES = {
    'large': {
        'house': {
            'gable': 8,
            'width': 28,
            'wall': 11,
            'roof': 8,
            'chimney': 3,
            'pane': (2, 3),
            'door': (2, 6),
            'spots': [2, 7],
        },
        'barn': {
            'gable': 12,
            'width': 32,
            'wall': 13,
            'roof': 10,
            'pane': (2, 2),
            'door': (10, 10),
        },
        'silo': {'width': 6, 'height': 26},
    },
    'medium': {
        'house': {
            'gable': 6,
            'width': 14,
            'wall': 7,
            'roof': 5,
            'chimney': 2,
            'pane': (1, 2),
            'door': (2, 4),
            'spots': [1],
        },
        'barn': {'gable': 8, 'width': 20, 'wall': 8, 'roof': 6, 'pane': None, 'door': (6, 6)},
        'silo': {'width': 4, 'height': 16},
    },
    'small': {
        'house': {
            'gable': 4,
            'width': 10,
            'wall': 5,
            'roof': 3,
            'chimney': 1,
            'pane': (1, 1),
            'door': (2, 2),
            'spots': [2],
        },
        'barn': {'gable': 6, 'width': 14, 'wall': 6, 'roof': 4, 'pane': None, 'door': (4, 4)},
        'silo': {'width': 3, 'height': 10},
    },
    'tiny': {
        'house': {
            'gable': 4,
            'width': 6,
            'wall': 3,
            'roof': 2,
            'chimney': 0,
            'pane': (1, 1),
            'door': None,
            'spots': [1],
        },
        'barn': {'gable': 4, 'width': 10, 'wall': 4, 'roof': 3, 'pane': None, 'door': (2, 2)},
        'silo': {'width': 2, 'height': 7},
    },
}


def gable_half_width(row, rows, gable, gambrel=False):
    # How many cells the gable reaches to each side of its middle at a roof row: 1 at the top, half the
    # gable at the eaves. A gambrel roof widens fast at the top, then slowly: the barn roof of America.
    share = row / max(1, rows - 1)
    if gambrel:
        if share < 0.4:
            share = share / 0.4 * 0.7
        else:
            share = 0.7 + (share - 0.4) / 0.6 * 0.3
    return 1 + round(share * (gable // 2 - 1))


def mirror(x, left, right):
    # The cell that mirrors x between left and right, both included.
    return left + right - x


def put_window(grid, x, y, pane, framed):
    # A window pane at x, y, with a trim frame around it when framed. Returns its width with the frame.
    pane_width, pane_height = pane
    if framed:
        grid.rect(x, y, x + pane_width + 1, y + pane_height + 1, 'T')
        grid.rect(x + 1, y + 1, x + pane_width, y + pane_height, 'w')
        return pane_width + 2
    grid.rect(x, y, x + pane_width - 1, y + pane_height - 1, 'w')
    return pane_width


def draw_body(size, gambrel=False, chimney=0):
    # The gable end, the long side, the roof and the foundation. Returns the grid and where the wall
    # starts (wall_top), so the windows and doors can go on it.
    gable, width, wall, roof = size['gable'], size['width'], size['wall'], size['roof']
    grid = Grid(gable + width + 1, chimney + roof + wall + 1)
    roof_top = chimney
    wall_top = roof_top + roof
    middle = gable // 2

    # The gable end: its wall and its point, in full light, with the verge along both slopes.
    grid.rect(0, wall_top, gable - 1, wall_top + wall - 1, 'L')
    for row in range(roof):
        half = gable_half_width(row, roof, gable, gambrel)
        y = roof_top + row
        grid.rect(middle - half, y, middle + half - 1, y, 'L')
        grid.put(middle - half, y, 'V')

    # The long side, with its right end in shade and the shadow of the eaves under the roof.
    grid.rect(gable, wall_top, gable + width - 1, wall_top + wall - 1, 'W')
    grid.rect(gable + width - 1, wall_top, gable + width - 1, wall_top + wall - 1, 'S')
    grid.rect(gable, wall_top, gable + width - 1, wall_top, 'S')

    # The roof over the long side, seen at an angle: its left edge follows the right slope of the gable,
    # and its right end slopes the same way (Alp, 2026-11-25), so the roof is a parallelogram. At the
    # eaves it reaches a cell past the right end of the wall. The ridge row is lit and the eaves row dark.
    for row in range(roof):
        half = gable_half_width(row, roof, gable, gambrel)
        y = roof_top + row
        left = middle + half - 1
        right = gable + width - (middle - half)
        letter = 'R'
        if row == 0:
            letter = 'Q'
        elif row == roof - 1:
            letter = 'K'
        elif gambrel and row == round(0.4 * (roof - 1)):
            # The break of a gambrel roof, where the steep part starts.
            letter = 'K'
        grid.rect(left + 1, y, right, y, letter)
        grid.put(left, y, 'V')

    # The corner board between the gable and the long side, the corner nearest to us.
    grid.rect(gable, wall_top + 1, gable, wall_top + wall - 1, 'E')

    # The foundation, a row of stone under the walls.
    grid.rect(0, wall_top + wall, gable + width - 1, wall_top + wall, 'F')
    return grid, wall_top


def draw_house(size):
    grid, wall_top = draw_body(size, chimney=size['chimney'])
    gable, width, wall = size['gable'], size['width'], size['wall']
    long_left, long_right = gable, gable + width - 1
    ground = wall_top + wall - 1

    # The chimney stands on the roof, left of the middle of the long side.
    if size['chimney'] > 0:
        chimney_x = gable + width // 3
        grid.rect(chimney_x, 0, chimney_x + 1, size['chimney'] + 1, 'C')

    # The door in the middle of the long side, in a trim frame when there is room.
    pane = size['pane']
    framed = pane is not None and pane[1] >= 2
    if size['door'] is not None:
        door_width, door_height = size['door']
        door_x = gable + (width - door_width) // 2
        if framed:
            grid.rect(door_x - 1, ground - door_height, door_x + door_width, ground, 'T')
        grid.rect(door_x, ground - door_height + 1, door_x + door_width - 1, ground, 'D')

    # The windows of the long side, left of the door and mirrored to the right of it, with shutters
    # (G) on their outer side where the style has shutters.
    if pane is not None:
        window_y = wall_top + max(1, (wall - pane[1]) // 3)
        frame = 2 if framed else 0
        window_width = pane[0] + frame
        for spot in size['spots']:
            x = long_left + spot
            put_window(grid, x, window_y, pane, framed)
            mirrored_x = mirror(x + window_width - 1, long_left, long_right)
            put_window(grid, mirrored_x, window_y, pane, framed)
            if framed:
                grid.rect(x - 1, window_y + 1, x - 1, window_y + pane[1], 'G')
                grid.rect(
                    mirrored_x + window_width,
                    window_y + 1,
                    mirrored_x + window_width,
                    window_y + pane[1],
                    'G',
                )

        # The gable window, in the middle of the gable end, and one more up in its point when there is room.
        gable_pane = (2, pane[1]) if gable >= 6 else (2, 1)
        gable_x = gable // 2 - 1 - (1 if framed else 0)
        put_window(grid, gable_x, window_y, gable_pane, framed)
        if size['roof'] >= 5:
            put_window(grid, gable // 2 - 1, wall_top - size['roof'] // 2, (2, 1), False)
    return grid


def draw_barn(size, gambrel=False):
    grid, wall_top = draw_body(size, gambrel=gambrel)
    gable, width, wall, roof = size['gable'], size['width'], size['wall'], size['roof']
    ground = wall_top + wall - 1

    # The big double door in the middle of the long side: a trim frame, a trim line between the 2 halves,
    # and a brace on each half when it is big enough. A smaller door gets only the line between its halves.
    door_width, door_height = size['door']
    door_x = gable + (width - door_width) // 2
    door_top = ground - door_height + 1
    if door_width >= 4:
        grid.rect(door_x - 1, door_top - 1, door_x + door_width, ground, 'T')
    grid.rect(door_x, door_top, door_x + door_width - 1, ground, 'H')
    if door_width >= 8:
        half = door_width // 2
        grid.rect(door_x + half - 1, door_top, door_x + half, ground, 'T')
        # One brace on each half, from the middle down to the outer corner, so the 2 halves mirror.
        span = half - 1
        for step in range(door_height):
            offset = round(step * (span - 1) / max(1, door_height - 1))
            grid.put(door_x + span - 1 - offset, door_top + step, 'T')
            grid.put(door_x + half + 1 + offset, door_top + step, 'T')
    elif door_width >= 4:
        middle = door_x + door_width // 2
        grid.rect(middle - 1, door_top, middle, ground, 'T')

    # A small window high on each side of the door, mirrored.
    pane = size['pane']
    if pane is not None:
        x = gable + 3
        put_window(grid, x, wall_top + 2, pane, True)
        put_window(
            grid, mirror(x + pane[0] + 1, gable, gable + width - 1), wall_top + 2, pane, True
        )

    # The hay door high in the gable, dark in a trim frame.
    if roof >= 6:
        hay_y = wall_top - roof // 2
        grid.rect(gable // 2 - 2, hay_y, gable // 2 + 1, hay_y + 3, 'T')
        grid.rect(gable // 2 - 1, hay_y + 1, gable // 2, hay_y + 3, 'H')
    return grid


def draw_silo(size):
    # A round metal silo with a dome: lit on the left, in shade on the right, with a band every 4 rows.
    width, height = size['width'], size['height']
    dome = max(1, width // 2)
    grid = Grid(width, height + dome)
    for row in range(dome):
        inset = dome - 1 - row
        grid.rect(inset, row, width - 1 - inset, row, 'O')
    grid.rect(0, dome, width - 1, dome + height - 1, 'X')
    grid.rect(0, dome, 0, dome + height - 1, 'Y')
    grid.rect(width - 1, dome, width - 1, dome + height - 1, 'Z')
    for y in range(dome + 3, dome + height, 4):
        grid.rect(1, y, width - 2, y, 'Z')
    return grid


def make_all_pictures():
    # Every picture by size and kind: { 'large': { 'house': rows, ... }, ... }.
    pictures = {}
    for size_name, sizes in SIZES.items():
        pictures[size_name] = {
            'house': draw_house(sizes['house']).rows(),
            'barn': draw_barn(sizes['barn']).rows(),
            'gambrel': draw_barn(sizes['barn'], gambrel=True).rows(),
            'silo': draw_silo(sizes['silo']).rows(),
        }
    return pictures
