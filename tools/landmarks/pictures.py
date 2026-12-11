# The pictures of the landmarks, one character per fine pixel (half a grid step), with the colors of
# each character. write-landmarks.py turns them into src/background/places/landmarks.js.
# The light comes from the left, like in the rest of the scene.
import math

from grid import Grid, bezier


def mirror_left_half(g, swap):
    # Copies the left half to the right, with lit colors swapped for shade colors.
    for y in range(g.height):
        for x in range(g.width // 2):
            c = g.cells[y][x]
            g.cells[y][g.width - 1 - x] = swap.get(c, c)


def lattice_tower(g, center, half_width, arch, colors):
    # A lattice tower like the Eiffel Tower: X-shaped lattice in the dark color on the lit color.
    lit, dark = colors
    for y in range(g.height):
        hw = half_width(y)
        if hw is None:
            continue
        for x in range(g.width // 2):
            d = center - (x + 0.5)
            if d > hw:
                continue
            a = arch(y)
            if a is not None and d < a:
                continue
            edge = d > hw - 1 or (a is not None and d < a + 1)
            cross = (x + y) % 4 == 0 or (x - y) % 4 == 0
            g.put(x, y, dark if edge or cross else lit)


def paris():
    g = Grid(34, 48)

    def hw(y):
        if y < 3:
            return None
        if y <= 23:
            return 0.9 + 3.6 * ((y - 3) / 20) ** 1.3
        if y <= 35:
            return 4.5 + 4 * ((y - 23) / 12) ** 1.2
        return 8.5 + 7.5 * ((y - 35) / 13) ** 1.7

    def arch(y):
        if y < 38:
            return None
        return 7.5 * math.sqrt(max(0, 1 - ((48 - y) / 10.5) ** 2))

    lattice_tower(g, 17, hw, arch, ('f', 'e'))
    for top in (22, 34):
        span = hw(top + 1) + 1.5
        for x in range(17):
            if 17 - (x + 0.5) <= span:
                g.put(x, top, 'f')
                g.put(x, top + 1, 'e')
    g.rect(16, 0, 16, 3, 'e')
    mirror_left_half(g, {'f': 'g'})
    return g, {'e': '#4a3628', 'f': '#a87e5a', 'g': '#7a5a40'}


def tokyo():
    g = Grid(34, 48)

    def hw(y):
        if y < 6:
            return None
        if y <= 28:
            return 0.9 + 3.4 * ((y - 6) / 22) ** 1.25
        if y <= 37:
            return 4.3 + 3 * ((y - 28) / 9)
        return 7.3 + 7.2 * ((y - 37) / 11) ** 1.6

    def arch(y):
        if y < 40:
            return None
        return 6.5 * math.sqrt(max(0, 1 - ((48 - y) / 8.5) ** 2))

    lattice_tower(g, 17, hw, arch, ('r', 's'))
    # White bands: the top of the tower and 3 bands lower down.
    for y0, y1 in ((6, 10), (19, 20), (33, 34), (44, 45)):
        for y in range(y0, y1 + 1):
            for x in range(17):
                if g.get(x, y) == 'r':
                    g.put(x, y, 'w')
                elif g.get(x, y) == 's':
                    g.put(x, y, 'v')
    # The 2 decks: white boxes with a row of windows.
    for top, height, extra in ((13, 3, 1.5), (27, 4, 2)):
        span = hw(top + height) + extra
        for x in range(17):
            if 17 - (x + 0.5) <= span:
                for y in range(top, top + height):
                    g.put(x, y, 'w')
                g.put(x, top + 1, 'k' if x % 2 == 0 else 'w')
                g.put(x, top + height - 1, 'v')
    # The antenna, red and white.
    for y in range(6):
        g.put(16, y, 'r' if y % 2 == 0 else 'w')
    mirror_left_half(g, {'r': 's', 'w': 'v'})
    return g, {'r': '#e85234', 's': '#b0301e', 'w': '#f4f2ec', 'v': '#c8c8c6', 'k': '#3e4250'}


def london():
    g = Grid(46, 48)
    # The palace: a long low building with a slate roof and pointed pinnacles.
    g.rect(14, 32, 45, 47, 'c')
    g.rect(14, 30, 45, 31, 'r')
    for x in range(15, 46, 3):
        g.put(x, 28, 'c')
        g.put(x, 29, 'c')
    for y in range(34, 46, 4):
        for x in range(16, 44, 3):
            g.put(x, y, 'k')
            g.put(x, y + 1, 'k')
    g.rect(14, 47, 45, 47, 'h')
    # A thin spire over the middle of the palace.
    g.rect(29, 22, 30, 29, 'c')
    g.put(29, 18, 'c')
    g.rect(29, 19, 30, 21, 'r')
    # Victoria Tower: a big square tower at the right end, with corner pinnacles.
    g.rect(37, 16, 45, 47, 'c')
    g.rect(37, 16, 37, 47, 'l')
    g.rect(44, 16, 45, 47, 'h')
    for x in (37, 41, 45):
        g.rect(x, 12, x, 15, 'c')
    for y in range(19, 44, 4):
        for x in (40, 42):
            g.put(x, y, 'k')
            g.put(x, y + 1, 'k')
    # Big Ben: the shaft, the clock stage, the belfry and the spire.
    g.rect(4, 20, 13, 47, 'c')
    g.rect(4, 20, 5, 47, 'l')
    g.rect(12, 20, 13, 47, 'h')
    for y in range(22, 46, 3):
        for x in (7, 10):
            g.put(x, y, 'k')
            g.put(x, y + 1, 'k')
    g.rect(3, 9, 14, 19, 'c')
    g.rect(3, 9, 3, 19, 'l')
    g.rect(13, 9, 14, 19, 'h')
    g.ellipse((4, 10, 13, 19), 'k')
    g.ellipse((5, 11, 12, 18), 'w')
    for x, y in ((8, 12), (8, 13), (8, 14), (9, 14), (10, 14)):
        g.put(x, y, 'k')
    g.rect(4, 6, 13, 8, 'c')
    for x in (5, 8, 11):
        g.put(x, 7, 'k')
    g.poly([(4, 6), (8.5, -1), (13.5, 6)], 'r')
    for x, y in ((8, 0), (9, 0), (3, 5), (14, 5)):
        g.put(x, y, 'a')
    return g, {
        'c': '#d2bc8e',
        'l': '#ead8ae',
        'h': '#a08a62',
        'k': '#4a3e30',
        'w': '#f2ecd8',
        'r': '#4e5868',
        'a': '#d8b04a',
    }


def new_york():
    g = Grid(22, 56)
    steps = [
        (44, 55, 0, 21),
        (36, 43, 2, 19),
        (12, 35, 4, 17),
        (8, 11, 6, 15),
        (5, 7, 8, 13),
        (2, 4, 9, 12),
    ]
    for y0, y1, x0, x1 in steps:
        g.rect(x0, y0, x1, y1, 'c')
        g.rect(x0, y0, x0 + 1, y1, 'l')
        g.rect(x1 - 1, y0, x1, y1, 'h')
        for x in range(x0 + 2, x1 - 1, 2):
            for y in range(y0 + 1, y1 + 1):
                if (y - y0) % 4 != 0:
                    g.put(x, y, 'b' if x < (x0 + x1) / 2 else 'k')
    g.rect(10, 0, 11, 1, 'l')
    g.put(11, 0, 'h')
    g.put(11, 1, 'h')
    return g, {'c': '#d0cabb', 'l': '#ece7d8', 'h': '#9c978a', 'k': '#545868', 'b': '#7e94ae'}


def rome():
    g = Grid(60, 26)
    # The tall side on the left, the broken lower side on the right, with a jagged edge between.
    jagged = [0, 1, 1, 3, 4, 4, 6, 7, 7, 7]
    top = []
    for x in range(60):
        if x < 30:
            top.append(0)
        elif x < 40:
            top.append(jagged[x - 30])
        else:
            top.append(7)
    for x in range(60):
        for y in range(top[x], 26):
            g.put(x, y, 'c')
    # The 3 tiers of arches, and the attic with small windows on top.
    for y0, y1 in ((20, 25), (13, 19), (7, 12)):
        for x in range(60):
            if g.get(x, y0 - 1) != '.':
                g.put(x, y0 - 1, 'l')
        for x0 in range(1, 58, 5):
            for x in range(x0, x0 + 3):
                for y in range(y0 + 1, y1 + 1):
                    if y >= top[x] + 1:
                        g.put(x, y, 'k')
            g.put(x0, y0 + 1, 'c')
            g.put(x0 + 2, y0 + 1, 'c')
    for x0 in range(3, 30, 5):
        g.put(x0, 3, 'k')
        g.put(x0 + 1, 3, 'k')
    # The ruined side shows the inner ring, which is in shade.
    for x in range(36, 60):
        for y in range(top[x], 26):
            if g.get(x, y) == 'c':
                g.put(x, y, 'd')
            elif g.get(x, y) == 'l':
                g.put(x, y, 'c')
    # The wall curves away at both ends: lit at the left end, shaded at the right end.
    for y in range(26):
        for x in (0, 1):
            if g.get(x, y) == 'c':
                g.put(x, y, 'l')
        for x in (58, 59):
            if g.get(x, y) in ('c', 'd'):
                g.put(x, y, 'h')
    g.rect(0, 25, 59, 25, 'h')
    return g, {'c': '#e6d0a4', 'l': '#f6e6c4', 'h': '#b49872', 'k': '#5a4430', 'd': '#c4aa80'}


def istanbul():
    g = Grid(50, 28)
    # The body with arched windows.
    g.rect(8, 17, 41, 27, 'c')
    g.rect(8, 17, 9, 27, 'l')
    g.rect(40, 17, 41, 27, 'h')
    for y in (19, 23):
        for x in range(11, 39, 3):
            g.put(x, y + 1, 'k')
            g.put(x, y + 2, 'k')

    # A dome: the upper half of an ellipse, lit on the left and shaded on the right, with a gold tip.
    def dome(cx, top, half, base):
        cells = g.mask(
            lambda d: d.ellipse((cx - half, top, cx + half, top + 2 * (base - top)), fill=255)
        )
        for x, y in cells:
            if y > base:
                continue
            if x < cx - half * 0.3:
                g.put(x, y, 'u')
            elif x > cx + half * 0.4:
                g.put(x, y, 'n')
            else:
                g.put(x, y, 'm')
        g.put(int(cx), top - 1, 'a')

    # The drum and the big dome first, then the half domes and the corner domes in front of them.
    g.rect(16, 11, 33, 16, 'c')
    for x in range(18, 32, 2):
        g.put(x, 12, 'k')
    dome(25, 2, 9, 10)
    for cx in (17, 32):
        dome(cx, 9, 5, 16)
    for cx in (11, 38):
        g.rect(cx - 3, 15, cx + 3, 16, 'c')
        dome(cx, 12, 3, 15)
    # The minarets: thin towers with balconies and pointed caps. The outer ones are taller.
    for x, top in ((2, 1), (9, 6), (39, 6), (46, 1)):
        g.rect(x, top + 3, x, 27, 'l')
        g.rect(x + 1, top + 3, x + 1, 27, 'h')
        for balcony_y in (top + 8, top + 14):
            g.rect(x - 1, balcony_y, x + 2, balcony_y, 'c')
        g.rect(x, top, x + 1, top + 2, 'n')
        g.put(x, top - 1, 'a')
    return g, {
        'c': '#ddd4c2',
        'l': '#eee8da',
        'h': '#b2a894',
        'k': '#564c44',
        'u': '#aab6c8',
        'm': '#8494aa',
        'n': '#62708a',
        'a': '#d8b04a',
    }


def oslo():
    g = Grid(60, 18)
    # The glass front under the roof, with frames and a light reflection.
    g.rect(26, 9, 58, 17, 'b')
    for x in range(28, 58, 4):
        g.rect(x, 9, x, 17, 'g')
    for i in range(6):
        g.put(34 + i, 15 - i, 'q')
        g.put(46 + i, 15 - i, 'q')
    # The fly tower: a tall box with metal panels.
    g.rect(34, 0, 50, 7, 'v')
    g.rect(34, 0, 34, 7, 'w')
    for x in range(37, 50, 3):
        g.rect(x, 1, x, 7, 'g')
    # The white marble roof that slopes down into the water on the left.
    # The slope is a white wedge from the water up to the roof, with a shaded line where it meets
    # the flat roof, and a thin shade under the roof edge.
    g.poly([(0, 17.5), (26, 7), (26, 17.5)], 'w')
    g.rect(26, 7, 59, 8, 'w')
    g.rect(26, 9, 59, 9, 'p')
    g.line([(2, 17), (26, 8)], 'w')
    g.rect(59, 7, 59, 17, 'p')
    for x in range(4, 26, 5):
        g.line([(x, 17), (x + 3, 17 - 3 * 10 / 26)], 'p')
    return g, {
        'w': '#f6f6f0',
        'p': '#c4c8ce',
        'b': '#4c6c8a',
        'q': '#86aac6',
        'v': '#d4d8dc',
        'g': '#a4aab2',
    }


def sydney():
    g = Grid(64, 28)
    base = 20

    # One shell: the tip, where its open front meets the podium, and where its back meets it.
    def shell(tip, front, back):
        tx, ty = tip
        front_edge = bezier(tip, (tx + (front - tx) * 0.15, ty + (base - ty) * 0.6), (front, base))
        back_edge = bezier((back, base), (back - (back - tx) * 0.05, ty + (base - ty) * 0.2), tip)
        g.poly(front_edge + back_edge, 'w')
        # The shade along the back edge, where the shell curves away from the light.
        if back > front:
            g.line(back_edge[:20], 'g', width=3)
        # The dark open face under the tip.
        inner = front + (back - front) * 0.32
        face = front_edge + bezier(
            (inner, base), (tx + (inner - tx) * 0.25, ty + (base - ty) * 0.55), tip
        )
        g.poly(face, 'k')
        g.line(front_edge, 'p')
        g.put(round(tx), ty, 'w')

    shell((50, 7), 55, 36)
    shell((12, 9), 6, 21)
    shell((19, 4), 13, 31)
    shell((27, 0), 21, 42)
    shell((59, 12), 63, 50)
    # The podium: a terrace on top, broad steps on the left, and a row of windows.
    g.rect(3, 20, 61, 21, 'l')
    g.rect(0, 22, 63, 27, 'c')
    for y in range(22, 28, 2):
        g.rect(0, y, 14, y, 'h')
    for x in range(18, 61, 4):
        g.rect(x, 24, x + 2, 25, 'k')
    g.rect(0, 27, 63, 27, 'h')
    return g, {
        'w': '#f8f2e0',
        'g': '#c6c2b4',
        'p': '#a89c84',
        'k': '#4c3c32',
        'c': '#dcb88a',
        'l': '#eed6ae',
        'h': '#ac8862',
    }


def anitkabir():
    # Anıtkabir: the Hall of Honour, a long hall of tall square pillars with deep shade between them,
    # under a flat roof with a thick plain stone band, on a tall stone base with broad steps. Warm
    # limestone, like in the sun. A Turkish flag flies on a pole on the left.
    width, height = 76, 44
    g = Grid(width, height)
    left, right = 20, 75
    # The tall base, with faint lines between its stone courses and the broad steps in the middle.
    g.rect(left, 28, right, 43, 'c')
    for y in (32, 36, 40):
        g.rect(left + 1, y, right - 1, y, 'm')
    for y in range(29, 44):
        g.rect(left + 17, y, left + 38, y, 'l' if y % 2 == 1 else 'h')
    g.rect(left, 28, right, 28, 'l')
    g.rect(left, 29, left, 43, 'l')
    g.rect(right, 29, right, 43, 'h')
    # The step under the pillars.
    g.rect(left + 1, 27, right - 1, 27, 'l')
    # The pillars, with the deep shade of the hall between them, darkest under the roof.
    g.rect(left + 1, 11, right - 1, 26, 'k')
    g.rect(left + 1, 11, right - 1, 12, 'd')
    for x in range(left + 1, right - 1, 4):
        g.rect(x, 11, x, 26, 'l')
        g.rect(x + 1, 11, x + 1, 26, 'c')
    g.rect(right - 2, 11, right - 1, 26, 'c')
    g.rect(right - 1, 11, right - 1, 26, 'h')
    # The thick plain band under the flat roof, with a thin line in it and a shade line under it.
    g.rect(left, 4, right, 10, 'c')
    g.rect(left, 4, right, 4, 'l')
    g.rect(left + 1, 7, right - 1, 7, 'm')
    g.rect(left, 10, right, 10, 'h')
    g.rect(left, 5, left, 9, 'l')
    g.rect(right, 5, right, 10, 'h')
    # The flag on its pole, with the crescent and an upright star.
    g.rect(1, 1, 1, 43, 'p')
    g.put(1, 0, 'a')
    flag = [
        'rrrrrrrrrrrrrrr',
        'rrrwwwrrrrrrrrr',
        'rrwwrrrrrrrrrrr',
        'rwwrrrrrrrwrrrr',
        'rwwrrrrrwwwwwrr',
        'rwwrrrrrrwwwrrr',
        'rrwwrrrrrwrwrrr',
        'rrrwwwrrrrrrrrr',
        'rrrrrrrrrrrrrrr',
    ]
    for y, row in enumerate(flag):
        for x, c in enumerate(row):
            g.put(2 + x, 1 + y, c)
    return g, {
        'c': '#cfae7e',
        'l': '#e3c799',
        'h': '#a3845c',
        'm': '#bf9d6e',
        'k': '#6b5440',
        'd': '#4e3c2e',
        'r': '#e30a17',
        'w': '#f6f4ee',
        'p': '#8a8e94',
        'a': '#d8b04a',
    }


def cappadocia():
    # The rock chimneys of Cappadocia: cones of soft pale stone, some with a dark cap of hard rock on a
    # thin neck, and doors and windows cut into the rock. Behind them a low ridge with a pink band.
    width, height = 64, 36
    g = Grid(width, height)
    base = height - 1
    # The ridge behind, with a wavy top, a pink band and slopes at both ends.
    for x in range(width):
        top = 20 + round(1.5 * math.sin(x / 5.0) + math.sin(x / 2.3) * 0.6)
        top = max(top, 20 + max(0, 6 - x), 20 + max(0, x - (width - 7)))
        for y in range(top, height):
            g.put(x, y, 'r')
        g.put(x, top, 'p')
        for y in (top + 3, top + 4):
            g.put(x, y, 'p')

    def cone(center, top, base_half, windows=()):
        # A cone, round at the tip, lit on the left and in the shade on the right.
        for y in range(top, height):
            share = (y - top) / (base - top)
            half = 1.8 + (base_half - 1.8) * share**0.8
            # The top 2 rows are narrower, so the tip is round.
            if y == top:
                half = 1.0
            elif y == top + 1:
                half = 1.6
            for x in range(width):
                offset = x + 0.5 - center
                if abs(offset) > half:
                    continue
                if offset < -half * 0.45:
                    g.put(x, y, 'l')
                elif offset > half * 0.4:
                    g.put(x, y, 'h')
                else:
                    g.put(x, y, 'c')
        for x, y in windows:
            g.put(x, y, 'k')
            g.put(x, y + 1, 'k')

    def capped_chimney(center, cap_top, base_half):
        # A thin neck of stone under a dark cap, on a wide foot.
        neck_top = cap_top + 3
        for y in range(neck_top, height):
            share = (y - neck_top) / (base - neck_top)
            half = 1.8 + (base_half - 1.8) * share**1.8
            for x in range(width):
                offset = x + 0.5 - center
                if abs(offset) > half:
                    continue
                if offset < -half * 0.4:
                    g.put(x, y, 'l')
                elif offset > half * 0.35:
                    g.put(x, y, 'h')
                else:
                    g.put(x, y, 'c')
        # The cap: wider than the neck, rounded on top, lit on the left.
        cap = [(-2, 0, 1), (-3, 1, 2), (-4, 2, 3), (-4, 3, 3)]
        for left, row, right in cap:
            for dx in range(left, right + 1):
                g.put(int(center) + dx, cap_top + row, 'n' if dx < 0 else 'm')

    cone(7, 18, 6)
    cone(16, 6, 8, windows=((14, 16), (17, 23), (12, 28)))
    capped_chimney(26.5, 10, 5)
    cone(37, 1, 9, windows=((35, 10), (38, 15), (33, 21), (39, 22), (34, 27)))
    capped_chimney(48.5, 8, 5)
    cone(57, 15, 7, windows=((56, 24),))
    # A door at the foot of the big chimney.
    g.rect(36, 32, 37, 35, 'k')
    return g, {
        'c': '#ead9b8',
        'l': '#f7ebd2',
        'h': '#c4a782',
        'k': '#4e3d32',
        'r': '#d8b896',
        'p': '#d99f8a',
        'm': '#6f5c4e',
        'n': '#8e7867',
    }


def atakule():
    # Atakule: a slim concrete tower with ribs, a round head with a band of blue glass and a small
    # dome on top, and the low shopping centre at its foot.
    width, height = 22, 66
    g = Grid(width, height)
    center = 11
    # The shopping centre at the foot: white walls with a band of glass.
    g.rect(1, 58, 20, 65, 'c')
    g.rect(1, 58, 1, 65, 'l')
    g.rect(20, 58, 20, 65, 'h')
    g.rect(1, 58, 20, 58, 'l')
    g.rect(3, 61, 18, 62, 'b')
    # The shaft: a bit wider at the foot, lit on the left, with a rib down the middle.
    for y in range(20, 58):
        half = 2 if y < 44 else 3
        for x in range(center - half, center + half):
            g.put(x, y, 'c')
        g.put(center - half, y, 'l')
        g.put(center + half - 1, y, 'h')
        g.put(center, y, 'h')
    # The head: a flared base, the band of glass between white rims, and a small dome.
    for y, half in ((19, 3), (18, 4), (17, 5), (16, 6)):
        g.rect(center - half, y, center + half - 1, y, 'c')
        g.put(center + half - 1, y, 'h')
    g.rect(center - 7, 15, center + 6, 15, 'l')
    g.rect(center - 7, 10, center + 6, 14, 'b')
    for x in range(center - 6, center + 6, 2):
        g.rect(x, 10, x, 14, 'g')
    g.rect(center - 7, 10, center - 7, 14, 'q')
    g.rect(center - 7, 9, center + 6, 9, 'l')
    g.rect(center - 6, 8, center + 5, 8, 'c')
    g.rect(center - 5, 7, center + 4, 7, 'c')
    g.rect(center - 3, 6, center + 2, 6, 'c')
    g.put(center + 5, 8, 'h')
    g.put(center + 4, 7, 'h')
    # The mast on top.
    g.rect(center - 1, 0, center - 1, 5, 'h')
    g.put(center - 1, 0, 'a')
    return g, {
        'c': '#e4e2dc',
        'l': '#f4f3ef',
        'h': '#aeaca6',
        'b': '#3f6f9a',
        'q': '#7ea6c8',
        'g': '#2c4a66',
        'a': '#d84a3a',
    }


def berlin():
    # The Brandenburg Gate: 6 tall sandstone columns with 5 passages (the middle one wider), under a
    # band of carved blocks and a stepped attic, with the green bronze quadriga on top: Victoria with
    # her staff in a chariot pulled by 4 horses. The columns are more than half the height, as in life.
    width, height = 54, 34
    g = Grid(width, height)
    # The steps under the gate.
    g.rect(0, 32, width - 1, 33, 'c')
    g.rect(0, 32, width - 1, 32, 'l')
    g.rect(0, 33, width - 1, 33, 'h')
    # The passages, darkest under the band, then the columns: lit on the left, shaded on the right.
    g.rect(1, 14, 52, 31, 'k')
    g.rect(1, 14, 52, 15, 'd')
    for left in (1, 10, 19, 32, 41, 50):
        g.rect(left, 14, left, 31, 'l')
        g.rect(left + 1, 14, left + 1, 31, 'c')
        g.rect(left + 2, 14, left + 2, 31, 'h')
        # The capital and the base stick out a little.
        g.rect(left - 1, 14, left + 3, 14, 'l')
        g.rect(left - 1, 31, left + 3, 31, 'c')
    # The band over the columns, with its carved blocks, and a shade line under it.
    g.rect(0, 11, width - 1, 13, 'c')
    g.rect(0, 11, width - 1, 11, 'l')
    for x in range(2, width - 2, 3):
        g.put(x, 12, 'm')
    g.rect(0, 13, width - 1, 13, 'h')
    # The stepped attic: a low step over the whole gate, and the high middle with its relief.
    g.rect(3, 9, width - 4, 10, 'c')
    g.rect(3, 9, width - 4, 9, 'l')
    g.rect(3, 10, 3, 10, 'l')
    g.rect(width - 4, 10, width - 4, 10, 'h')
    g.rect(16, 7, 37, 10, 'c')
    g.rect(16, 7, 37, 7, 'l')
    g.rect(16, 8, 16, 10, 'l')
    g.rect(37, 8, 37, 10, 'h')
    g.rect(18, 8, 35, 9, 'm')
    # The quadriga: 4 horses with raised heads, the chariot, Victoria with her wings, and her staff
    # with the wreath on top. The heads come last, so nothing covers them.
    g.rect(17, 4, 36, 6, 'q')
    for leg in (18, 22, 31, 35):
        g.put(leg, 6, '.')
    g.rect(23, 3, 30, 6, 'n')
    g.rect(23, 3, 23, 6, 'p')
    g.rect(25, 0, 27, 3, 'q')
    g.put(25, 1, 'p')
    g.rect(23, 1, 24, 2, 'q')
    g.rect(28, 1, 29, 2, 'n')
    g.rect(30, 0, 30, 3, 'n')
    for head in (17, 21, 31, 35):
        g.rect(head, 2, head + 1, 3, 'q')
        g.put(head, 2, 'p')
    return g, {
        'c': '#d6c296',
        'l': '#ebdcb6',
        'h': '#a99068',
        'm': '#bea67a',
        'k': '#4e4032',
        'd': '#3a2f25',
        'q': '#4f7d68',
        'p': '#7eab94',
        'n': '#36594b',
    }


def reykjavik():
    # Hallgrímskirkja: a tall white concrete tower with a pointed top and a cross, and on each side a
    # wing of steps that fall away from it, like the basalt columns of Iceland. A long window runs up
    # over the door, and the bells sit behind the slots near the top.
    width, height = 40, 52
    g = Grid(width, height)
    # The wings: each step is a column, lit on its left face and on its top, shaded on its right.
    # (left x, right x, top y) of the left wing, from the tower outwards: high near the tower, then
    # lower and lower in a curve. The right wing mirrors it.
    steps = [(12, 14, 20), (10, 11, 28), (8, 9, 34), (6, 7, 39), (4, 5, 43), (2, 3, 46), (0, 1, 48)]
    for left, right, top in steps:
        for x0, x1 in ((left, right), (width - 1 - right, width - 1 - left)):
            g.rect(x0, top, x1, height - 1, 'c')
            g.rect(x0, top, x0, height - 1, 'l')
            g.rect(x1, top, x1, height - 1, 'h')
            g.rect(x0, top, x1, top, 'l')
    # The tower, with 2 grooves down its face.
    g.rect(15, 12, 24, height - 1, 'c')
    g.rect(15, 12, 15, height - 1, 'l')
    g.rect(24, 12, 24, height - 1, 'h')
    g.rect(15, 12, 24, 12, 'l')
    g.rect(18, 13, 18, 42, 'h')
    g.rect(21, 13, 21, 42, 'h')
    # The tall, narrow spire on top, row by row (y, left x, right x), lit on the left, and the cross.
    spire = (
        (11, 17, 22),
        (10, 17, 22),
        (9, 18, 21),
        (8, 18, 21),
        (7, 18, 21),
        (6, 19, 20),
        (5, 19, 20),
        (4, 19, 20),
    )
    for y, left, right in spire:
        g.rect(left, y, right, y, 'c')
        g.put(left, y, 'l')
        g.put(right, y, 'h')
    g.rect(19, 0, 20, 3, 'h')
    g.rect(18, 1, 21, 1, 'h')
    # The bell slots, the clock, the long window and the door.
    for x in (17, 19, 20, 22):
        g.rect(x, 14, x, 17, 'k')
    g.rect(19, 21, 20, 22, 'k')
    g.rect(19, 26, 20, 42, 'k')
    g.rect(18, 45, 21, 49, 'd')
    g.rect(19, 44, 20, 44, 'd')
    # The plinth under the whole church.
    g.rect(0, 50, width - 1, height - 1, 'c')
    g.rect(0, 50, width - 1, 50, 'l')
    g.rect(0, height - 1, width - 1, height - 1, 'h')
    return g, {'c': '#d8d6d0', 'l': '#eeede8', 'h': '#a8a59d', 'k': '#4c535c', 'd': '#33373d'}


# Each landmark by its name: the function that draws it, what it shows, and what each character is.
# Which place shows which landmarks is in PLACE_LANDMARKS in src/background/places/skyline.js.
LANDMARKS = {
    'Eiffel Tower': (
        paris,
        'The Eiffel Tower: a bronze lattice, lit on the left, with 2 platforms and an arch between the legs.',
        {'e': 'the dark iron', 'f': 'the lit side', 'g': 'the shaded side'},
    ),
    'Sydney Opera House': (
        sydney,
        'The Opera House: cream shells with a dark open face under each tip, on a sandstone podium with broad steps on the left.',
        {
            'w': 'the shells',
            'g': 'their shade',
            'p': 'the rim of the open face',
            'k': 'the open face and the windows',
            'c': 'the podium',
            'l': 'its lit terrace',
            'h': 'its steps and shade',
        },
    ),
    'Oslo Opera House': (
        oslo,
        'The Opera House: a white marble roof that slopes down into the water, a glass front and the tall stage tower.',
        {
            'w': 'the marble',
            'p': 'its shade',
            'b': 'the glass',
            'q': 'a reflection in the glass',
            'v': 'the metal stage tower',
            'g': 'the frames and panel lines',
        },
    ),
    'Blue Mosque': (
        istanbul,
        'The Blue Mosque: a big dome over half domes and corner domes, and 4 minarets.',
        {
            'c': 'the stone',
            'l': 'its lit side',
            'h': 'its shade',
            'k': 'the windows',
            'u': 'the lit side of the domes',
            'm': 'the domes',
            'n': 'their shade and the minaret caps',
            'a': 'the gold tips',
        },
    ),
    'Big Ben': (
        london,
        'Big Ben with its clock, and the Houses of Parliament with Victoria Tower on the right.',
        {
            'c': 'the stone',
            'l': 'its lit side',
            'h': 'its shade',
            'k': 'the windows and the clock hands',
            'w': 'the clock face',
            'r': 'the slate roofs',
            'a': 'the gold tips',
        },
    ),
    'Empire State Building': (
        new_york,
        'The Empire State Building: a stone tower with setbacks and long rows of windows.',
        {
            'c': 'the stone',
            'l': 'its lit side',
            'h': 'its shade',
            'b': 'the windows on the lit side',
            'k': 'the windows on the shaded side',
        },
    ),
    'Tokyo Tower': (
        tokyo,
        'Tokyo Tower: a red and white lattice tower with 2 white decks.',
        {
            'r': 'the red',
            's': 'the shaded red',
            'w': 'the white',
            'v': 'the shaded white',
            'k': 'the deck windows',
        },
    ),
    'Colosseum': (
        rome,
        'The Colosseum: 3 tiers of arches and the attic on the tall side, and the lower, broken side on the right.',
        {
            'c': 'the stone',
            'l': 'its lit ledges',
            'h': 'its shade',
            'k': 'the arches',
            'd': 'the inner ring in shade',
        },
    ),
    'Anıtkabir': (
        anitkabir,
        'Anıtkabir: the Hall of Honour, tall square pillars with deep shade between them under a thick plain stone band and a flat roof, on a tall stone base with broad steps, in warm limestone, and a Turkish flag on a pole on the left.',
        {
            'c': 'the stone',
            'l': 'its lit side',
            'h': 'its shade',
            'm': 'the lines between the stones',
            'k': 'the shade between the pillars',
            'd': 'the darkest shade under the roof',
            'r': 'the red of the flag',
            'w': 'its white',
            'p': 'the pole',
            'a': 'its gold tip',
        },
    ),
    'Rock Chimneys': (
        cappadocia,
        'The rock chimneys of Cappadocia: cones of pale stone, some with a dark cap of hard rock, with doors and windows cut into the rock, in front of a ridge with a pink band.',
        {
            'c': 'the stone',
            'l': 'its lit side',
            'h': 'its shade',
            'k': 'the doors and windows',
            'r': 'the ridge',
            'p': 'its pink band',
            'm': 'the dark caps',
            'n': 'their lit side',
        },
    ),
    'Brandenburg Gate': (
        berlin,
        'The Brandenburg Gate: 6 sandstone columns with 5 dark passages, the middle one wider, under a band of carved blocks and a stepped attic, with the green bronze quadriga on top.',
        {
            'c': 'the stone',
            'l': 'its lit side',
            'h': 'its shade',
            'm': 'the carved blocks and the relief',
            'k': 'the passages',
            'd': 'their darkest shade',
            'q': 'the bronze',
            'p': 'its lit side',
            'n': 'its shade',
        },
    ),
    'Hallgrímskirkja': (
        reykjavik,
        'Hallgrímskirkja: a tall white concrete tower with a pointed top and a cross, and a wing of steps on each side that falls away from it, like basalt columns, with a long window over the door.',
        {
            'c': 'the concrete',
            'l': 'its lit side',
            'h': 'its shade and the cross',
            'k': 'the windows and the clock',
            'd': 'the door',
        },
    ),
    'Atakule': (
        atakule,
        'Atakule: a slim concrete tower with a round head, a band of blue glass and a small dome, over a low shopping centre.',
        {
            'c': 'the concrete',
            'l': 'its lit side',
            'h': 'its shade and the mast',
            'b': 'the glass',
            'q': 'its lit edge',
            'g': 'the window frames',
            'a': 'the red light on the mast',
        },
    ),
}
