# LOLO KINGDOMS — generates the hand-painted style terrain textures (tileable, 256x256 WebP) used by the ground.
# Run: python3 tools/gen-terrain.py   (writes assets/terrain/sand.webp, grass.webp, road.webp)
import random, math, os
from PIL import Image, ImageDraw, ImageFilter
S = 512; OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'terrain')
def wrap_draw(img, fn):  # draw a shape 9 times so it tiles seamlessly
    d = ImageDraw.Draw(img, 'RGBA')
    for ox in (-S, 0, S):
        for oy in (-S, 0, S): fn(d, ox, oy)
def jitter(c, a, r): return tuple(max(0, min(255, int(v + r.uniform(-a, a)))) for v in c)
def painted(base, strokes, seed):
    r = random.Random(seed); img = Image.new('RGB', (S, S), base)
    for (n, cols, wmin, wmax, lmin, lmax, alpha) in strokes:
        for _ in range(n):
            x, y, ang = r.uniform(0, S), r.uniform(0, S), r.uniform(-0.5, 0.5) + r.choice([0, math.pi / 2]) * 0
            L, W, c = r.uniform(lmin, lmax), r.uniform(wmin, wmax), jitter(r.choice(cols), 6, r)
            def f(d, ox, oy, x=x, y=y, L=L, W=W, c=c, ang=ang):
                dx, dy = math.cos(ang) * L / 2, math.sin(ang) * L / 2
                d.line([(x - dx + ox, y - dy + oy), (x + dx + ox, y + dy + oy)], fill=c + (alpha,), width=int(W))
                d.ellipse([x - dx + ox - W / 2, y - dy + oy - W / 2, x - dx + ox + W / 2, y - dy + oy + W / 2], fill=c + (alpha,))
                d.ellipse([x + dx + ox - W / 2, y + dy + oy - W / 2, x + dx + ox + W / 2, y + dy + oy + W / 2], fill=c + (alpha,))
            wrap_draw(img, f)
    return img
def save(img, name): img.save(os.path.join(OUT, name), 'WEBP', quality=82, method=6)
# sand: rich golden base, darker wind ripples, light crests and coloured grains
sand = painted((236, 208, 156), [(140, [(242, 216, 166), (226, 192, 138), (246, 224, 178)], 18, 40, 60, 140, 110), (260, [(214, 176, 120), (250, 232, 192)], 3, 6, 16, 44, 130), (900, [(186, 146, 96), (255, 242, 210), (220, 182, 128)], 1, 3, 1, 4, 190)], 1)
save(sand.filter(ImageFilter.SMOOTH), 'sand.webp')
# grass: deep saturated greens, sunny highlights, dark clumps and tiny flowers
grass = painted((96, 160, 62), [(160, [(108, 174, 68), (80, 140, 50), (122, 186, 76)], 20, 46, 50, 120, 120), (1600, [(62, 128, 34), (150, 214, 82), (96, 176, 54)], 2, 4, 10, 24, 190), (300, [(186, 228, 96), (40, 104, 30)], 2, 3, 3, 8, 200), (60, [(255, 236, 120), (255, 255, 255)], 3, 4, 1, 2, 230)], 2)
save(grass.filter(ImageFilter.SMOOTH), 'grass.webp')
# road: rounded sandstone cobbles with dark joints (each cobble is fixed once, then drawn with wrap-around)
r = random.Random(3); road = Image.new('RGB', (S, S), (132, 104, 74)); G = 5; cw = S / G
cells = []
for y in range(G):
    for x in range(G):
        cells.append((x * cw + (cw / 2 if y % 2 else 0) + r.uniform(-3, 3), y * cw + cw / 2 + r.uniform(-3, 3), r.uniform(cw * 0.78, cw * 0.9), r.uniform(cw * 0.72, cw * 0.86), (lambda k: (226 + k, 196 + k, 150 + k))(int(r.uniform(-18, 10)))))
def cob(d, ox, oy):
    for (x, y, w, h, c) in cells:
        d.rounded_rectangle([x - w / 2 + ox, y - h / 2 + oy, x + w / 2 + ox, y + h / 2 + oy], radius=18, fill=c, outline=(110, 84, 56), width=5)
        d.arc([x - w / 2 + 5 + ox, y - h / 2 + 5 + oy, x + w / 2 - 5 + ox, y + h / 2 - 5 + oy], 200, 290, fill=(250, 238, 214), width=5)
wrap_draw(road, cob); save(road.filter(ImageFilter.SMOOTH), 'road.webp')
print('ok', os.listdir(OUT))
