# LOLO KINGDOMS — generates the hand-painted style terrain textures (tileable, 256x256 WebP) used by the ground.
# Run: python3 tools/gen-terrain.py   (writes assets/terrain/sand.webp, grass.webp, road.webp)
import random, math, os
from PIL import Image, ImageDraw, ImageFilter
S = 256; OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'terrain')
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
# sand: warm base, soft wind ripples and fine speckles
sand = painted((240, 212, 154), [(70, [(247, 224, 172), (232, 198, 136), (244, 218, 160)], 10, 22, 30, 70, 90), (160, [(226, 190, 128), (250, 232, 190)], 2, 4, 8, 22, 120), (260, [(205, 168, 110), (255, 240, 205)], 1, 2, 1, 3, 160)], 1)
save(sand.filter(ImageFilter.SMOOTH), 'sand.webp')
# grass: layered greens and short blade strokes
grass = painted((132, 196, 84), [(80, [(146, 208, 92), (118, 182, 72), (156, 214, 100)], 12, 24, 26, 60, 110), (520, [(98, 164, 60), (170, 222, 110), (120, 186, 70)], 2, 3, 6, 14, 170), (120, [(196, 230, 120)], 1, 2, 2, 5, 170)], 2)
save(grass.filter(ImageFilter.SMOOTH), 'grass.webp')
# road: rounded sandstone cobbles with dark joints (each cobble is fixed once, then drawn with wrap-around)
r = random.Random(3); road = Image.new('RGB', (S, S), (150, 128, 100)); G = 5; cw = S / G
cells = []
for y in range(G):
    for x in range(G):
        cells.append((x * cw + (cw / 2 if y % 2 else 0) + r.uniform(-3, 3), y * cw + cw / 2 + r.uniform(-3, 3), r.uniform(cw * 0.78, cw * 0.9), r.uniform(cw * 0.72, cw * 0.86), (lambda k: (222 + k, 202 + k, 168 + k))(int(r.uniform(-14, 10)))))
def cob(d, ox, oy):
    for (x, y, w, h, c) in cells:
        d.rounded_rectangle([x - w / 2 + ox, y - h / 2 + oy, x + w / 2 + ox, y + h / 2 + oy], radius=12, fill=c, outline=(122, 102, 80), width=3)
        d.arc([x - w / 2 + 5 + ox, y - h / 2 + 5 + oy, x + w / 2 - 5 + ox, y + h / 2 - 5 + oy], 200, 290, fill=(244, 232, 210), width=3)
wrap_draw(road, cob); save(road.filter(ImageFilter.SMOOTH), 'road.webp')
print('ok', os.listdir(OUT))
