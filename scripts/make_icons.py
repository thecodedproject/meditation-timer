# Draws the meditation timer icon: a singing bowl with two rings of sound rising from it,
# in white on a sage green square. Writes icon.svg and the PNG sizes into the given folder.
#
#   python3 scripts/make_icons.py public/icons
#
# Needs Pillow (pip install pillow).
import math
import sys
from PIL import Image, ImageDraw

out = sys.argv[1]
SAGE, WHITE = (79, 138, 118, 255), (255, 255, 255, 255)

# the drawing in units of the block it fits in, from its middle: x and y from -0.5 to 0.5
BOWL_Y = -0.04      # the rim's height
BOWL_R = 0.5       # the bowl is the lower half of a circle this big
RIM_H = 0.07
WAVES = [0.62, 0.8]  # the rings of sound, round a point below the rim
WAVE_DROP = 0.42    # how far below the rim
WAVE_W = 0.07
WAVE_FROM, WAVE_TO = 247, 293  # degrees, clockwise from three o'clock

SCALE = 0.62        # plain icons
MASK_SCALE = 0.5    # maskable icons keep within the central safe circle

def point(cx, cy, u, r, deg):
    a = math.radians(deg)
    return cx + r * u * math.cos(a), cy + (BOWL_Y + WAVE_DROP + r * math.sin(a)) * u

def svg():
    size, u = 512, 512 * SCALE
    c = size / 2
    y = c + BOWL_Y * u
    r = BOWL_R * u
    parts = [
        f'<path d="M{c - r:.1f} {y:.1f}A{r:.1f} {r:.1f} 0 0 0 {c + r:.1f} {y:.1f}Z" fill="#fff"/>',
        f'<rect x="{c - r - RIM_H * u / 2:.1f}" y="{y - RIM_H * u:.1f}" width="{2 * r + RIM_H * u:.1f}" height="{RIM_H * u:.1f}" rx="{RIM_H * u / 2:.1f}" fill="#fff"/>',
    ]
    for wr in WAVES:
        x1, y1 = point(c, c, u, wr, WAVE_FROM)
        x2, y2 = point(c, c, u, wr, WAVE_TO)
        parts.append(
            f'<path d="M{x1:.1f} {y1:.1f}A{wr * u:.1f} {wr * u:.1f} 0 0 1 {x2:.1f} {y2:.1f}" '
            f'fill="none" stroke="#fff" stroke-width="{WAVE_W * u:.1f}" stroke-linecap="round"/>')
    body = "\n  ".join(parts)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">\n  <rect width="512" height="512" rx="112" fill="#4f8a76"/>\n  {body}\n</svg>\n'

def png(size, scale, rounded):
    k = 4  # draw large and shrink, for smooth edges
    S = size * k
    u = S * scale
    c = S / 2
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=112 / 512 * S, fill=SAGE)
    else:
        d.rectangle([0, 0, S, S], fill=SAGE)
    y = c + BOWL_Y * u
    r = BOWL_R * u
    d.pieslice([c - r, y - r, c + r, y + r], 0, 180, fill=WHITE)
    h = RIM_H * u
    d.rounded_rectangle([c - r - h / 2, y - h, c + r + h / 2, y], radius=h / 2, fill=WHITE)
    w = WAVE_W * u
    for wr in WAVES:
        R = wr * u
        wy = y + WAVE_DROP * u
        d.arc([c - R - w / 2, wy - R - w / 2, c + R + w / 2, wy + R + w / 2], WAVE_FROM, WAVE_TO, fill=WHITE, width=int(w))
        # round the ends
        for deg in (WAVE_FROM, WAVE_TO):
            px, py = point(c, c, u, wr, deg)
            d.ellipse([px - w / 2, py - w / 2, px + w / 2, py + w / 2], fill=WHITE)
    return im.resize((size, size), Image.LANCZOS)

open(f"{out}/icon.svg", "w").write(svg())
png(512, SCALE, True).save(f"{out}/icon-512.png")
png(192, SCALE, True).save(f"{out}/icon-192.png")
png(512, MASK_SCALE, False).save(f"{out}/icon-maskable-512.png")
png(180, SCALE, False).save(f"{out}/apple-touch-icon.png")
