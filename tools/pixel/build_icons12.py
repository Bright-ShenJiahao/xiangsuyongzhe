"""12/02 补图标 12 个（白底网格：2 称号 / 2 手册 / 8 防具）→ art/meta/title_*.png、art/ui2/manual_*.png、art/ui2/g_<id>1-3.png
连通块当种子切（不一刀切），碎片并到最近的种子。"""
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_white import load, comps
a, fg = load('art/src/icons_p0p1.png'); lab, cl = comps(fg, dil=3); cl.sort(key=lambda c: -c['n']); seeds, rest = cl[:12], cl[12:]
for s in rest:
  def d(c): dx = max(c['x0'] - s['x1'], s['x0'] - c['x1'], 0); dy = max(c['y0'] - s['y1'], s['y0'] - c['y1'], 0); return dx * dx + dy * dy
  c = min(seeds, key=d); c['x0'] = min(c['x0'], s['x0']); c['y0'] = min(c['y0'], s['y0']); c['x1'] = max(c['x1'], s['x1']); c['y1'] = max(c['y1'], s['y1']); c['ids'] = c['ids'] + s['ids']
seeds.sort(key=lambda c: ((c['y0'] + c['y1']) // 2 // 300, c['x0']))
def img(c):
  sl = (slice(c['y0'], c['y1']), slice(c['x0'], c['x1'])); m = np.isin(lab[sl], c['ids']) & fg[sl]
  return Image.fromarray(np.dstack([a[sl], m * 255]).astype(np.uint8), 'RGBA')
def fit(im, W, H):
  s = min(W / im.width, H / im.height) * .92; t = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
  o = Image.new('RGBA', (W, H)); o.paste(t, ((W - t.width) // 2, (H - t.height) // 2), t); return o
OUT = [('art/meta/title_collector.png', 200, 178), ('art/meta/title_savior.png', 200, 178), ('art/ui2/manual_training.png', 128, 128), ('art/ui2/manual_master.png', 128, 128)]
G = ['helmA', 'leather', 'beltA', 'beltM', 'bootsS', 'bootsM', 'bracer', 'charmA']
for i, c in enumerate(seeds):
  im = img(c)
  if i < 4: p, W, H = OUT[i]; fit(im, W, H).save(p); print(p)
  else:
    for t in (1, 2, 3): fit(im, 128, 128).save(f'art/ui2/g_{G[i - 4]}{t}.png')
    print('g_' + G[i - 4])
