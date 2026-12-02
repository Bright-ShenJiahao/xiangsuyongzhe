"""12/02 图鉴手办 5 只（白底 5 行×4 帧）→ art/figure/<id>/0-3.png。按连通块归格（不一刀切），高度对齐同体型旧手办。"""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_white import load, comps
from PIL import Image
IDS = [('gob_emperor', 140), ('gob_emperor2', 150), ('gob_horn', 100), ('gob_giant', 125), ('gob_hero', 108)]
a, fg = load('art/src/fig_new5.png'); H, W = fg.shape; lab, cl = comps(fg, dil=3); cells = {}
for c in cl:
  if c['n'] < 30: continue
  cy, cx = (c['y0'] + c['y1']) / 2, (c['x0'] + c['x1']) / 2; cells.setdefault((min(4, int(cy / (H / 5))), min(3, int(cx / (W / 4)))), []).append(c)
M = json.load(open('art/figure/meta.json'))
for r, (k, h) in enumerate(IDS):
  d = f'art/figure/{k}'; os.makedirs(d, exist_ok=True)
  for f in os.listdir(d): os.remove(os.path.join(d, f))
  fr = []
  for ci in range(4):
    L = cells[(r, ci)]; x0 = min(c['x0'] for c in L); y0 = min(c['y0'] for c in L); x1 = max(c['x1'] for c in L); y1 = max(c['y1'] for c in L); ids = [i for c in L for i in c['ids']]
    sl = (slice(y0, y1), slice(x0, x1)); m = np.isin(lab[sl], ids) & fg[sl]; fr.append(Image.fromarray(np.dstack([a[sl], m * 255]).astype(np.uint8), 'RGBA'))
  s = h / max(f.height for f in fr); M[k] = []
  for i, f in enumerate(fr):
    im = f.resize((max(1, round(f.width * s)), max(1, round(f.height * s))), Image.LANCZOS); im.save(f'{d}/{i}.png'); M[k].append([round(im.width / 2, 1), 0])
  print(k, [Image.open(f'{d}/{i}.png').size for i in range(4)])
json.dump(M, open('art/figure/meta.json', 'w'))
