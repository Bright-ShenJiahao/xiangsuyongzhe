"""12/02 哥布林皇帝两形态 + 吹号手（Gemini 白底整表，2 行×7 帧 + 右侧图鉴头像）
art/src/gob_emperor1.png / gob_emperor2.png / gob_horn.png → art/goblin/<id>（像素帧）、art/figure/<id>/0.png
切法：白底从边缘泛洪去掉 + 封闭纯白洞 + 浅色描边；按最大的 15 块当种子，碎片（皇冠碎片、号角、尘土）并到最近的种子（不是网格切）"""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_seed import run
def shrink(img, s):
  w, h = max(1, round(img.width * s)), max(1, round(img.height * s))
  a = np.array(img.resize((w, h), Image.BOX)); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); return Image.fromarray(a)

def anchor(im, name):
  a = np.array(im)[..., 3] > 0; ys, xs = np.nonzero(a); bot = ys.max()
  row = sorted(set(xs[ys >= bot - 2]))          # 最下面 3 行的像素列，分成一段段（脚 / 棒子 / 碎土）
  segs, cur = [], [row[0]]
  for x in row[1:]:
    if x - cur[-1] > max(2, im.width // 20): segs.append(cur); cur = [x]
    else: cur.append(x)
  segs.append(cur)
  if name in ('strike', 'recover'): segs = segs[:2] if len(segs) > 2 else segs[:1]   # 只取脚，不要地上的棒子
  if name in ('fall', 'down'): xs2 = xs[ys >= bot - im.height // 3]; return [round(float(np.median(xs2)), 1), float(bot + 1)]
  pts = [x for s in segs[:2] for x in s]; return [round((min(pts) + max(pts) + 1) / 2, 1), float(bot + 1)]

NAMES = ['idle0', 'idle1'] + [f'walk{i}' for i in range(6)] + ['windup', 'strike', 'recover', 'hurt', 'fall', 'down']
# 屏幕高（像素格）：哥布林王 idle 约 87；皇帝一阶段 130（1.5 倍）、二阶段再大 15%；吹号手和普通哥布林一样 40 + 羽毛
JOBS = [('gob_emperor', 'art/src/gob_emperor1.png', 130, 140), ('gob_emperor2', 'art/src/gob_emperor2.png', 130 * 1.15, 150), ('gob_horn', 'art/src/gob_horn.png', 46, 101), ('gob_giant', 'art/src/gob_giant.png', 125, 130), ('gob_hero', 'art/src/gob_hero.png', 50, 110)]   # 巨人比皇帝小一点（k .68）；勇士比刀手高一点
fj = json.load(open('art/goblin/frames.json')); M = json.load(open('art/figure/meta.json'))
for id_, src, h, fh in JOBS:
  F, P, _ = run(src); assert len(F) == 14, (id_, len(F))
  s = h / F[0].height; d = f'art/goblin/{id_}'; os.makedirs(d, exist_ok=True)
  for f in os.listdir(d): os.remove(os.path.join(d, f))
  E = {}
  for n, im in zip(NAMES, F): im = shrink(im, s); im.save(f'{d}/{n}.png'); E[n] = anchor(im, n)
  fj[id_] = E
  fd = f'art/figure/{id_}'; os.makedirs(fd, exist_ok=True)
  for f in os.listdir(fd): os.remove(os.path.join(fd, f))
  im = shrink(P, fh / P.height); im.save(f'{fd}/0.png'); M[id_] = [[round(im.width / 2, 1), 0]]
  print(id_, 'scale', round(s, 3), 'idle', F[0].height, '->', round(F[0].height * s), 'fig', im.size)
json.dump(fj, open('art/goblin/frames.json', 'w'), ensure_ascii=False, separators=(',', ':')); json.dump(M, open('art/figure/meta.json', 'w'))
