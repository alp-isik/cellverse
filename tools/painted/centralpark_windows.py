"""The windows of the towers at the south end of Central Park, as one sees them in the painting (see city_windows.py): grids for the
towers with a soft paint, and areas for the walls whose dark windows are clear."""

from dataclasses import dataclass

import numpy as np

from city_windows import HOME, OFFICE, set_holes, set_lights

# The row of the horizon on the sheet: the floors of a wall that runs away from us come together there.
LEVEL = 700


@dataclass
class Facade:
    """A wall in perspective. columns: of the windows. rows: the top of the first window, the step to the next one, how high it is
    and how many there are, all at the column `at`. slant: how much bigger the wall gets with each pixel to the right. room: so many
    windows beside each other are one light. darkest: how light a pane can be in the painting: the wall is lighter."""

    kind: str
    at: float
    slant: float
    columns: list
    rows: tuple
    room: int = 1
    darkest: float = 0.56

    def get_windows(self):
        first, step, high, count = self.rows
        for floor in range(count):
            top = first + floor * step
            for left, right in self.columns:
                yield [
                    (x, LEVEL - (LEVEL - y) * (1 + self.slant * (x - self.at)))
                    for x, y in ((left, top), (right, top), (right, top + high), (left, top + high))
                ]


PIERRE_LEFT = [(233, 237), (241, 248), (252, 259), (264, 271), (274, 279)]
PIERRE_RIGHT = [(290, 302), (313, 325), (335, 347)]
SHERRY_LEFT = [(589, 595), (597.5, 604), (607, 613), (616, 622)]
SHERRY_RIGHT = [(628, 635), (637.5, 644), (647.5, 654), (657.5, 664)]
# The bands of glass between the white ribs of the General Motors building, 3 beside each other for one office.
RIBS_LEFT = [(x, x + 17.6) for x in np.arange(564, 690, 17.6)]
RIBS_RIGHT = [(698, 713), (713, 728), (728, 743)]
# The glass of 9 West 57th Street, between its 8 upright lines.
# The windows on the short side of the Plaza Hotel.
PLAZA_SIDE = [
    *((1232.6, 1235), (1236.6, 1239), (1240.4, 1243), (1244.7, 1247.2), (1248.8, 1251.8)),
    *((1252.7, 1255.3), (1256.7, 1259), (1259.8, 1262), (1263, 1265.2), (1266, 1268.2)),
]
GLASS = [
    *((1066, 1088), (1089.5, 1112.5), (1114, 1138), (1140, 1165), (1167, 1192), (1194, 1221)),
    *((1223, 1250), (1252, 1279)),
]
FACADES = [
    # 800 Fifth Avenue, and its low wing.
    Facade('home', 15, -0.0007, [(2, 17), (17, 32)], (222, 22, 12.5, 12), 2),
    Facade('home', 15, -0.0007, [(53, 67), (67, 81)], (222, 22, 12.5, 12), 2),
    Facade('home', 15, -0.0007, [(103, 117), (117, 132)], (222, 22, 12.5, 12), 2),
    Facade('home', 15, -0.0007, [(151, 160), (160, 168)], (222, 22, 12.5, 12), 2),
    Facade('home', 42, -0.00076, [(37, 48), (86, 97), (137, 147)], (231, 21.5, 13.5, 11)),
    Facade('home', 178, -0.0004, [(173, 184), (190, 198)], (404, 13.8, 10, 6)),
    # The Pierre.
    Facade('home', 256, 0.0011, PIERRE_LEFT, (229, 12.05, 8.5, 14)),
    Facade('home', 296, -0.0006, PIERRE_RIGHT, (216.5, 12.2, 9.5, 15)),
    Facade('home', 256, 0.0011, PIERRE_LEFT, (417, 12.5, 9, 6)),
    Facade('home', 296, -0.0006, PIERRE_RIGHT, (411.5, 12.6, 9.5, 7)),
    # The Sherry-Netherland.
    Facade('home', 606, 0.0008, SHERRY_LEFT, (379, 10.9, 8.5, 10)),
    Facade('home', 645, -0.0007, SHERRY_RIGHT, (379.5, 10.7, 8.5, 14)),
    # The General Motors building.
    Facade('office', 698, 0.00091, RIBS_LEFT, (216, 8.1, 6.2, 39)),
    Facade('office', 698, -0.0013, RIBS_RIGHT, (216, 8.1, 6.2, 39)),
    # The short side of the Plaza Hotel.
    Facade('home', 1233.5, -0.005, PLAZA_SIDE, (471.6, 17.2, 10.5, 5), 1, 0.29),
    # 650 and 590 Madison Avenue, and 9 West 57th Street.
    Facade('office', 400, 0, [(388, 402), (402, 418), (418, 434)], (469, 5.7, 3.8, 10)),
    Facade('office', 766, 0.0006, [(757, 770), (770, 784), (784, 799)], (432, 7.1, 4.4, 20)),
    Facade('office', 1066, 0.00074, GLASS, (218, 7.6, 5.6, 26)),
]
# The walls whose dark windows are clear in the painting: the sort of the house, its area, how light a window can be, and the fewest
# and the most pixels of one.
WALLS = [
    # 520 Park Avenue and 432 Park Avenue.
    (HOME, [(183, 178), (222, 186), (222, 494), (183, 480)], 0.42, 9, 70),
    (HOME, [(670, 130), (697, 116), (722, 130), (722, 216), (698, 204), (670, 214)], 0.5, 6, 60),
    # 745 Fifth Avenue.
    (OFFICE, [(775, 512), (838, 508), (838, 580), (775, 590)], 0.42, 9, 60),
    (OFFICE, [(782, 468), (828, 462), (828, 508), (782, 510)], 0.42, 9, 60),
    (OFFICE, [(790, 446), (838, 440), (838, 462), (790, 466)], 0.42, 9, 60),
    (OFFICE, [(828, 464), (852, 466), (852, 580), (838, 580), (838, 508), (828, 508)], 0.42, 9, 60),
    # 550 Madison Avenue.
    (OFFICE, [(854, 466), (862, 464), (862, 508), (854, 508)], 0.36, 6, 50),
    (OFFICE, [(866, 468), (896, 474), (896, 580), (876, 580), (876, 550), (866, 548)], 0.33, 6, 50),
    # The Plaza Hotel: its front, its tower at the corner and its short side.
    (
        HOME,
        [(948, 488), (1150, 452), (1200, 452), (1238, 428), (1238, 580), (948, 580)],
        0.46,
        14,
        80,
    ),
    (HOME, [(930, 474), (942, 474), (942, 580), (930, 580)], 0.42, 9, 60),
    # The tan house and the cream one.
    (HOME, [(1246, 410), (1284, 404), (1284, 562), (1246, 552)], 0.36, 10, 60),
    (HOME, [(1288, 412), (1300, 418), (1300, 562), (1288, 562)], 0.3, 8, 60),
    (HOME, [(1304, 474), (1386, 474), (1386, 530), (1304, 530)], 0.44, 12, 52),
]


def light_towers(p, s, hidden):
    """The green roofs, the pink top of 550 Madison Avenue and the ribs of stone do not glow."""
    for i, facade in enumerate(FACADES):
        # The dark glass of a tower of offices, and the soft panes of an old house.
        walls = p.light > (0.38 if facade.kind == 'office' else facade.darkest)
        others = hide_front(s, facade)
        building = {'name': '', 'kind': facade.kind, 'windows': list(facade.get_windows())}
        set_lights(p, [{**building, 'room': facade.room}], hidden | walls | others, seed=20 + i)
    for i, (sort, area, most, least, biggest) in enumerate(WALLS):
        own = p.on_sheet(*area) & ~hidden
        set_holes(p, own, p.light < most, sort, 60 + i, least, biggest)


def hide_front(s, facade):
    """What stands before a tower of offices: an older house, or the hotel."""
    if facade.columns is GLASS:
        roof = [
            (1056, 414),
            (1100, 402),
            (1160, 392),
            (1166, 370),
            (1206, 366),
            (1240, 400),
            (1284, 394),
        ]
        return s.y > s.at(roof) - 3
    if facade.columns is RIBS_LEFT:
        spire = [(584, 340), (604, 304), (622, 256), (634, 256), (652, 304), (672, 340)]
        return (s.y > s.at(spire) - 3) & (s.x > 584) & (s.x < 671)
    white = [(756, 512), (779, 512), (780, 462), (788, 462), (789, 440), (797, 440), (799, 416)]
    return (s.y > s.at(white) - 2) & (s.x > 772) & (s.x < 880)
