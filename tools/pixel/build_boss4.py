"""12/02 四个新 BOSS（Gemini 白底整表：14 动作帧 + 4 图鉴手办；驯兽师 14 骑狼 + 14 徒步 + 4 手办）
按连通块当种子切（不是网格切），碎片（火苗、紫晶碎片、鞭梢）并到最近的种子；按行分组再从左到右排。
用法：python3 tools/pixel/build_boss4.py check  → /tmp/boss4_<id>.png 编号对照图；不带参数则写入 art/goblin 与 art/figure"""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_white import load, comps
NAMES = ['idle0', 'idle1'] + [f'walk{i}' for i in range(6)] + ['windup', 'strike', 'recover', 'hurt', 'fall', 'down']
# id, 源图, 帧数, 屏幕高(idle)，手办高
JOBS = [('gob_beacon', 'art/src/gob_beacon.png', 18, [('gob_beacon', 64)], 110),
        ('gob_burner', 'art/src/gob_burner.png', 18, [('gob_burner', 66)], 112),
        ('gob_riftpriest', 'art/src/gob_riftpriest.png', 18, [('gob_riftpriest', 64)], 112),
        ('gob_tamer', 'art/src/gob_tamer.png', 32, [('gob_tamer', 84), ('gob_tamer2', 56)], 118)]
def cut(path, n):
  a, fg = load(path); lab, cl = comps(fg, dil=2); cl.sort(key=lambda c: -c['n']); seeds, rest = cl[:n], cl[n:]
  for s in rest:
    if s['n'] < 4: continue
    def d(c): dx = max(c['x0'] - s['x1'], s['x0'] - c['x1'], 0); dy = max(c['y0'] - s['y1'], s['y0'] - c['y1'], 0); return dx * dx + dy * dy * 4
    c = min(seeds, key=d); c['x0'] = min(c['x0'], s['x0']); c['y0'] = min(c['y0'], s['y0']); c['x1'] = max(c['x1'], s['x1']); c['y1'] = max(c['y1'], s['y1']); c['ids'] = c['ids'] + s['ids']
  seeds.sort(key=lambda c: c['y1']); rows, cur = [], [seeds[0]]
  for c in seeds[1:]:
    if c['y1'] - cur[-1]['y1'] > 40: rows.append(cur); cur = [c]
    else: cur.append(c)
  rows.append(cur); out = []
  for r in rows: out += sorted(r, key=lambda c: c['x0'])
  def img(c):
    sl = (slice(c['y0'], c['y1']), slice(c['x0'], c['x1'])); m = np.isin(lab[sl], c['ids']) & fg[sl]
    return Image.fromarray(np.dstack([a[sl], m * 255]).astype(np.uint8), 'RGBA')
  return [img(c) for c in out], [len(r) for r in rows]
def shrink(img, s):
  w, h = max(1, round(img.width * s)), max(1, round(img.height * s)); a = np.array(img.resize((w, h), Image.BOX)); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); return Image.fromarray(a)
def anchor(im, name):
  a = np.array(im)[..., 3] > 0; ys, xs = np.nonzero(a); bot = ys.max()
  if name in ('fall', 'down'): xs2 = xs[ys >= bot - im.height // 3]; return [round(float(np.median(xs2)), 1), float(bot + 1)]
  xb = xs[ys >= bot - 2]; return [round((xb.min() + xb.max() + 1) / 2, 1), float(bot + 1)]
check = len(sys.argv) > 1 and sys.argv[1] == 'check'
if not check: fj = json.load(open('art/goblin/frames.json')); M = json.load(open('art/figure/meta.json'))
for id_, src, n, sets, fh in JOBS:
  F, rows = cut(src, n); print(id_, len(F), 'rows', rows)
  if check:
    W = sum(f.width + 20 for f in F[:16]) + 20; im = Image.new('RGB', (min(W, 4000), 20 + ((len(F) + 6) // 7) * 330), (70, 70, 85)); d = ImageDraw.Draw(im)
    for i, f in enumerate(F):
      r, c = divmod(i, 7); x = 10 + c * 520; y = 20 + r * 330; t = f.copy(); t.thumbnail((500, 300)); im.paste(t, (x, y + 300 - t.height), t); d.text((x, y), str(i), fill=(255, 255, 0))
    im.save(f'/tmp/boss4_{id_}.png'); continue
  k = 0
  for sid, h in sets:
    fr = F[k:k + 14]; k += 14; s = h / fr[0].height; dd = f'art/goblin/{sid}'; os.makedirs(dd, exist_ok=True)
    for f in os.listdir(dd): os.remove(os.path.join(dd, f))
    E = {}
    for nm, im in zip(NAMES, fr): im = shrink(im, s); im.save(f'{dd}/{nm}.png'); E[nm] = anchor(im, nm)
    fj[sid] = E; print(' ', sid, 'scale', round(s, 3))
  fg_ = F[k:k + 4]; dd = f'art/figure/{id_}'; os.makedirs(dd, exist_ok=True)
  for f in os.listdir(dd): os.remove(os.path.join(dd, f))
  s = fh / max(f.height for f in fg_); M[id_] = []
  for i, f in enumerate(fg_): im = f.resize((max(1, round(f.width * s)), max(1, round(f.height * s))), Image.LANCZOS); im.save(f'{dd}/{i}.png'); M[id_].append([round(im.width / 2, 1), 0])
if not check:
  json.dump(fj, open('art/goblin/frames.json', 'w'), ensure_ascii=False, separators=(',', ':')); json.dump(M, open('art/figure/meta.json', 'w'))
