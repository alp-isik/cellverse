# Small helpers to draw a landmark on a grid of characters, one character per fine pixel.
from PIL import Image, ImageDraw


class Grid:
    def __init__(self, width, height):
        self.width, self.height = width, height
        self.cells = [['.'] * width for _ in range(height)]

    def put(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < self.width and 0 <= y < self.height:
            self.cells[y][x] = c

    def get(self, x, y):
        if 0 <= x < self.width and 0 <= y < self.height:
            return self.cells[y][x]
        return '.'

    def rect(self, x0, y0, x1, y1, c):
        for y in range(int(y0), int(y1) + 1):
            for x in range(int(x0), int(x1) + 1):
                self.put(x, y, c)

    def mask(self, draw_fn):
        # Returns the cells a PIL drawing covers, as a set of (x, y).
        img = Image.new('L', (self.width, self.height), 0)
        draw_fn(ImageDraw.Draw(img))
        px = img.load()
        return {(x, y) for y in range(self.height) for x in range(self.width) if px[x, y]}

    def poly(self, points, c):
        cells = self.mask(lambda d: d.polygon(points, fill=255))
        for x, y in cells:
            self.put(x, y, c)
        return cells

    def line(self, points, c, width=1):
        cells = self.mask(lambda d: d.line(points, fill=255, width=width))
        for x, y in cells:
            self.put(x, y, c)
        return cells

    def ellipse(self, box, c):
        cells = self.mask(lambda d: d.ellipse(box, fill=255))
        for x, y in cells:
            self.put(x, y, c)
        return cells

    def recolor(self, cells, c, only=None):
        for x, y in cells:
            if only is None or self.get(x, y) in only:
                self.put(x, y, c)

    def add_rows_on_top(self, count):
        # Adds empty rows above the picture, to make room for a part that sticks out on top.
        for _ in range(count):
            self.cells.insert(0, ['.'] * self.width)
        self.height += count

    def rows(self):
        return [''.join(r) for r in self.cells]


def bezier(p0, p1, p2, n=24):
    pts = []
    for i in range(n + 1):
        t = i / n
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
        pts.append((x, y))
    return pts


def hex_rgb(h):
    return tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))


def mix(a, b, amount):
    return tuple(round(a[i] + (b[i] - a[i]) * amount) for i in range(3))
