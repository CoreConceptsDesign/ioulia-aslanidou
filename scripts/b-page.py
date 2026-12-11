# Builds b/index.html from scripts/b-page.template.html: turns every {{img name | sizes | alt | eager}} into an <img> with all the widths
# that exist in public/media/img, plus its real width and height (no layout jump while loading).
# Run from mockup/: python3 -I scripts/b-page.py
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
IMG = os.path.join(ROOT, 'public', 'media', 'img')
sizes = json.load(open(os.path.join(IMG, 'sizes.json')))
tpl = open(os.path.join(HERE, 'b-page.template.html'), encoding='utf-8').read()

def widths(name):
    out = []
    for f in os.listdir(IMG):
        m = re.fullmatch(re.escape(name) + r'-(\d+)\.webp', f)
        if m: out.append(int(m.group(1)))
    return sorted(out)

def img(m):
    parts = [p.strip() for p in m.group(1).split('|')]
    name, sz, alt = parts[0], parts[1], parts[2]
    eager = len(parts) > 3 and parts[3] == 'eager'
    ws = widths(name)
    assert ws, name
    w, h = sizes.get(name) or {'d67-sea-v': (1125, 2000)}[name]
    srcset = ', '.join(f'/media/img/{name}-{x}.webp {x}w' for x in ws)
    mid = ws[len(ws) // 2]
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    if sz == '96px': mid = ws[0]; srcset = f'/media/img/{name}-{ws[0]}.webp'; sz = ''
    if not sz: return f'<img src="{srcset}" width="{w}" height="{h}" alt="{alt}" {load} decoding="async">'
    return (f'<img src="/media/img/{name}-{mid}.webp" srcset="{srcset}" sizes="{sz}" '
            f'width="{w}" height="{h}" alt="{alt}" {load} decoding="async">')

html = re.sub(r'\{\{img (.*?)\}\}', img, tpl)
assert '{{' not in html and '%%' not in html
open(os.path.join(ROOT, 'b', 'index.html'), 'w', encoding='utf-8').write(html)
print('b/index.html written,', html.count('<img'), 'images')
