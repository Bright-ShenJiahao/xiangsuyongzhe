"""12/04 8 个 BOSS 按小怪画风重画（art/src/boss_v3/*.png，白底整表，最后一张是图鉴半身像）。
按连通块切，碎片并到最近的帧；保持游戏里原来的屏幕高度，按 2 倍密度存（_r=2，源图不够就取源图最大）。
用法：python3 tools/pixel/build_boss_v3.py check → /tmp/v3_<id>.png 编号对照；不带参数写入 art/goblin、art/figure"""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_white import load, comps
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
S14 = ['idle0','idle1'] + [f'walk{i}' for i in range(6)] + ['windup','strike','recover','hurt','fall','down']
CAP = ['idle0','idle1'] + [f'walk{i}' for i in range(6)] + ['windup','strike','charge','dash','tired','recover','hurt','fall','down']
PAL = ['idle0','idle1'] + [f'walk{i}' for i in range(4)] + ['windup','strike','recover','charge','howl','judge','aegis','hurt','fall','down']
J0 = json.load(open('art/goblin/frames.json'))
HT = {'gob_captain': 62, 'gob_riftpriest': 64, 'gob_burner': 66, 'gob_beacon': 64, 'gob_tamer': 84, 'gob_tamer2': 56, 'gob_emperor': 130, 'gob_emperor2': 150, 'gob_paladin': 92, 'gob_giant': 125}   # 游戏里的屏幕高度（待机帧）
def H(k): return HT[k]
# id, 总块数, [(动画集, 帧名)], 手办高
JOBS = [('gob_captain', 18, [('gob_captain', CAP)], 112), ('gob_riftpriest', 15, [('gob_riftpriest', S14)], 112), ('gob_burner', 15, [('gob_burner', S14)], 112),
        ('gob_beacon', 15, [('gob_beacon', S14)], 112), ('gob_tamer', 29, [('gob_tamer', S14), ('gob_tamer2', S14)], 118),
        ('gob_emperor', 15, [('gob_emperor', S14), ('gob_emperor2', S14)], 130), ('gob_paladin', 17, [('gob_paladin', PAL)], 118), ('gob_giant', 15, [('gob_giant', S14)], 124)]
only = [a for a in sys.argv[1:] if a != 'check']; check = 'check' in sys.argv
if not check: fj = json.load(open('art/goblin/frames.json')); M = json.load(open('art/figure/meta.json'))
for id_, n, sets, fh in JOBS:
  if only and id_ not in only: continue
  F, rows = cut(f'art/src/boss_v3/{id_}.png', n); print(id_, len(F), 'rows', rows)
  if check:
    im = Image.new('RGB', (7 * 300, ((len(F) + 6) // 7) * 280), (70, 70, 85)); d = ImageDraw.Draw(im)
    for i, f in enumerate(F):
      r, c = divmod(i, 7); t = f.copy(); t.thumbnail((280, 240)); im.paste(t, (c * 300 + 10, r * 280 + 260 - t.height), t); d.text((c * 300 + 10, r * 280 + 4), str(i), fill=(255, 255, 0))
    im.save(f'/tmp/v3_{id_}.png'); continue
  k = 0; src_body = F[:-1]
  for j, (sid, names) in enumerate(sets):
    fr = F[k:k + len(names)] if sid != 'gob_emperor2' else F[:len(names)]
    if sid != 'gob_emperor2': k += len(names)
    h = H(sid); r = min(2.0, fr[0].height / h); s = h * r / fr[0].height
    dd = f'art/goblin/{sid}'
    for f in os.listdir(dd): os.remove(os.path.join(dd, f))
    E = {'_r': round(r, 3)}
    for nm, im in zip(names, fr):
      w2, h2 = max(1, round(im.width * s)), max(1, round(im.height * s)); a = np.array(im.resize((w2, h2), Image.LANCZOS)); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); im = Image.fromarray(a)
      im.save(f'{dd}/{nm}.png'); E[nm] = anchor(im, nm)
    fj[sid] = E; print(' ', sid, 'screen h', round(h), '_r', round(r, 2))
  p = F[-1]; dd = f'art/figure/{id_}'; os.makedirs(dd, exist_ok=True)
  for f in os.listdir(dd): os.remove(os.path.join(dd, f))
  s = fh / p.height; im = p.resize((max(1, round(p.width * s)), fh), Image.LANCZOS); im.save(f'{dd}/0.png'); M[id_] = [[round(im.width / 2, 1), 0]]
if not check: json.dump(fj, open('art/goblin/frames.json', 'w'), ensure_ascii=False, separators=(',', ':')); json.dump(M, open('art/figure/meta.json', 'w'))
