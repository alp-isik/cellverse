"""The windows of Blues Point: the houses at the left edge, the flats of Kirribilli, the glass of the Opera House, the naval houses of
Garden Island and the old wharf house, that is a hotel now (see bluespoint_painting.py). The 4 flat towers far behind have no painted
windows, so they stay dark."""

import numpy as np

from city_windows import (
    HALL,
    HOME,
    OFFICE,
    Wall,
    light_up,
    name_shapes,
    set_dots,
    set_glow,
    set_walls,
    steps,
)

WALLS = [
    # The old houses at the left: brick, yellow, with a veranda, grey and white.
    Wall(HOME, [(5, 8), (13, 15), (19, 21)], [(579, 584)], snaps=1),
    Wall(HOME, [(4, 7), (12, 16), (18, 21)], [(589, 595)], snaps=0),
    Wall(HOME, [(28, 32), (35, 40), (43, 47)], [(584, 588)], snaps=1),
    Wall(HOME, [(28, 31), (42, 47)], [(593, 597)], snaps=0),
    Wall(HOME, [(56, 60), (62, 67), (70, 74)], [(583, 587)], snaps=0),
    Wall(HOME, [(69, 71), (73, 75)], [(590, 596)], snaps=0),
    Wall(HOME, [(80, 85), (86, 91), (93, 97)], [(580, 585)], snaps=0),
    Wall(HOME, [(80, 84), (87, 90), (95, 98)], [(592, 597)], snaps=0),
    Wall(HOME, [(105, 109), (112, 115)], [(580, 586)], snaps=1),
    Wall(HOME, [(105, 109), (113, 116)], [(591, 597)], snaps=1),
    # The grey block of flats at Kirribilli.
    Wall(
        HOME,
        [(321, 324), (328, 331), (335, 338), (342, 345)],
        [(572, 575), (579, 582), (586, 589), (593, 596)],
        snaps=1,
        late=0.15,
    ),
    # Garden Island: hardly a light at night.
    Wall(OFFICE, steps(694, 5.95, 2.5, 10), [(596, 599)], far=0.6, late=0.5),
    Wall(OFFICE, [(787, 789), (793, 795), (799, 801)], [(595, 598)], far=0.6, late=0.5),
    Wall(OFFICE, steps(839.5, 6.4, 2.5, 5), [(588, 591), (595.5, 598.5)], far=0.6, late=0.5),
    # The hotel on the old wharf.
    Wall(HOME, steps(1332, 11, 5, 19), [(587, 593), (597, 603)], snaps=1, late=0.1),
    Wall(HOME, [(1318, 1323)], [(588, 594)], snaps=0),
]
# The glass of the Opera House: the mouths of the shells, the low glass under them, and the row of windows in the base.
OPERA_GLASS = [
    [(1007, 557), (1011, 559), (1036, 584), (1030, 586), (1005, 586), (1005, 576), (1008, 572)],
    [(1028, 545), (1040, 560), (1028, 558)],
    [(1050, 532), (1063, 553), (1054, 555), (1049, 550)],
    [(1039, 579), (1056, 583), (1056, 590), (1039, 585)],
    [(1061, 584), (1075, 587), (1075, 593), (1061, 590)],
    [(1082, 593), (1089, 585), (1101, 588), (1101, 593)],
    [(1102, 593), (1102, 589), (1115, 586), (1119, 593)],
    [(1131, 593), (1134, 582), (1146, 593)],
    [(1147, 590), (1156, 590), (1159, 597), (1147, 594)],
]
BASE_WINDOWS = (1084, 599, 1139, 604)
# The hill of the far shore with its many small white houses.
FAR_HILL = (436, 572, 985, 599)


def light_windows(p, s, hidden, far):
    dark = (p.light < 0.36) & ~hidden
    # Warm light from deep inside the shells: brighter at the floor, with the dark bars of the glass.
    top, foot = 530, 594
    warm = (0.1 + 0.32 * (s.y - top) / (foot - top)) * np.where(s.x.astype(int) % 4 == 0, 0.4, 1)
    for shape in OPERA_GLASS:
        glass = p.on_sheet(*shape) & dark
        light_up(p, glass, HALL, 0.5, 0.25, 0.4)
        set_glow(p, glass, np.full(p.shape, 0.25), warm)
    light_up(p, s.box(*BASE_WINDOWS) & dark, HALL, 0.5, 0.35, 0.7)
    set_walls(p, s, WALLS, hidden)
    set_dots(p, s, find_far_houses(p, s, far), HOME, 1.6, 0.3, 0.5)


def find_far_houses(p, s, far):
    """The middle of each white house on the hill, a bit lower than its bright roof."""
    names = name_shapes(far & s.box(*FAR_HILL) & (p.light > 0.66))
    places = []
    for name in np.unique(names)[1:]:
        rows, columns = np.where(names == name)
        if 5 <= len(rows) <= 40:
            places.append((s.x[0, columns].mean(), s.y[rows, 0].mean() + 1))
    return places
