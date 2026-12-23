"""The windows of a painted city, as lists: each wall with its rows and columns, as they are painted. One window is one
light, and the sort of the house says when it is on (see litWindow in src/painted/whole/shaders/land.js). Places are
pixels of the sheet, as a picture viewer shows them."""

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from whole_painting import SHEET_TOP, narrow, widen

# The same numbers as in src/painted/whole/shaders/land.js.
HOME, OFFICE, HALL, ALWAYS, DARK = 1, 2, 3, 4, 5


@dataclass
class Wall:
    """A wall with a grid of windows. columns: from left to right, rows: from top to bottom, each one (first, last).
    slant: how many pixels the rows sink for each pixel to the right. rails: the columns with a balcony, whose rail hides
    the foot of the window. far: how much weaker its lights are, from 0 to 1. late: how many of its lights never come on.
    cool: rooms with whiter lamps."""

    sort: int
    columns: list
    rows: list
    slant: float = 0
    rails: tuple = ()
    far: float = 0
    late: float = 0
    cool: float = 0
    snaps: int = 2


def steps(first, step, size, count):
    """Windows in even steps: [(first, last)]."""
    return [(first + i * step, first + i * step + size) for i in range(count)]


def get_box(s, column, row, slant, start, dx=0, dy=0):
    (left, right), (top, bottom) = column, row
    sink = slant * (s.x - start)
    return (
        (s.x >= left + dx)
        & (s.x < right + dx)
        & (s.y >= top + dy + sink)
        & (s.y < bottom + dy + sink)
    )


def light_up(p, own, sort, turn, hue, strength):
    """Makes one light of these pixels. turn: when it goes on, from 0 (first) to 1. hue: from 0 (amber) to 1 (white),
    strength: from 0 to 1. Both go into one byte."""
    p.set(own, 'window')
    p.sway[own] = sort / 255
    p.turn[own] = np.clip(turn, 0.02, 0.98)
    p.glow[own] = (round(np.clip(hue, 0, 1) * 15) * 16 + round(np.clip(strength, 0, 1) * 15)) / 255
    p.snow_late[own] = 2


def set_glow(p, own, hue, strength):
    """A picture of a lit hall: each pixel of a light has its own color and strength."""
    glow = np.round(np.clip(hue, 0, 1) * 15) * 16 + np.round(np.clip(strength, 0, 1) * 15)
    p.glow[own] = (glow / 255)[own]


def set_walls(p, s, walls, hidden, seed=7):
    """hidden: what stands before the walls, like trees. Each window moves by a pixel or 2 to where it is painted."""
    random = np.random.default_rng(seed)
    light = p.light
    for wall in walls:
        start = wall.columns[0][0]
        for row in wall.rows:
            floor_turn = random.random()
            for i, column in enumerate(wall.columns):
                foot = min(3, (row[1] - row[0]) * 0.3) if i in wall.rails else 0
                shape = row[0], row[1] - foot
                turn, hue, strength, has_curtain = (
                    random.random(),
                    random.random(),
                    random.random(),
                    random.random() < 0.3 and wall.cool < 0.5,
                )
                box = find_box(s, light, wall, column, shape, start)
                own = box & ~hidden
                if own.sum() < 0.35 * box.sum():
                    continue
                if wall.sort == OFFICE:
                    # A floor is lit as a whole, but some rooms are dark already.
                    turn = floor_turn * 0.86 + 0.12 * turn if turn < 0.8 else 0.3 + 0.7 * turn
                    hue, strength = 0.45 + 0.55 * hue, 0.62 + 0.38 * strength
                else:
                    turn = turn * (1 - wall.late) + wall.late if wall.late else turn
                    hue, strength = 0.75 * hue * hue + wall.cool, 0.45 + 0.55 * strength
                strength *= 1 - 0.55 * wall.far
                hue *= 1 - 0.7 * wall.far
                light_up(p, own, wall.sort, turn, hue, strength)
                if has_curtain and wall.sort == HOME and not wall.far:
                    # A curtain lets less light out.
                    left, right = column
                    part = own & (s.x < left + (right - left) * 0.45)
                    light_up(p, part, wall.sort, turn, hue * 0.4, strength * 0.55)


def find_box(s, light, wall, column, row, start):
    if wall.snaps == 0:
        return get_box(s, column, row, wall.slant, start)
    left, right, top, bottom = column[0], column[1], row[0], row[1]
    near = np.s_[
        max(0, int(top - 100)) : int(bottom + 30),
        max(0, int(left - 14)) : int(right + 14),
    ]
    part = type('Part', (), {'x': s.x[near], 'y': s.y[near]})
    here = light[near]
    best, place = -9, (0, 0)
    reach = range(-wall.snaps, wall.snaps + 1)
    for dy in reach:
        for dx in reach:
            box = get_box(part, column, row, wall.slant, start, dx, dy)
            wide = (
                get_box(
                    part,
                    (left - 1.5, right + 1.5),
                    (top - 1.5, bottom + 1.5),
                    wall.slant,
                    start,
                    dx,
                    dy,
                )
                & ~box
            )
            score = (
                here[wide].mean() - here[box].mean() - 0.004 * (abs(dx) + abs(dy))
                if box.any()
                else -9
            )
            if score > best:
                best, place = score, (dx, dy)
    return get_box(s, column, row, wall.slant, start, *place)


def set_holes(p, area, dark, sort, seed, least=5, most=10**6):
    """Windows with no grid, like the holes in a white net of stone: each dark shape in the area is one light. least, most: how many
    pixels it has. A longer one is the shade under a ledge."""
    names = name_shapes(area & dark)
    random = np.random.default_rng(seed)
    for name in np.unique(names)[1:]:
        own = names == name
        if least <= own.sum() <= most:
            light_up(
                p,
                own,
                sort,
                random.random(),
                0.4 + 0.5 * random.random(),
                0.6 + 0.4 * random.random(),
            )


def name_shapes(mask):
    """Gives all pixels that hang together the same number."""
    names = np.where(mask, np.arange(mask.size).reshape(mask.shape) + 1, 0)
    while True:
        last = names
        for axis, way in ((0, 1), (0, -1), (1, 1), (1, -1)):
            names = np.where(mask, np.maximum(names, np.roll(names, way, axis)), 0)
        if (last == names).all():
            return names


def set_dots(p, s, places, sort, size=2, hue=0.25, strength=0.6, seed=3):
    """Small far lights: a lamp, or the window of a house that is too far away to have a shape. places: [(x, y)]."""
    random = np.random.default_rng(seed)
    for x, y in places:
        own = (np.abs(s.x - x) < size / 2) & (np.abs(s.y - y) < size / 2)
        light_up(
            p,
            own,
            sort,
            random.random(),
            hue * (0.4 + 1.2 * random.random()),
            strength * (0.6 + 0.5 * random.random()),
        )


# What each kind of house in a list of lights is: its sort, how white its lamps are, and how bright.
KINDS = {
    'home': (HOME, 0.3, 0.75),
    'office': (OFFICE, 0.7, 0.8),
    'hall': (HALL, 0.4, 0.75),
    'shop': (HALL, 0.42, 0.85),
    'sauna': (HALL, 0.15, 0.7),
}


def read_lights(view):
    """The list of the lights of a view: { buildings: [{ name, kind, windows: [shape] }], lamps, dials }. A shape is a list
    of places on the sheet. room: so many windows after each other belong to one room, 1 if it is not there."""
    return json.loads(
        (Path(__file__).parent / 'lights' / f'{view}.json').read_text(encoding='utf8')
    )


def find_bars(own, frames):
    """The bars of a window: whole columns and rows of it that are mostly dark, or mostly outside its glass."""
    bars = np.zeros(own.shape, bool)
    for axis in (0, 1):
        count = own.sum(axis, keepdims=True)
        bars |= (own & frames).sum(axis, keepdims=True) > 0.6 * np.maximum(count, 1)
        bars |= count < 0.3 * count.max()
    return bars


def set_lights(p, buildings, hidden, far=(), seed=7, frames=None, deep=0):
    """Each window of the list is one light. hidden: what stands before the houses. far: the beginning of the names of the
    houses that are so far away that a window is a dot. For a house that is close to us, frames: the pixels with the color of the dark
    bars in its windows, and deep: how much darker a room is at its floor than at its ceiling, from 0 to 1."""
    random = np.random.default_rng(seed)
    for building in buildings:
        sort, white, bright = KINDS[building['kind']]
        is_far = building['name'].startswith(tuple(far))
        for i, shape in enumerate(building['windows']):
            own = p.on_sheet(*shape) & ~hidden
            if frames is not None:
                # White bars and the wall beside the glass do not glow. Glass that mirrors the sky is light, but blue.
                own &= (p.light < 0.5) | (p.rgb[..., 2] > p.rgb[..., 0] + 40)
            if i % building.get('room', 1) == 0:
                hue = white * (0.4 + 1.2 * random.random()) * (0.5 if is_far else 1)
                strength = bright * (0.7 + 0.5 * random.random()) * (0.75 if is_far else 1)
                turn = random.random()
            light_up(p, own, sort, turn, hue, strength)
            if frames is not None:
                rows = p.y * p.unit + SHEET_TOP
                top, foot = min(y for _, y in shape), max(y for _, y in shape)
                falls = 1 - deep * np.clip((rows - top) / (foot - top), 0, 1)
                # A strip of light beside the frame is no glass.
                glass = own & ~find_bars(own, frames)
                glass &= widen(narrow(glass, 1), 1)
                set_glow(p, own, hue, np.where(glass, strength * falls, 0))
