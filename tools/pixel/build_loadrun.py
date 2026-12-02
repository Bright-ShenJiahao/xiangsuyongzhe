"""12/02 载入条上奔跑的小勇者：直接从游戏里用的勇者图集取 sword.run 4 帧，原尺寸（不放大不缩小），
每帧按脚底锚点放进等宽格子并留空，相邻帧不会互相渗进来（原来的条带帧比格子宽，剑尖露到隔壁、边缘发红）。"""
import json
from PIL import Image
SETS = {'m': 'heroSwordGemini2Cal', 'f': 'heroFNew', 'e': 'heroENew', 'v': 'heroV', 's': 'heroS', 'k': 'heroK', 'c': 'heroCat', 'r': 'heroMech', 'w': 'heroWitch', 'j': 'heroMiko', 'q': 'heroMoon'}
M = {}
for c, d in SETS.items():
  at = Image.open(f'art/{d}/atlas.png').convert('RGBA'); fr = json.load(open(f'art/{d}/atlas.json'))['f']['hero:sword.run']
  L = max(f[4] for f in fr); R = max(f[2] - f[4] for f in fr); T = max(f[5] for f in fr); B = max(f[3] - f[5] for f in fr)
  W, H = int(L + R) + 8, int(T + B) + 4; out = Image.new('RGBA', (W * len(fr), H))
  for i, (x, y, w, h, ax, ay) in enumerate(fr): out.paste(at.crop((x, y, x + w, y + h)), (i * W + 4 + int(round(L - ax)), 2 + int(round(T - ay))))
  import numpy as np
  from scipy import ndimage
  a = np.array(out).astype(int); A = a[..., 3] > 0; ed = A & ~ndimage.binary_erosion(A, iterations=2)
  r, g, b = a[..., 0], a[..., 1], a[..., 2]; pur = ed & (r > g + 18) & (b > g + 6)   # 描边上的紫红色残边（抠图留下的品红底）→ 改成深色描边
  a[pur, 0], a[pur, 1], a[pur, 2] = 34, 26, 30; print(c, 'fixed edge px', int(pur.sum()))
  out = Image.fromarray(a.astype('uint8'), 'RGBA')
  out.save(f'art/loadrun/{c}.png'); M[c] = {'n': len(fr), 'w': W, 'h': H, 'k': 1}
json.dump(M, open('art/loadrun/meta.json', 'w')); print(M)
