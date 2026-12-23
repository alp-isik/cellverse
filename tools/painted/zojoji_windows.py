"""The lights of the court of Zojo-ji in Tokyo: the hotel at the right, the far towers and the 2 decks of Tokyo Tower, as one sees
them in the painting (see city_windows.py). The temple itself is dark at night."""

from city_windows import HALL, HOME, OFFICE, Wall, steps

# The Tokyo Prince Hotel: 10 windows on each of 9 floors. Its floors come together a bit toward the right.
HOTEL_COLUMNS = [
    *((1299, 1316), (1325, 1341), (1349, 1365), (1374, 1390), (1398, 1414), (1423, 1439)),
    *((1447, 1463), (1471, 1487), (1496, 1511), (1520, 1537)),
]
HOTEL_ROWS = [
    *((667, 676), (686, 695), (705, 714), (724, 733), (742, 751), (761, 770), (780, 789)),
    *((799, 808), (817, 823)),
]
HOTEL = [
    Wall(HOME, HOTEL_COLUMNS, [row], slant=(3 - 0.4 * i) / 210, late=0.12)
    for i, row in enumerate(HOTEL_ROWS)
]
# The stairs at its short end.
HOTEL_END = [
    Wall(HOME, [(1266, 1273)], steps(676, 18.3, 8, 8)),
]
# The glass tower of Azabudai Hills has a band of glass for each floor, and 3 rooms on each side of its middle line.
GLASS_TOWER = [
    Wall(
        OFFICE,
        [*steps(941, 7, 6, 3), *steps(966, 7.5, 6.5, 3)],
        steps(549, 4.18, 2, 47),
        far=0.55,
        late=0.3,
        snaps=1,
    ),
]
# The 2 towers with homes beside it, and the offices right of them.
FAR_TOWERS = [
    Wall(
        HOME,
        [(1067, 1071), (1073, 1077), (1080, 1083), (1085, 1089), (1091, 1093)],
        steps(644, 3.97, 2, 33),
        far=0.6,
        late=0.25,
        snaps=1,
    ),
    Wall(HOME, steps(1038, 5.6, 4.4, 5), steps(652, 3.97, 2, 28), far=0.7, late=0.4, snaps=1),
    Wall(OFFICE, steps(1152, 5.6, 5, 5), steps(700, 4.78, 2.4, 17), far=0.6, late=0.3, snaps=1),
    Wall(
        OFFICE,
        steps(1134, 5.6, 5, 3),
        steps(705, 4.78, 2, 16),
        slant=-0.2,
        far=0.7,
        late=0.4,
        snaps=1,
    ),
    Wall(OFFICE, steps(1211, 3.4, 2.3, 8), steps(697, 5.52, 3, 17), far=0.6, late=0.3, snaps=1),
    Wall(
        OFFICE,
        steps(1189, 3.4, 2.3, 6),
        steps(702, 5.52, 3, 16),
        slant=-0.2,
        far=0.7,
        late=0.4,
        snaps=1,
    ),
]
# The 2 decks of Tokyo Tower: visitors are there until 23.
DECKS = [
    Wall(HALL, steps(847, 3.65, 2.8, 20), [(504, 512), (516, 523)], cool=0.5, snaps=0),
    Wall(HALL, steps(870, 3.6, 3, 8), [(297.5, 300.5), (324, 327.5)], cool=0.5, snaps=0),
]
WALLS = [*HOTEL, *HOTEL_END, *GLASS_TOWER, *FAR_TOWERS, *DECKS]
