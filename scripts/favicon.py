# Favicon and touch icon drawn from their own mark (aslanidou-favicon.svg, 60 x 40): the hairline
# diagonal and the sheet with its corner folded, in their teal.
import os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
TEAL = (136, 190, 184, 255)

def mark(size, bg=None, pad=0.14, hair=1.6):
    S = size * 8
    im = Image.new('RGBA', (S, S), bg or (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = S * (1 - 2 * pad) / 60
    ox, oy = S * pad, (S - 40 * k) / 2
    P = lambda x, y: (ox + x * k, oy + y * k)
    d.polygon([P(40.4, 0), P(60, 0), P(60, 40), P(40, 40), P(20.69, 20.69), P(40.4 - 0.0, 0)], fill=TEAL)
    # the hairline diagonal from the top of the sheet down to the bottom-left
    d.line([P(40.4, 0), P(0.5, 40)], fill=TEAL, width=max(1, round(hair * k)))
    # the folded corner: a triangle cut out of the sheet
    d.polygon([P(40, 20), P(21.37, 20), P(40, 1.39)], fill=bg or (0, 0, 0, 0))
    return im.resize((size, size), Image.LANCZOS)

mark(64).save(os.path.join(PUB, 'favicon.png'))
mark(180, bg=(233, 232, 227, 255), pad=0.2, hair=1.2).save(os.path.join(PUB, 'apple-touch-icon.png'))
mark(512).save(os.path.join(HERE, '..', '..', 'plan', 'mark-check.png'))
print('ok')
