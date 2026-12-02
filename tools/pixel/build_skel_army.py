"""12/02 亡灵大军（友方骷髅）3 行×12 帧白底整表 → art/goblin/skel_foot|skel_archer|skel_mage
连通块当种子切（不一刀切），鬼火、碎骨、箭矢并到最近的种子；按行再从左到右。"""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_white import load, comps
NAMES = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'windup', 'strike', 'recover', 'hurt', 'fall', 'down']
IDS = ['skel_foot', 'skel_archer', 'skel_mage']; HT = 40   # 和现有骷髅兵差不多高
a, fg = load('art/src/skel_army.png'); H = fg.shape[0]; lab, cl = comps(fg, dil=2)
rowOf = lambda c: min(2, int((c['y0'] + c['y1']) / 2 / (H / 3)))
seeds = {r: [] for r in range(3)}; rest = []
cl.sort(key=lambda c: -c['n'])
for c in cl:
  r = rowOf(c)
  if len(seeds[r]) < 12: seeds[r].append(c)
  else: rest.append(c)
for s in rest:
  r = rowOf(s)
  def d(c): dx = max(c['x0'] - s['x1'], s['x0'] - c['x1'], 0); dy = max(c['y0'] - s['y1'], s['y0'] - c['y1'], 0); return dx * dx + dy * dy * 4
  c = min(seeds[r], key=d); c['x0'] = min(c['x0'], s['x0']); c['y0'] = min(c['y0'], s['y0']); c['x1'] = max(c['x1'], s['x1']); c['y1'] = max(c['y1'], s['y1']); c['ids'] = c['ids'] + s['ids']
def img(c):
  sl = (slice(c['y0'], c['y1']), slice(c['x0'], c['x1'])); m = np.isin(lab[sl], c['ids']) & fg[sl]
  return Image.fromarray(np.dstack([a[sl], m * 255]).astype(np.uint8), 'RGBA')
def shrink(im, s):
  w, h = max(1, round(im.width * s)), max(1, round(im.height * s)); q = np.array(im.resize((w, h), Image.BOX)); q[..., 3] = np.where(q[..., 3] > 110, 255, 0); return Image.fromarray(q)
def anchor(im, n):
  m = np.array(im)[..., 3] > 0; ys, xs = np.nonzero(m); bot = ys.max()
  if n in ('fall', 'down'): return [round(float(np.median(xs[ys >= bot - im.height // 3])), 1), float(bot + 1)]
  xb = xs[ys >= bot - 2]; return [round((xb.min() + xb.max() + 1) / 2, 1), float(bot + 1)]
check = len(sys.argv) > 1
fj = json.load(open('art/goblin/frames.json')); sheet = Image.new('RGB', (12 * 190, 3 * 200), (70, 70, 85)); D = ImageDraw.Draw(sheet)
for r, id_ in enumerate(IDS):
  F = [img(c) for c in sorted(seeds[r], key=lambda c: c['x0'])]; s = HT / F[0].height
  if not check:
    d = f'art/goblin/{id_}'; os.makedirs(d, exist_ok=True)
    for f in os.listdir(d): os.remove(os.path.join(d, f))
  E = {}
  for i, (n, im) in enumerate(zip(NAMES, F)):
    t = shrink(im, s); E[n] = anchor(t, n); b = t.resize((t.width * 3, t.height * 3), Image.NEAREST); sheet.paste(b, (i * 190 + 5, r * 200 + 195 - b.height), b); D.text((i * 190 + 5, r * 200 + 2), str(i), fill=(255, 255, 0))
    if not check: t.save(f'{d}/{n}.png')
  fj[id_] = E; print(id_, 'scale', round(s, 3))
sheet.save('/tmp/skel_check.png')
if not check: json.dump(fj, open('art/goblin/frames.json', 'w'), ensure_ascii=False, separators=(',', ':'))
